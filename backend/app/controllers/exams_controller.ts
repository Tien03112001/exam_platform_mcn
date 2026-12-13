import db from '@adonisjs/lucid/services/db'
import type { HttpContext } from '@adonisjs/core/http'
import Exam from '#models/exam'
import Question from '#models/question'
import access from '#services/access_service'
import paperService from '#services/paper_service'
import { examQuestionsValidator, examValidator, updateExamValidator } from '#validators/exam'

/** Đề thi: đề cố định (chọn câu) hoặc đề theo ma trận (bốc ngẫu nhiên) */
export default class ExamsController {
  async index({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    // Admin xem toàn bộ đề; Người ra đề chỉ xem đề của mình
    const exams = await Exam.query()
      .if(!user.isAdmin, (w) => w.where('owner_id', user.id))
      .withCount('questions', (q) => q.as('questionCount'))
      .orderBy('updated_at', 'desc')
    return {
      data: exams.map((e) => ({
        ...e.serialize(),
        questionCount: Number(e.$extras.questionCount ?? 0),
      })),
    }
  }

  async store({ request, auth, response }: HttpContext) {
    const exam = await Exam.create({
      ...(await request.validateUsing(examValidator)),
      ownerId: auth.user!.id,
    })
    return response.created({ data: exam })
  }

  async show({ params, auth }: HttpContext) {
    const exam = await Exam.findOrFail(params.id)
    access.assertOwner(auth.getUserOrFail(), exam.ownerId)
    await exam.load('questions', (q) => q.orderBy('exam_questions.position'))
    return {
      data: {
        ...exam.serialize(),
        questions: exam.questions.map((q) => ({
          ...q.serialize(),
          points: Number(q.$extras.pivot_points),
          position: q.$extras.pivot_position,
        })),
      },
    }
  }

  async update({ params, request, auth }: HttpContext) {
    const exam = await Exam.findOrFail(params.id)
    access.assertOwner(auth.getUserOrFail(), exam.ownerId)
    exam.merge(await request.validateUsing(updateExamValidator))
    await exam.save()
    return { data: exam }
  }

  async destroy({ params, auth, response }: HttpContext) {
    const exam = await Exam.findOrFail(params.id)
    access.assertOwner(auth.getUserOrFail(), exam.ownerId)
    await exam.delete()
    return response.noContent()
  }

  /** PUT /exams/:id/questions — thay toàn bộ danh sách câu (đề cố định), giữ thứ tự gửi lên */
  async setQuestions({ params, request, auth }: HttpContext) {
    const user = auth.getUserOrFail()
    const exam = await Exam.findOrFail(params.id)
    access.assertOwner(user, exam.ownerId)
    const { questions } = await request.validateUsing(examQuestionsValidator)
    // Ngân hàng dùng chung: được dùng câu của mọi Người ra đề
    const owned = await Question.query()
      .whereIn(
        'id',
        questions.map((q) => q.questionId)
      )
    const byId = new Map(owned.map((q) => [q.id, q]))

    await db.transaction(async (trx) => {
      await trx.from('exam_questions').where('exam_id', exam.id).delete()
      const rows = questions
        .filter((q) => byId.has(q.questionId))
        .map((q, index) => ({
          exam_id: exam.id,
          question_id: q.questionId,
          position: index,
          points: q.points ?? byId.get(q.questionId)!.defaultPoints,
        }))
      if (rows.length) await trx.table('exam_questions').multiInsert(rows)
    })
    return { data: { count: questions.length } }
  }

  /** GET /exams/:id/preview — sinh thử một đề (kèm đáp án) để Người ra đề kiểm tra */
  async preview({ params, auth }: HttpContext) {
    const exam = await Exam.findOrFail(params.id)
    access.assertOwner(auth.getUserOrFail(), exam.ownerId)
    const paper = await paperService.build(exam)
    const questions = await Question.query().whereIn(
      'id',
      paper.map((p) => p.questionId)
    )
    const byId = new Map(questions.map((q) => [q.id, q]))
    return {
      data: paper.map((item, index) => {
        const q = byId.get(item.questionId)!
        return {
          index: index + 1,
          ...q.serialize(),
          points: item.points,
          options: item.optionOrder.map((id) => q.options.find((o) => o.id === id)),
        }
      }),
    }
  }

  /** POST /exams/:id/publish — kiểm tra đề sinh được rồi mới phát hành */
  async publish({ params, auth }: HttpContext) {
    const exam = await Exam.findOrFail(params.id)
    access.assertOwner(auth.getUserOrFail(), exam.ownerId)
    await paperService.build(exam)
    exam.status = 'published'
    await exam.save()
    return { data: exam }
  }
}
