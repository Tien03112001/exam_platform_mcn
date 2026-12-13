import { randomUUID } from 'node:crypto'
import { extname } from 'node:path'
import db from '@adonisjs/lucid/services/db'
import type { HttpContext } from '@adonisjs/core/http'
import Document from '#models/document'
import DocumentVersion from '#models/document_version'
import DocumentShare from '#models/document_share'
import DocumentView from '#models/document_view'
import access from '#services/access_service'
import storage from '#services/storage_service'
import queue from '#services/queue_service'
import search from '#services/search_service'
import {
  createDocumentValidator,
  newVersionValidator,
  progressValidator,
  shareValidator,
  updateDocumentValidator,
} from '#validators/document'

/**
 * Học liệu: upload trực tiếp lên S3/MinIO bằng presigned URL, xử lý nền,
 * chia sẻ theo nhóm/người, theo dõi lượt xem.
 *
 * Luồng upload:
 *   1. POST /documents             -> tạo bản ghi + trả uploadUrl
 *   2. Trình duyệt PUT file lên uploadUrl
 *   3. POST /documents/:id/versions/:versionId/complete -> đẩy job xử lý
 */
export default class DocumentsController {
  private fileKey(documentId: number, fileName: string) {
    return `documents/${documentId}/original/${randomUUID()}${extname(fileName).toLowerCase()}`
  }

  /** GET /documents?scope=mine|shared&q=&tag= */
  async index({ request, auth }: HttpContext) {
    const user = auth.getUserOrFail()
    const { scope = 'all', q, tag } = request.qs()
    const query = Document.query()
      .preload('owner')
      .preload('currentVersion')

    if (scope === 'mine') query.where('owner_id', user.id)
    else if (!user.isAdmin || scope === 'shared') {
      const ids = await access.visibleDocumentIds(user)
      query.whereIn('id', ids)
      if (scope === 'shared') query.whereNot('owner_id', user.id)
    }
    if (tag) query.whereRaw('tags \\? ?', [tag])
    if (q) {
      const hits = await search.search('document', q)
      if (hits) {
        // Giữ thứ tự theo độ liên quan mà OpenSearch trả về
        query.whereIn('id', hits)
        if (hits.length) query.orderByRaw('array_position(?::int[], id)', [hits])
      } else query.where((w) => w.whereILike('title', `%${q}%`).orWhereILike('description', `%${q}%`))
    }
    query.orderBy('updated_at', 'desc')

    const documents = await query.limit(200)
    const views = await DocumentView.query()
      .where('user_id', user.id)
      .whereIn(
        'document_id',
        documents.map((d) => d.id)
      )
    const viewByDoc = new Map(views.map((v) => [v.documentId, v]))

    return {
      data: documents.map((d) => ({
        id: d.id,
        title: d.title,
        description: d.description,
        tags: d.tags,
        kind: d.kind,
        owner: { id: d.owner.id, fullName: d.owner.fullName },
        isOwner: d.ownerId === user.id,
        status: d.kind === 'link' ? 'ready' : (d.currentVersion?.status ?? 'uploading'),
        mimeType: d.currentVersion?.mimeType ?? null,
        completed: viewByDoc.get(d.id)?.completed ?? false,
        updatedAt: d.updatedAt,
      })),
    }
  }

