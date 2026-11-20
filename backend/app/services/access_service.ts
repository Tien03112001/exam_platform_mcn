import db from '@adonisjs/lucid/services/db'
import { Exception } from '@adonisjs/core/exceptions'
import type User from '#models/user'
import type Document from '#models/document'
import type ExamSession from '#models/exam_session'

/**
 * Tập trung các quy tắc phân quyền theo vai trò và theo nhóm/lớp.
 *
 * - admin: toàn quyền.
 * - teacher (Người ra đề): quản lý nội dung của mình và các nhóm mình phụ trách.
 * - student (Học viên): xem nội dung được chia sẻ cho mình hoặc nhóm của mình.
 */
class AccessService {
  forbid(message = 'Bạn không có quyền thực hiện thao tác này'): never {
    throw new Exception(message, { status: 403, code: 'E_FORBIDDEN' })
  }

  /** Id các nhóm user là thành viên (lọc theo vai trò trong nhóm nếu cần) */
  async groupIds(user: User, memberRole?: 'teacher' | 'student') {
    const query = db.from('group_members').where('user_id', user.id).select('group_id')
    if (memberRole) query.where('member_role', memberRole)
    const rows = await query
    return rows.map((r) => r.group_id as number)
  }

  async canManageGroup(user: User, groupId: number) {
    if (user.isAdmin) return true
    if (user.role !== 'teacher') return false
    const teacherGroups = await this.groupIds(user, 'teacher')
    return teacherGroups.includes(groupId)
  }

  async assertManageGroup(user: User, groupId: number) {
    if (!(await this.canManageGroup(user, groupId))) this.forbid('Bạn không phụ trách nhóm này')
  }

  assertOwner(user: User, ownerId: number) {
    if (!user.isAdmin && user.id !== ownerId) this.forbid()
  }

  /** Query id tài liệu user được xem (sở hữu hoặc được chia sẻ, còn hạn) */
  async visibleDocumentIds(user: User) {
    const groupIds = await this.groupIds(user)
    const rows = await db
      .from('documents')
      .leftJoin('document_shares', 'document_shares.document_id', 'documents.id')
      .where((q) => {
        q.where('documents.owner_id', user.id).orWhere((share) => {
          share
            .where((target) => {
              target.where('document_shares.user_id', user.id)
              if (groupIds.length) target.orWhereIn('document_shares.group_id', groupIds)
            })
            .where((exp) =>
              exp
                .whereNull('document_shares.expires_at')
                .orWhere('document_shares.expires_at', '>', new Date())
            )
        })
      })
      .distinct('documents.id')
    return rows.map((r) => r.id as number)
  }

  /** Quyền của user với một tài liệu: null nếu không được xem */
  async documentPermission(user: User, document: Document) {
    if (user.isAdmin || document.ownerId === user.id) {
      return { canView: true, canDownload: true, canManage: true }
    }
    const groupIds = await this.groupIds(user)
    const shares = await db
      .from('document_shares')
      .where('document_id', document.id)
      .where((target) => {
        target.where('user_id', user.id)
        if (groupIds.length) target.orWhereIn('group_id', groupIds)
      })
      .where((exp) => exp.whereNull('expires_at').orWhere('expires_at', '>', new Date()))
    if (!shares.length) return null
    return {
      canView: true,
      canDownload: document.allowDownload && shares.some((s) => s.can_download),
      canManage: false,
    }
  }

  async assertDocumentPermission(user: User, document: Document) {
    const permission = await this.documentPermission(user, document)
    if (!permission) this.forbid('Tài liệu chưa được chia sẻ cho bạn')
    return permission
  }

  /** Người ra đề quản lý kỳ thi nếu là admin, người tạo, hoặc phụ trách nhóm */
  async canManageSession(user: User, session: ExamSession) {
    if (user.isAdmin || session.createdBy === user.id) return true
    return this.canManageGroup(user, session.groupId)
  }

  async assertManageSession(user: User, session: ExamSession) {
    if (!(await this.canManageSession(user, session))) this.forbid('Bạn không quản lý kỳ thi này')
  }
}

export default new AccessService()
