import { Exception } from '@adonisjs/core/exceptions'
import Question from '#models/question'
import type Exam from '#models/exam'
import type { PaperItem } from '#types/domain'

/**
 * Sinh đề riêng cho từng lượt làm bài: đề cố định hoặc bốc ngẫu nhiên theo ma trận,
 * sau đó trộn thứ tự câu hỏi / phương án theo cấu hình của đề.
 */
class PaperService {
  shuffle<T>(items: T[]) {
    const copy = [...items]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
    }
    return copy
  }

  async build(exam: Exam): Promise<PaperItem[]> {
    let picked: { question: Question; points: number }[]

    if (exam.blueprint?.length) {
      picked = []
      const used = new Set<number>()
      // Ngân hàng dùng chung: bốc từ toàn bộ câu "Sẵn sàng" của mọi Người ra đề
      for (const rule of exam.blueprint) {
        const query = Question.query()
          .where('status', 'ready')
          .whereNotIn('id', [...used])
        if (rule.difficulty) query.where('difficulty', rule.difficulty)
        if (rule.type) query.where('type', rule.type)
        if (rule.tags?.length) query.whereRaw('tags \\?| ?', [rule.tags])
        const candidates = await query.orderByRaw('random()').limit(rule.count)
        if (candidates.length < rule.count) {
          throw new Exception(
            `Ngân hàng không đủ câu cho quy tắc ${JSON.stringify(rule)} (cần ${rule.count}, có ${candidates.length})`,
            { status: 422, code: 'E_BLUEPRINT' }
          )
        }
        for (const question of candidates) {
          used.add(question.id)
          picked.push({ question, points: rule.points })
        }
      }
    } else {
      await exam.load('questions', (q) => q.orderBy('exam_questions.position'))
      picked = exam.questions.map((question) => ({
        question,
        points: Number(question.$extras.pivot_points ?? question.defaultPoints),
      }))
    }

    if (!picked.length)
      throw new Exception('Đề chưa có câu hỏi', { status: 422, code: 'E_EMPTY_EXAM' })

    const ordered = exam.shuffleQuestions ? this.shuffle(picked) : picked
    return ordered.map(({ question, points }) => {
      const ids = question.options.map((o) => o.id)
      const keepOrder = !exam.shuffleOptions || question.type === 'true_false'
      return { questionId: question.id, points, optionOrder: keepOrder ? ids : this.shuffle(ids) }
    })
  }

  /** Câu hỏi gửi xuống trình duyệt: KHÔNG kèm đáp án và lời giải */
  async publicPaper(paper: PaperItem[]) {
    const questions = await Question.query().whereIn(
      'id',
      paper.map((p) => p.questionId)
    )
    const byId = new Map(questions.map((q) => [q.id, q]))
    return paper.map((item, index) => {
      const q = byId.get(item.questionId)!
      const optionById = new Map(q.options.map((o) => [o.id, o]))
      return {
        index: index + 1,
        questionId: q.id,
        type: q.type,
        content: q.content,
        points: item.points,
        options: item.optionOrder.map((id) => optionById.get(id)!).filter(Boolean),
      }
    })
  }
}

export default new PaperService()