  async store({ request, auth, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const payload = await request.validateUsing(createDocumentValidator)

    const result = await db.transaction(async (trx) => {
      const document = await Document.create(
        {
          ownerId: user.id,
          title: payload.title,
          description: payload.description ?? null,
          tags: payload.tags ?? [],
          kind: payload.kind,
          externalUrl: payload.externalUrl ?? null,
          allowDownload: payload.allowDownload ?? true,
          watermark: payload.watermark ?? false,
        },
        { client: trx }
      )
      if (payload.kind === 'link') return { document, version: null }
      const version = await DocumentVersion.create(
        {
          documentId: document.id,
          versionNo: 1,
          fileKey: this.fileKey(document.id, payload.fileName!),
          fileName: payload.fileName!,
          mimeType: payload.mimeType!,
          size: payload.size ?? 0,
          status: 'uploading',
          createdBy: user.id,
        },
        { client: trx }
      )
      return { document, version }
    })

    if (!result.version) {
      await search.indexDocument(result.document, null)
      return response.created({ data: { document: result.document } })
    }
    const uploadUrl = await storage.presignedUpload(result.version.fileKey, result.version.mimeType)
    return response.created({
      data: { document: result.document, version: result.version, uploadUrl },
    })
  }

  /** POST /documents/:id/versions — tải lên phiên bản mới */
  async newVersion({ params, request, auth, response }: HttpContext) {
    const document = await Document.findOrFail(params.id)
    access.assertOwner(auth.getUserOrFail(), document.ownerId)
    const payload = await request.validateUsing(newVersionValidator)
    const last = await DocumentVersion.query()
      .where('document_id', document.id)
      .max('version_no as max')
    const version = await DocumentVersion.create({
      documentId: document.id,
      versionNo: Number(last[0].$extras.max ?? 0) + 1,
      fileKey: this.fileKey(document.id, payload.fileName),
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      size: payload.size ?? 0,
      status: 'uploading',
      createdBy: auth.user!.id,
    })
    const uploadUrl = await storage.presignedUpload(version.fileKey, version.mimeType)
    return response.created({ data: { version, uploadUrl } })
  }

  /** POST /documents/:id/versions/:versionId/complete — đã upload xong, bắt đầu xử lý */
  async completeUpload({ params, auth }: HttpContext) {
    const document = await Document.findOrFail(params.id)
    access.assertOwner(auth.getUserOrFail(), document.ownerId)
    const version = await DocumentVersion.query()
      .where('document_id', document.id)
      .where('id', params.versionId)
      .firstOrFail()
    version.status = 'processing'
    await version.save()
    document.currentVersionId = version.id
    await document.save()
    await queue.dispatch('document.process', { versionId: version.id })
    return { data: version }
  }

  async show({ params, auth }: HttpContext) {
    const user = auth.getUserOrFail()
    const document = await Document.query()
      .where('id', params.id)
      .preload('owner')
      .preload('currentVersion')
      .firstOrFail()
    const permission = await access.assertDocumentPermission(user, document)
    const version = document.currentVersion
    const view = await DocumentView.query()
      .where('document_id', document.id)
      .where('user_id', user.id)
      .first()

    let previewUrl: string | null = null
    if (version?.status === 'ready' && version.previewKey) {
      previewUrl = await storage.presignedDownload(version.previewKey, {
        fileName: `${document.title}.pdf`,
        inline: true,
      })
    } else if (version?.status === 'ready' && version.mimeType.startsWith('image/')) {
      previewUrl = await storage.presignedDownload(version.fileKey, {
        inline: true,
        fileName: version.fileName,
      })
    }

    return {
      data: {
        ...document.serialize(),
        owner: { id: document.owner.id, fullName: document.owner.fullName },
        permission,
        version: version
          ? {
              id: version.id,
              versionNo: version.versionNo,
              fileName: version.fileName,
              mimeType: version.mimeType,
              size: version.size,
              status: version.status,
              error: version.error,
              hasVideo: Boolean(version.hlsKey),
            }
          : null,
        previewUrl,
        watermarkText: document.watermark ? `${user.fullName ?? ''} · ${user.email}` : null,
        progress: view ? { secondsSpent: view.secondsSpent, completed: view.completed } : null,
        versions: permission.canManage
          ? await DocumentVersion.query()
              .where('document_id', document.id)
              .orderBy('version_no', 'desc')
          : undefined,
      },
    }
  }

  async update({ params, request, auth }: HttpContext) {
    const document = await Document.findOrFail(params.id)
    access.assertOwner(auth.getUserOrFail(), document.ownerId)
    document.merge(await request.validateUsing(updateDocumentValidator))
    await document.save()
    await search.indexDocument(document, null)
    return { data: document }
  }

  async destroy({ params, auth, response }: HttpContext) {
    const document = await Document.query().where('id', params.id).preload('versions').firstOrFail()
    access.assertOwner(auth.getUserOrFail(), document.ownerId)
    await document.delete()
    await search.remove('document', document.id)
    for (const v of document.versions) await storage.delete(v.fileKey).catch(() => {})
    return response.noContent()
  }

  /** GET /documents/:id/download — URL tải có thời hạn (nếu được phép tải) */
  async download({ params, auth, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const document = await Document.query()
      .where('id', params.id)
      .preload('currentVersion')
      .firstOrFail()
    const permission = await access.assertDocumentPermission(user, document)
    if (!permission.canDownload || !document.currentVersion) {
      return response.forbidden({ message: 'Tài liệu này không cho phép tải về' })
    }
    await DocumentView.updateOrCreate(
      { documentId: document.id, userId: user.id },
      { downloaded: true }
    )
    const url = await storage.presignedDownload(document.currentVersion.fileKey, {
      fileName: document.currentVersion.fileName,
    })
    return { data: { url } }
  }

  /**
   * GET /documents/:id/hls — trả playlist HLS với từng đoạn video đã ký URL.
   * Trình phát hls.js gọi endpoint này kèm header Authorization.
   */
  async hls({ params, auth, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const document = await Document.query()
      .where('id', params.id)
      .preload('currentVersion')
      .firstOrFail()
    await access.assertDocumentPermission(user, document)
    const version = document.currentVersion
    if (!version?.hlsKey) return response.notFound({ message: 'Video chưa sẵn sàng' })

    const prefix = version.hlsKey.slice(0, version.hlsKey.lastIndexOf('/') + 1)
    const playlist = await storage.getText(version.hlsKey)
    const lines = await Promise.all(
      playlist
        .split('\n')
        .map(async (line) =>
          line && !line.startsWith('#')
            ? storage.presignedDownload(prefix + line.trim(), { expiresIn: 3 * 3600 })
            : line
        )
    )
    response.header('Content-Type', 'application/vnd.apple.mpegurl')
    return lines.join('\n')
  }

  /** POST /documents/:id/progress — ghi nhận thời gian đọc và đánh dấu hoàn thành */
  async progress({ params, request, auth }: HttpContext) {
    const user = auth.getUserOrFail()
    const document = await Document.findOrFail(params.id)
    await access.assertDocumentPermission(user, document)
    const { secondsSpent, completed } = await request.validateUsing(progressValidator)

    const view = await DocumentView.firstOrNew({ documentId: document.id, userId: user.id })
    view.secondsSpent = (view.secondsSpent ?? 0) + secondsSpent
    if (completed) view.completed = true
    await view.save()
    return { data: { secondsSpent: view.secondsSpent, completed: view.completed } }
  }

  /** GET /documents/:id/views — ai đã xem/tải (chủ tài liệu) */
  async views({ params, auth }: HttpContext) {
    const document = await Document.findOrFail(params.id)
    access.assertOwner(auth.getUserOrFail(), document.ownerId)
    const views = await DocumentView.query()
      .where('document_id', document.id)
      .preload('user')
      .orderBy('updated_at', 'desc')
    return {
      data: views.map((v) => ({
        userId: v.userId,
        fullName: v.user.fullName,
        email: v.user.email,
        secondsSpent: v.secondsSpent,
        completed: v.completed,
        downloaded: v.downloaded,
        lastViewedAt: v.updatedAt,
      })),
    }
  }

  async shares({ params, auth }: HttpContext) {
    const document = await Document.findOrFail(params.id)
    access.assertOwner(auth.getUserOrFail(), document.ownerId)
    const shares = await DocumentShare.query()
      .where('document_id', document.id)
      .preload('group')
      .preload('user')
    return {
      data: shares.map((s) => ({
        id: s.id,
        canDownload: s.canDownload,
        expiresAt: s.expiresAt,
        group: s.group ? { id: s.group.id, name: s.group.name } : null,
        user: s.user ? { id: s.user.id, fullName: s.user.fullName, email: s.user.email } : null,
      })),
    }
  }

  async share({ params, request, auth, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const document = await Document.findOrFail(params.id)
    access.assertOwner(user, document.ownerId)
    const payload = await request.validateUsing(shareValidator)
    const myGroups = await access.groupIds(user)
    if (payload.groupId && !user.isAdmin && !myGroups.includes(payload.groupId)) {
      access.forbid('Bạn chỉ chia sẻ được cho nhóm mình tham gia')
    }
    const share = await DocumentShare.create({
      documentId: document.id,
      groupId: payload.groupId ?? null,
      userId: payload.groupId ? null : (payload.userId ?? null),
      canDownload: payload.canDownload ?? false,
      expiresAt: payload.expiresAt ?? null,
    })
    return response.created({ data: share })
  }

  async unshare({ params, auth, response }: HttpContext) {
    const document = await Document.findOrFail(params.id)
    access.assertOwner(auth.getUserOrFail(), document.ownerId)
    await DocumentShare.query()
      .where('document_id', document.id)
      .where('id', params.shareId)
      .delete()
    return response.noContent()
  }
}
