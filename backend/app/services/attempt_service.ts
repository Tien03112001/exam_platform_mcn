import redis from '@adonisjs/redis/services/main'
import db from '@adonisjs/lucid/services/db'
import logger from '@adonisjs/core/services/logger'
import { Exception } from '@adonisjs/core/exceptions'
import { DateTime } from 'luxon'
import Attempt from '#models/attempt'
import type ExamSession from '#models/exam_session'
import DocumentView from '#models/document_view'
import ProctorEvent from '#models/proctor_event'
import paperService from '#services/paper_service'
import queue from '#services/queue_service'
import access from '#services/access_service'
import type User from '#models/user'
import type { AttemptAnswers } from '#types/domain'

const DEADLINES = 'attempts:deadlines'
const answersKey = (id: number) => `attempt:${id}:answers`

/**
 * Vòng đời một lượt làm bài.
 *
 * - Đồng hồ do server quyết định (deadline_at), không tin đồng hồ trình duyệt.
 * - Autosave chỉ ghi vào Redis (nhanh), khi nộp mới ghi PostgreSQL một lần.
 * - Bộ quét (start/scheduler.ts) tự nộp các lượt đã quá hạn.
 */
class AttemptService {
  async start(user: User, session: ExamSession, accessCode?: string | null) {
    await session.load('exam')
    const exam = session.exam

    const groupIds = await access.groupIds(user, 'student')
    if (!groupIds.includes(session.groupId))
      access.forbid('Bạn không thuộc nhóm được giao kỳ thi này')
    if (exam.status !== 'published') throw new Exception('Đề chưa được phát hành', { status: 422 })
    if (!session.isOpen)
      throw new Exception('Kỳ thi chưa mở hoặc đã đóng', { status: 422, code: 'E_CLOSED' })
    if (session.accessCode && session.accessCode !== accessCode) {
      throw new Exception('Mã truy cập không đúng', { status: 422, code: 'E_ACCESS_CODE' })
    }

    // Điều kiện mở đề: phải đọc xong tài liệu
    if (session.requiredDocumentId) {
      const view = await DocumentView.query()
        .where('document_id', session.requiredDocumentId)
        .where('user_id', user.id)
        .first()
      if (!view?.completed) {
        throw new Exception('Bạn cần đọc xong tài liệu bắt buộc trước khi vào thi', {
          status: 422,
          code: 'E_REQUIRED_DOCUMENT',
        })
      }
    }

    // Đang có lượt chưa nộp => tiếp tục lượt đó
    const running = await Attempt.query()
      .where('exam_session_id', session.id)
      .where('user_id', user.id)
      .where('status', 'in_progress')
      .first()
    if (running) return running

    const used = await Attempt.query()
      .where('exam_session_id', session.id)
      .where('user_id', user.id)
      .count('* as total')
    const usedCount = Number(used[0].$extras.total)
    if (usedCount >= exam.maxAttempts) {
      throw new Exception('Bạn đã dùng hết số lần làm bài', { status: 422, code: 'E_MAX_ATTEMPTS' })
    }

    const now = DateTime.now()
    const byDuration = now.plus({ minutes: exam.durationMinutes })
    const deadline = byDuration < session.endsAt ? byDuration : session.endsAt

    const attempt = await Attempt.create({
      examSessionId: session.id,
      userId: user.id,
      attemptNo: usedCount + 1,
      status: 'in_progress',
      startedAt: now,
      deadlineAt: deadline,
      paper: await paperService.build(exam),
      answers: {},
      grading: {},
    })
    await redis.zadd(DEADLINES, deadline.toMillis(), String(attempt.id))
    return attempt
  }

  /** Câu trả lời mới nhất: Redis (đang làm) ưu tiên hơn DB */
  async currentAnswers(attempt: Attempt): Promise<AttemptAnswers> {
    if (attempt.status !== 'in_progress') return attempt.answers
    const cached = await redis.hgetall(answersKey(attempt.id))
    const answers: AttemptAnswers = { ...attempt.answers }
    for (const [questionId, value] of Object.entries(cached))
      answers[questionId] = JSON.parse(value)
    return answers
  }

  async saveAnswers(attempt: Attempt, answers: AttemptAnswers) {
    this.assertRunning(attempt)
    const validIds = new Set(attempt.paper.map((p) => String(p.questionId)))
    const entries = Object.entries(answers).filter(([id]) => validIds.has(id))
    if (!entries.length) return
    const key = answersKey(attempt.id)
    await redis.hset(
      key,
      Object.fromEntries(entries.map(([id, value]) => [id, JSON.stringify(value ?? [])]))
    )
    await redis.expire(key, 60 * 60 * 24)
  }

  async logEvent(attempt: Attempt, type: string, payload: Record<string, unknown> | null) {
    if (attempt.status !== 'in_progress') return
    await ProctorEvent.create({ attemptId: attempt.id, type, payload })
    if (type === 'tab_hidden' || type === 'fullscreen_exit') {
      await Attempt.query().where('id', attempt.id).increment('tab_switches', 1)
    }
  }

  /**
   * Nộp bài — an toàn khi gọi nhiều lần (idempotent):
   * khóa dòng bằng SELECT ... FOR UPDATE, nếu đã nộp thì trả lại kết quả cũ.
   */
  async submit(attemptId: number, reason: 'user' | 'timeout' = 'user') {
    let justSubmitted = false
    const attempt = await db.transaction(async (trx) => {
      const locked = await Attempt.query({ client: trx })
        .where('id', attemptId)
        .forUpdate()
        .firstOrFail()
      if (locked.status !== 'in_progress') return locked
      locked.answers = await this.currentAnswers(locked)
      locked.status = 'submitted'
      locked.submittedAt = DateTime.now()
      await locked.useTransaction(trx).save()
      justSubmitted = true
      return locked
    })

    if (justSubmitted) {
      await redis.del(answersKey(attempt.id))
      await redis.zrem(DEADLINES, String(attempt.id))
      await queue.dispatch('attempt.grade', { attemptId: attempt.id })
      logger.info({ attemptId, reason }, 'Đã nộp bài')
    }
    return attempt
  }

  assertRunning(attempt: Attempt) {
    if (attempt.status !== 'in_progress') {
      throw new Exception('Bài làm đã được nộp', { status: 422, code: 'E_SUBMITTED' })
    }
    // Cho phép trễ 5 giây do độ trễ mạng
    if (DateTime.now() > attempt.deadlineAt.plus({ seconds: 5 })) {
      throw new Exception('Đã hết thời gian làm bài', { status: 422, code: 'E_TIMEOUT' })
    }
  }

  /** Tự nộp các lượt quá hạn (chạy định kỳ, có khóa để chỉ 1 instance xử lý) */
  async sweepExpired() {
    const lock = await redis.set('locks:attempt-sweeper', '1', 'EX', 30, 'NX')
    if (!lock) return 0
    try {
      const due = await redis.zrangebyscore(DEADLINES, 0, Date.now(), 'LIMIT', 0, 500)
      for (const id of due) {
        try {
          await this.submit(Number(id), 'timeout')
        } catch (error) {
          logger.error({ err: error, attemptId: id }, 'Tự nộp bài thất bại')
          await redis.zrem(DEADLINES, id)
        }
      }
      return due.length
    } finally {
      await redis.del('locks:attempt-sweeper')
    }
  }
}

export default new AttemptService()
