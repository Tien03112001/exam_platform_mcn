import { execFile } from 'node:child_process'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { promisify } from 'node:util'
import logger from '@adonisjs/core/services/logger'
import env from '#start/env'
import storage from '#services/storage_service'
import searchService from '#services/search_service'
import wordImport from '#services/word_import_service'
import DocumentVersion from '#models/document_version'
import Document from '#models/document'

const exec = promisify(execFile)

/**
 * Xử lý file tài liệu sau khi upload:
 * - Word/PowerPoint/Excel  -> PDF xem trước (LibreOffice headless)
 * - Video                  -> HLS nhiều đoạn (FFmpeg)
 * - Trích văn bản          -> lưu DB + đánh chỉ mục OpenSearch
 */
class DocumentProcessor {
  async process(versionId: number) {
    const version = await DocumentVersion.findOrFail(versionId)
    const document = await Document.findOrFail(version.documentId)
    const workDir = await mkdtemp(join(tmpdir(), 'doc-'))
    const input = join(workDir, `input${extname(version.fileName) || ''}`)

    version.status = 'processing'
    await version.save()

    try {
      await storage.downloadToFile(version.fileKey, input)
      const base = `documents/${document.id}/v${version.versionNo}`

      if (version.isVideo) {
        version.hlsKey = await this.toHls(input, workDir, `${base}/hls`)
      } else if (version.isOffice) {
        const pdf = await this.toPdf(input, workDir)
        version.previewKey = `${base}/preview.pdf`
        await storage.putFile(version.previewKey, pdf, 'application/pdf')
        version.extractedText = await this.pdfText(pdf)
      } else if (version.isPdf) {
        version.previewKey = version.fileKey
        version.extractedText = await this.pdfText(input)
      } else if (version.mimeType.startsWith('text/')) {
        version.extractedText = await wordImport.extractText(input, 'file.txt')
      }

      version.status = 'ready'
      version.error = null
      await version.save()
      await searchService.indexDocument(document, version.extractedText)
    } catch (error) {
      logger.error({ err: error, versionId }, 'Xử lý tài liệu thất bại')
      version.status = 'failed'
      version.error = (error as Error).message.slice(0, 1000)
      await version.save()
      throw error
    } finally {
      await rm(workDir, { recursive: true, force: true })
    }
  }

  /** LibreOffice headless: chuyển tài liệu văn phòng sang PDF */
  private async toPdf(input: string, workDir: string) {
    const outDir = join(workDir, 'out')
    await exec(
      env.get('SOFFICE_BIN') ?? 'soffice',
      [
        `-env:UserInstallation=file://${workDir}/lo-profile`,
        '--headless',
        '--convert-to',
        'pdf',
        '--outdir',
        outDir,
        input,
      ],
      { timeout: 180_000 }
    )
    const files = await readdir(outDir)
    const pdf = files.find((f) => f.endsWith('.pdf'))
    if (!pdf) throw new Error('LibreOffice không tạo được file PDF')
    return join(outDir, pdf)
  }

  /** FFmpeg: chuyển video sang HLS (đoạn 6 giây, H.264/AAC) và upload */
  private async toHls(input: string, workDir: string, keyPrefix: string) {
    const outDir = join(workDir, 'hls')
    await exec('mkdir', ['-p', outDir])
    await exec(
      env.get('FFMPEG_BIN') ?? 'ffmpeg',
      [
        '-y',
        '-i',
        input,
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '23',
        '-vf',
        'scale=-2:min(720\\,ih)',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-hls_time',
        '6',
        '-hls_playlist_type',
        'vod',
        '-hls_segment_filename',
        join(outDir, 'seg_%04d.ts'),
        join(outDir, 'index.m3u8'),
      ],
      { timeout: 60 * 60_000, maxBuffer: 50 * 1024 * 1024 }
    )
    for (const file of await readdir(outDir)) {
      const type = file.endsWith('.m3u8') ? 'application/vnd.apple.mpegurl' : 'video/mp2t'
      await storage.putFile(`${keyPrefix}/${file}`, join(outDir, file), type)
    }
    return `${keyPrefix}/index.m3u8`
  }

  private async pdfText(pdfPath: string) {
    try {
      const { stdout } = await exec('pdftotext', ['-layout', pdfPath, '-'], {
        maxBuffer: 50 * 1024 * 1024,
      })
      return stdout.slice(0, 1_000_000)
    } catch {
      return null
    }
  }
}

export default new DocumentProcessor()
