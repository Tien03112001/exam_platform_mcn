import type { HttpContext } from '@adonisjs/core/http'
import Attempt from '#models/attempt'
import ExamSession from '#models/exam_session'
import Question from '#models/question'
import attemptService from '#services/attempt_service'
import paperService from '#services/paper_service'
import access from '#services/access_service'
import {
  proctorEventValidator,
  saveAnswersValidator,
  startAttemptValidator,
} from '#validators/exam'

/** Học viên làm bài thi */
export default class AttemptsController {
  private async ownAttempt(ctx: HttpContext) {
    const attempt = await Attempt.findOrFail(ctx.params.id)
    if (attempt.userId !== ctx.auth.user!.id) access.forbid()
    return attempt
  }

  /** POST /sessions/:id/attempts — bắt đầu (hoặc tiếp tục) lượt làm bài */
  async start({ params, request, auth, response }: HttpContext) {
    const session = await ExamSession.findOrFail(params.id)
    const { accessCode } = await request.validateUsing(startAttemptValidator)
    const attempt = await attemptService.start(auth.getUserOrFail(), session, accessCode)
    return response.created({ data: { attemptId: attempt.id } })
  }

  /** GET /attempts/:id — đề (không kèm đáp án) + câu đã trả lời + thời gian còn lại theo server */
  async show(ctx: HttpContext) {
    const attempt = await this.ownAttempt(ctx)
    await attempt.load('examSession', (q) => q.preload('exam'))
    const exam = attempt.examSession.exam
    return {
      data: {
        id: attempt.id,
        status: attempt.status,
        title: attempt.examSession.title,
        examTitle: exam.title,
        mode: exam.mode,
        deadlineAt: attempt.deadlineAt,
        serverNow: new Date().toISOString(),
        remainingSeconds: Math.max(
          0,
          Math.floor((attempt.deadlineAt.toMillis() - Date.now()) / 1000)
        ),
        questions: await paperService.publicPaper(attempt.paper),
        answers: await attemptService.currentAnswers(attempt),
      },
    }
  }

  /** PUT /attempts/:id/answers — autosave vào Redis */
  async save(ctx: HttpContext) {
    const attempt = await this.ownAttempt(ctx)
    const { answers } = await ctx.request.validateUsing(saveAnswersValidator)
    await attemptService.saveAnswers(attempt, answers)
    return {
      data: {
        savedAt: new Date().toISOString(),
        remainingSeconds: Math.max(
          0,
          Math.floor((attempt.deadlineAt.toMillis() - Date.now()) / 1000)
        ),
      },
    }
  }

  /** POST /attempts/:id/events — log giám sát (rời tab, thoát toàn màn hình...) */
  async event(ctx: HttpContext) {
    const attempt = await this.ownAttempt(ctx)
    const { type, payload } = await ctx.request.validateUsing(proctorEventValidator)
    await attemptService.logEvent(attempt, type, payload ?? null)
    return ctx.response.noContent()
  }

  /** POST /attempts/:id/submit — idempotent: gọi lại nhiều lần vẫn chỉ nộp một bài */
  async submit(ctx: HttpContext) {
    const attempt = await this.ownAttempt(ctx)
    if (attempt.status === 'in_progress')
      await attemptService.saveAnswers(attempt, ctx.request.input('answers', {})).catch(() => {})
    const submitted = await attemptService.submit(attempt.id, 'user')
    return {
      data: { id: submitted.id, status: submitted.status, submittedAt: submitted.submittedAt },
    }
  }

  /**
   * GET /attempts/:id/result
   * Hiển thị theo cấu hình đề. Câu sai kèm liên kết về tài liệu nguồn để ôn lại.
   */
  async result(ctx: HttpContext) {
    const attempt = await this.ownAttempt(ctx)
    await attempt.load('examSession', (q) => q.preload('exam'))
    const session = attempt.examSession
    const exam = session.exam

    const visible =
      attempt.status !== 'in_progress' &&
      (exam.showResult === 'immediately' || (exam.showResult === 'after_close' && session.isClosed))
    if (!visible) {
      return {
        data: {
          id: attempt.id,
          status: attempt.status,
          visible: false,
          message:
            exam.showResult === 'never'
              ? 'Kết quả không được công bố cho học viên'
              : 'Kết quả sẽ có sau khi kỳ thi kết thúc',
        },
      }
    }

    const questions = await Question.query()
      .whereIn(
        'id',
        attempt.paper.map((p) => p.questionId)
      )
      .preload('sourceDocument')
    const byId = new Map(questions.map((q) => [q.id, q]))
    const showAnswers = exam.showAnswers || exam.mode === 'practice'

    return {
      data: {
        id: attempt.id,
        visible: true,
        status: attempt.status,
        score: attempt.score,
        maxScore: attempt.maxScore,
        // Chỉ kết luận đạt/chưa đạt khi đã chấm xong toàn bộ
        passed:
          exam.passScore !== null && attempt.status === 'graded' && attempt.score !== null
            ? attempt.score >= exam.passScore
            : null,
        submittedAt: attempt.submittedAt,
        items: attempt.paper.map((item, index) => {
          const q = byId.get(item.questionId)!
          const grade = attempt.grading[String(q.id)]
          return {
            index: index + 1,
            questionId: q.id,
            type: q.type,
            content: q.content,
            options: item.optionOrder
              .map((id) => q.options.find((o) => o.id === id))
              .filter(Boolean),
            points: item.points,
            yourAnswer: attempt.answers[String(q.id)] ?? [],
            score: grade?.score ?? null,
            correct: grade?.correct ?? null,
            comment: grade?.comment ?? null,
            correctAnswers: showAnswers ? q.correctAnswers : undefined,
            explanation: showAnswers ? q.explanation : undefined,
            // Điểm khác biệt: câu sai dẫn về đúng phần tài liệu nguồn
            review:
              grade && !grade.correct && q.sourceDocument
                ? {
                    documentId: q.sourceDocument.id,
                    title: q.sourceDocument.title,
                    ref: q.sourceRef,
                  }
                : null,
          }
        }),
      },
    }
  }
}
