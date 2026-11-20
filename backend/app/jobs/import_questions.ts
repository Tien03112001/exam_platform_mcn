import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import db from '@adonisjs/lucid/services/db'
import QuestionImport from '#models/question_import'
import Question from '#models/question'
import storage from '#services/storage_service'
import wordImport from '#services/word_import_service'
import search from '#services/search_service'

/**
 * Job: đọc file Word đã upload, tách câu hỏi và lưu vào ngân hàng ở trạng thái "draft"
 * để Người ra đề kiểm tra lại trước khi chuyển sang "ready".
 */
export default async function importQuestions(importId: number) {
  const job = await QuestionImport.findOrFail(importId)
  job.status = 'processing'
  await job.save()

  const workDir = await mkdtemp(join(tmpdir(), 'import-'))
  const filePath = join(workDir, job.fileName.replace(/[^\w.-]/g, '_'))
  try {
    await storage.downloadToFile(job.fileKey, filePath)
    const text = await wordImport.extractText(filePath, job.fileName)
    const { questions, errors } = wordImport.parse(text)

    const created = await db.transaction(async (trx) =>
      Question.createMany(
        questions.map((q) => ({ ...q, ownerId: job.ownerId, status: 'draft' })),
        { client: trx }
      )
    )
    for (const question of created) await search.indexQuestion(question)

    job.status = 'done'
    job.createdCount = created.length
    job.errors = errors
  } catch (error) {
    job.status = 'failed'
    job.errors = [(error as Error).message]
  } finally {
    await job.save()
    await rm(workDir, { recursive: true, force: true })
  }
}
