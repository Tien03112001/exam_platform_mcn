import Attempt from '#models/attempt'
import Question from '#models/question'
import type ExamSession from '#models/exam_session'

/**
 * Báo cáo kỳ thi và phân tích câu hỏi.
 *
 * - Độ khó (p): tỉ lệ thí sinh làm đúng câu đó (0..1). p thấp => câu khó.
 * - Độ phân biệt (D): p(nhóm 27% điểm cao) - p(nhóm 27% điểm thấp).
 *   D < 0.2 => câu phân loại kém, nên xem lại.
 */
class ReportService {
  async session(session: ExamSession) {
    const attempts = await Attempt.query()
      .where('exam_session_id', session.id)
      .whereNot('status', 'in_progress')
      .preload('user')
      .orderBy('score', 'desc')

    // Lấy lượt có điểm cao nhất của mỗi học viên
    const best = new Map<number, Attempt>()
    for (const a of attempts) {
      const current = best.get(a.userId)
      if (!current || (a.score ?? 0) > (current.score ?? 0)) best.set(a.userId, a)
    }
    const finals = [...best.values()].sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    const scores = finals.map((a) => a.score ?? 0)
    const avg = scores.length ? scores.reduce((s, x) => s + x, 0) / scores.length : 0

    return {
      summary: {
        participants: finals.length,
        average: Math.round(avg * 100) / 100,
        highest: scores[0] ?? null,
        lowest: scores.at(-1) ?? null,
        pendingGrading: finals.filter((a) => a.status === 'submitted').length,
        distribution: this.distribution(finals),
      },
      results: finals.map((a) => ({
        attemptId: a.id,
        userId: a.userId,
        fullName: a.user.fullName,
        email: a.user.email,
        score: a.score,
        maxScore: a.maxScore,
        status: a.status,
        tabSwitches: a.tabSwitches,
        submittedAt: a.submittedAt,
      })),
      items: await this.itemAnalysis(finals),
    }
  }

  private distribution(attempts: Attempt[]) {
    const buckets = Array.from({ length: 10 }, (_, i) => ({
      range: `${i * 10}-${i * 10 + 10}%`,
      count: 0,
    }))
    for (const a of attempts) {
      if (!a.maxScore) continue
      const pct = Math.min(99.99, ((a.score ?? 0) / a.maxScore) * 100)
      buckets[Math.floor(pct / 10)].count++
    }
    return buckets
  }

  private async itemAnalysis(attempts: Attempt[]) {
    const questionIds = [...new Set(attempts.flatMap((a) => a.paper.map((p) => p.questionId)))]
    if (!questionIds.length) return []
    const questions = await Question.query().whereIn('id', questionIds)
    const groupSize = Math.max(1, Math.round(attempts.length * 0.27))
    const top = attempts.slice(0, groupSize)
    const bottom = attempts.slice(-groupSize)

    // Tỉ lệ điểm đạt được trên điểm tối đa của câu (câu tự luận được tính theo điểm từng phần)
    const rate = (list: Attempt[], qid: number) => {
      const graded = list.filter((a) => a.grading[String(qid)] !== undefined)
      if (!graded.length) return null
      const ratios = graded.map((a) => {
        const points = a.paper.find((p) => p.questionId === qid)?.points || 1
        return a.grading[String(qid)].score / points
      })
      return ratios.reduce((s, x) => s + x, 0) / ratios.length
    }

    return questions.map((q) => {
      const p = rate(attempts, q.id)
      const pTop = rate(top, q.id)
      const pBottom = rate(bottom, q.id)
      const discrimination = pTop !== null && pBottom !== null ? pTop - pBottom : null
      const optionCounts: Record<string, number> = {}
      for (const a of attempts)
        for (const opt of a.answers[String(q.id)] ?? [])
          optionCounts[opt] = (optionCounts[opt] ?? 0) + 1
      return {
        questionId: q.id,
        content: q.content.slice(0, 200),
        type: q.type,
        declaredDifficulty: q.difficulty,
        difficultyIndex: p === null ? null : Math.round(p * 100) / 100,
        discrimination: discrimination === null ? null : Math.round(discrimination * 100) / 100,
        flag: discrimination !== null && discrimination < 0.2 ? 'review' : null,
        optionCounts,
      }
    })
  }
}

export default new ReportService()
