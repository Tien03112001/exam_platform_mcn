import type { HttpContext } from '@adonisjs/core/http'
import Attempt from '#models/attempt'
import ExamSession from '#models/exam_session'
import Question from '#models/question'
import access from '#services/access_service'
import grading from '#services/grading_service'
import { gradeValidator } from '#validators/exam'

/** Người ra đề chấm câu tự luận */
export default class GradingController {
  /** GET /sessions/:id/grading — các bài còn câu chưa chấm */
  async pending({ params, auth }: HttpContext) {
    const session = await ExamSession.findOrFail(params.id)
    await access.assertManageSession(auth.getUserOrFail(), session)
    const attempts = await Attempt.query()
      .where('exam_session_id', session.id)
      .whereIn('status', ['submitted', 'graded'])
      .preload('user')
      .orderBy('submitted_at')
    return {
      data: attempts.map((a) => ({
        attemptId: a.id,
        fullName: a.user.fullName,
        email: a.user.email,
        status: a.status,
        score: a.score,
        maxScore: a.maxScore,
        ungraded: a.paper.filter((p) => !a.grading[String(p.questionId)]).length,
      })),
    }
  }

  /** GET /grading/attempts/:id — toàn bộ bài làm kèm đáp án để chấm */
  async show({ params, auth }: HttpContext) {
    const attempt = await Attempt.query()
      .where('id', params.id)
      .preload('examSession')
      .preload('user')
      .firstOrFail()
    await access.assertManageSession(auth.getUserOrFail(), attempt.examSession)
    const questions = await Question.query().whereIn(
      'id',
      attempt.paper.map((p) => p.questionId)
    )
    const byId = new Map(questions.map((q) => [q.id, q]))
    return {
      data: {
        attemptId: attempt.id,
        session: { id: attempt.examSession.id, title: attempt.examSession.title },
        student: { fullName: attempt.user.fullName, email: attempt.user.email },
        status: attempt.status,
        score: attempt.score,
        maxScore: attempt.maxScore,
        tabSwitches: attempt.tabSwitches,
        items: attempt.paper.map((item, index) => {
          const q = byId.get(item.questionId)!
          return {
            index: index + 1,
            questionId: q.id,
            type: q.type,
            content: q.content,
            options: q.options,
            correctAnswers: q.correctAnswers,
            explanation: q.explanation,
            points: item.points,
            answer: attempt.answers[String(q.id)] ?? [],
            grade: attempt.grading[String(q.id)] ?? null,
          }
        }),
      },
    }
  }

  /** POST /grading/attempts/:id — chấm một câu */
  async grade({ params, request, auth }: HttpContext) {
    const user = auth.getUserOrFail()
    const attempt = await Attempt.query()
      .where('id', params.id)
      .preload('examSession')
      .firstOrFail()
    await access.assertManageSession(user, attempt.examSession)
    const { questionId, score, comment } = await request.validateUsing(gradeValidator)
    const updated = await grading.manualGrade(attempt, questionId, score, comment ?? null, user.id)
    return { data: { status: updated.status, score: updated.score, maxScore: updated.maxScore } }
  }
}
