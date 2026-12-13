import { BaseSeeder } from '@adonisjs/lucid/seeders'
import db from '@adonisjs/lucid/services/db'
import app from '@adonisjs/core/services/app'
import { existsSync } from 'node:fs'
import { readFile, readdir } from 'node:fs/promises'
import { extname, join, relative, sep } from 'node:path'
import storage from '#services/storage_service'
import search from '#services/search_service'
import Question from '#models/question'
import Document from '#models/document'
import DocumentVersion from '#models/document_version'

/**
 * Khôi phục toàn bộ dữ liệu từ bản chụp (snapshot) vào database trống:
 *   - database/snapshot/data.json : dữ liệu các bảng (giữ nguyên id)
 *   - database/snapshot/storage/  : file trên MinIO (học liệu, bản xem trước, file import)
 *
 * Chạy tự động khi `node ace db:seed` trên database chưa có người dùng (trước main_seeder).
 * Database đã có dữ liệu => bỏ qua. Đặt SEED_SNAPSHOT=0 để tắt.
 *
 * Tạo lại snapshot từ database hiện tại: xem README, mục "Snapshot dữ liệu".
 */

// Thứ tự chèn theo khóa ngoại
const TABLES = [
  'users',
  'groups',
  'group_members',
  'documents',
  'document_versions',
  'document_shares',
  'document_views',
  'questions',
  'question_imports',
  'exams',
  'exam_questions',
  'exam_sessions',
  'attempts',
  'proctor_events',
] as const

const MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.doc': 'application/msword',
  '.txt': 'text/plain',
  '.m3u8': 'application/vnd.apple.mpegurl',
  '.ts': 'video/mp2t',
  '.mp4': 'video/mp4',
}

type Row = Record<string, unknown>

/** Cột jsonb: pg chuyển mảng JS thành mảng Postgres, nên phải gửi dạng chuỗi JSON */
const toDbRow = (row: Row) =>
  Object.fromEntries(
    Object.entries(row).map(([k, v]) => [k, v !== null && typeof v === 'object' ? JSON.stringify(v) : v])
  )

async function listFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true })
  const nested = await Promise.all(
    entries.map((e) => (e.isDirectory() ? listFiles(join(dir, e.name)) : [join(dir, e.name)]))
  )
  return nested.flat()
}

export default class SnapshotSeeder extends BaseSeeder {
  async run() {
    if (process.env.SEED_SNAPSHOT === '0') return
    const dir = app.makePath('database/snapshot')
    const dataFile = join(dir, 'data.json')
    if (!existsSync(dataFile)) {
      console.log('[snapshot_seeder] Không có snapshot/data.json, bỏ qua')
      return
    }
    const [{ count }] = await db.from('users').count('* as count')
    if (Number(count) > 0) {
      console.log('[snapshot_seeder] Database đã có dữ liệu, bỏ qua')
      return
    }

    const snapshot = JSON.parse(await readFile(dataFile, 'utf-8')) as {
      exportedAt: string
      tables: Record<(typeof TABLES)[number], Row[]>
    }

    // ---------- dữ liệu ----------
    await db.transaction(async (trx) => {
      for (const table of TABLES) {
        const rows = snapshot.tables[table] ?? []
        for (let i = 0; i < rows.length; i += 500) {
          await trx.table(table).multiInsert(rows.slice(i, i + 500).map(toDbRow))
        }
        // Đặt lại sequence để bản ghi tạo mới không trùng id
        await trx.rawQuery(
          `select setval(pg_get_serial_sequence(?, 'id'), coalesce((select max(id) from ${table}), 0) + 1, false)`,
          [table]
        )
      }
    })
    const summary = TABLES.map((t) => `${t}=${snapshot.tables[t]?.length ?? 0}`).join(', ')
    console.log(`[snapshot_seeder] Đã khôi phục dữ liệu (chụp lúc ${snapshot.exportedAt}): ${summary}`)

    // ---------- file trên MinIO ----------
    const storageDir = join(dir, 'storage')
    if (existsSync(storageDir)) {
      await storage.ensureBucket()
      const files = await listFiles(storageDir)
      for (const file of files) {
        const key = relative(storageDir, file).split(sep).join('/')
        await storage.put(key, await readFile(file), MIME[extname(file).toLowerCase()])
      }
      console.log(`[snapshot_seeder] Đã tải ${files.length} file lên storage`)
    }

    // ---------- chỉ mục tìm kiếm ----------
    try {
      await search.ensureIndices()
      for (const question of await Question.all()) await search.indexQuestion(question)
      for (const document of await Document.all()) {
        const version = document.currentVersionId
          ? await DocumentVersion.find(document.currentVersionId)
          : null
        await search.indexDocument(document, version?.extractedText ?? null)
      }
      console.log('[snapshot_seeder] Đã đánh chỉ mục OpenSearch')
    } catch (error) {
      console.log('[snapshot_seeder] Không đánh chỉ mục OpenSearch được:', (error as Error).message)
    }
  }
}
