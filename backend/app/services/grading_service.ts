import Attempt from '#models/attempt'
import Question from '#models/question'
import type { AttemptGrading } from '#types/domain'

/**
 * Chấm điểm:
 * - Câu khách quan chấm tự động (gọi từ job `attempt.grade`).
 * - Câu tự luận do Người ra đề chấm tay.
 * - Lượt làm chuyển sang `graded` khi mọi câu đã có điểm.
 */
class GradingService {
  normalize(value: string) {
    return value.trim().toLowerCase().normalize('NFC').replace(/\s+/g, ' ')
  }

  gradeQuestion(question: Question, answer: string[] | undefined, points: number) {
    const given = (answer ?? []).filter(Boolean)
    switch (question.type) {
      case 'single':
      case 'true_false': {
        const correct = given.length === 1 && question.correctAnswers.includes(given[0])
        return { score: correct ? points : 0, correct }
      }
      case 'multiple': {
        // Chấm "đúng hết mới có điểm" — dễ giải thích, tránh đoán mò
        const expected = [...question.correctAnswers].sort().join(',')
        const correct = [...new Set(given)].sort().join(',') === expected
        return { score: correct ? points : 0, correct }
      }
      case 'short': {
        const accepted = question.correctAnswers.map((a) => this.normalize(a))
        const correct = given.length > 0 && accepted.includes(this.normalize(given[0]))
        return { score: correct ? points : 0, correct }
      }
      default:
        return null // essay: chờ chấm tay
    }
  }

  async autoGrade(attemptId: number) {
    const attempt = await Attempt.findOrFail(attemptId)
    if (attempt.status === 'in_progress') return

    const questions = await Question.query().whereIn(
      'id',
      attempt.paper.map((p) => p.questionId)
    )
    const byId = new Map(questions.map((q) => [q.id, q]))
    const grading: AttemptGrading = { ...attempt.grading }

    for (const item of attempt.paper) {
      const question = byId.get(item.questionId)
      if (!question) continue
      const key = String(item.questionId)
      if (grading[key]?.gradedBy) continue // giữ điểm đã chấm tay
      const result = this.gradeQuestion(question, attempt.answers[key], item.points)
      if (result) grading[key] = { ...result, comment: null, gradedBy: null }
    }

    attempt.grading = grading
    this.recompute(attempt)
    await attempt.save()
  }

  /** Người ra đề chấm một câu (tự luận hoặc chỉnh điểm câu khách quan) */
  async manualGrade(
    attempt: Attempt,
    questionId: number,
    score: number,
    comment: string | null,
    graderId: number
  ) {
    const item = attempt.paper.find((p) => p.questionId === questionId)
    if (!item) throw new Error('Câu hỏi không thuộc bài làm này')
    const bounded = Math.max(0, Math.min(score, item.points))
    attempt.grading = {
      ...attempt.grading,
      [String(questionId)]: {
        score: bounded,
        correct: bounded >= item.points,
        comment,
        gradedBy: graderId,
      },
    }
    this.recompute(attempt)
    await attempt.save()
    return attempt
  }

  recompute(attempt: Attempt) {
    attempt.maxScore = attempt.paper.reduce((sum, p) => sum + p.points, 0)
    attempt.score = Object.values(attempt.grading).reduce((sum, g) => sum + g.score, 0)
    const allGraded = attempt.paper.every(
      (p) => attempt.grading[String(p.questionId)] !== undefined
    )
    attempt.status = allGraded ? 'graded' : 'submitted'
  }
}

export default new GradingService()
