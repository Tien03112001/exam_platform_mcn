import { randomUUID } from 'node:crypto'
import { extname } from 'node:path'
import db from '@adonisjs/lucid/services/db'
import type { HttpContext } from '@adonisjs/core/http'
import Question from '#models/question'
import QuestionImport from '#models/question_import'
import access from '#services/access_service'
import storage from '#services/storage_service'
import queue from '#services/queue_service'
import {
  bulkStatusValidator,
  questionValidator,
  updateQuestionValidator,
} from '#validators/question'
import type { QuestionOption, QuestionType } from '#types/domain'
import { Exception } from '@adonisjs/core/exceptions'

/** Ngân hàng câu hỏi của Người ra đề */
export default class QuestionsController {
  /** Kiểm tra tính nhất quán giữa loại câu, phương án và đáp án */
  private assertConsistent(type: QuestionType, options: QuestionOption[], correct: string[]) {
    const fail = (message: string) => {
      throw new Exception(message, { status: 422, code: 'E_INVALID_QUESTION' })
    }
    const ids = options.map((o) => o.id)
    if (['single', 'multiple', 'true_false'].includes(type)) {
      if (options.length < 2) fail('Câu trắc nghiệm cần ít nhất 2 phương án')
      if (new Set(ids).size !== ids.length) fail('Mã phương án bị trùng')
      if (!correct.length || correct.some((c) => !ids.includes(c)))
        fail('Đáp án đúng không khớp phương án')
      if (type !== 'multiple' && correct.length !== 1)
        fail('Câu một đáp án chỉ được có 1 đáp án đúng')
    }
    if (type === 'short' && !correct.length) fail('Câu trả lời ngắn cần ít nhất 1 đáp án chấp nhận')
  }

  /**
   * GET /questions?q=&tag=&difficulty=&type=&status=&owner=mine&page=
   * Ngân hàng dùng chung: mọi Người ra đề và admin đều xem được toàn bộ câu hỏi.
   * owner=mine: chỉ câu của mình.
   */
  async index({ request, auth }: HttpContext) {
    const user = auth.getUserOrFail()
    const { q, tag, difficulty, type, status, owner, page = 1, perPage = 20 } = request.qs()
    const query = Question.query()
      .preload('owner', (o) => o.select('id', 'fullName', 'email'))
      .if(owner === 'mine', (w) => w.where('owner_id', user.id))
    if (status) query.where('status', status)
    else query.whereNot('status', 'archived')
    if (difficulty) query.where('difficulty', difficulty)
    if (type) query.where('type', type)
    if (tag) query.whereRaw('tags \\? ?', [String(tag).toLowerCase()])
    if (q) {
      // Tìm chuỗi con trong nội dung câu hỏi (ILIKE '%từ khóa%'), không phân biệt hoa thường.
      // Escape % _ \ để ký tự người dùng gõ được hiểu theo nghĩa đen.
      const term = String(q).trim().replace(/[\\%_]/g, (c) => `\\${c}`)
      if (term) query.whereRaw(`content ilike ? escape '\\'`, [`%${term}%`])
    }
    query.orderBy('id', 'desc')
    return query.paginate(Number(page), Math.min(Number(perPage), 100))
  }

  /** GET /questions/tags — danh sách tag kèm số câu sẵn sàng (dùng khi lập ma trận) */
  async tags() {
    const rows = await db.rawQuery(
      `select tag, difficulty, count(*)::int as total
         from questions, jsonb_array_elements_text(tags) as tag
        where status = 'ready'
        group by tag, difficulty order by tag`
    )
    return { data: rows.rows }
  }

  async store({ request, auth, response }: HttpContext) {
    const payload = await request.validateUsing(questionValidator)
    const options = payload.options ?? []
    const correct = payload.correctAnswers ?? []
    this.assertConsistent(payload.type, options, correct)
    const question = await Question.create({
      ...payload,
      options,
      correctAnswers: correct,
      tags: payload.tags ?? [],
      ownerId: auth.user!.id,
    })
    await queue.dispatch('question.index', { questionId: question.id })
    return response.created({ data: question })
  }

  async show({ params }: HttpContext) {
    const question = await Question.query()
      .where('id', params.id)
      .preload('sourceDocument')
      .preload('owner', (o) => o.select('id', 'fullName', 'email'))
      .firstOrFail()
    // Ngân hàng dùng chung: mọi Người ra đề đều xem được; chỉ người tạo và admin được sửa/xóa
    return { data: question }
  }

  /** PUT /questions/:id — mỗi lần sửa nội dung tăng số phiên bản */
  async update({ params, request, auth }: HttpContext) {
    const question = await Question.findOrFail(params.id)
    access.assertOwner(auth.getUserOrFail(), question.ownerId)
    const payload = await request.validateUsing(updateQuestionValidator)
    question.merge(payload)
    this.assertConsistent(question.type, question.options, question.correctAnswers)
    const contentChanged = ['content', 'options', 'correctAnswers', 'type'].some(
      (k) => k in payload
    )
    if (contentChanged) question.version += 1
    await question.save()
    await queue.dispatch('question.index', { questionId: question.id })
    return { data: question }
  }

  /** POST /questions/status — đổi trạng thái hàng loạt (vd: duyệt các câu vừa import) */
  async bulkStatus({ request, auth }: HttpContext) {
    const { ids, status } = await request.validateUsing(bulkStatusValidator)
    const user = auth.getUserOrFail()
    const updated = await Question.query()
      .if(!user.isAdmin, (w) => w.where('owner_id', user.id))
      .whereIn('id', ids)
      .update({ status, updated_at: new Date() })
    return { data: { updated: Array.isArray(updated) ? updated[0] : updated } }
  }

  /** DELETE /questions/:id — lưu trữ (không xóa vì có thể đã dùng trong bài thi) */
  async destroy({ params, auth, response }: HttpContext) {
    const question = await Question.findOrFail(params.id)
    access.assertOwner(auth.getUserOrFail(), question.ownerId)
    question.status = 'archived'
    await question.save()
    return response.noContent()
  }

  /** POST /questions/import (multipart: file) — import từ Word, xử lý nền */
  async import({ request, auth, response }: HttpContext) {
    const file = request.file('file', { size: '20mb', extnames: ['docx', 'odt', 'rtf', 'txt'] })
    if (!file || !file.isValid || !file.tmpPath) {
      return response.unprocessableEntity({
        message: file?.errors[0]?.message ?? 'Thiếu file Word (.docx)',
      })
    }
    const fileKey = `imports/${auth.user!.id}/${randomUUID()}${extname(file.clientName)}`
    await storage.putFile(fileKey, file.tmpPath, file.headers['content-type'])
    const job = await QuestionImport.create({
      ownerId: auth.user!.id,
      fileKey,
      fileName: file.clientName,
      status: 'pending',
      errors: [],
    })
    await queue.dispatch('question.import', { importId: job.id })
    return response.accepted({ data: job })
  }

  async importStatus({ params, auth }: HttpContext) {
    const job = await QuestionImport.findOrFail(params.id)
    access.assertOwner(auth.getUserOrFail(), job.ownerId)
    return { data: job }
  }
}
