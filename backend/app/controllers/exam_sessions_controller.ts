import type { HttpContext } from '@adonisjs/core/http'
import Exam from '#models/exam'
import ExamSession from '#models/exam_session'
import Attempt from '#models/attempt'
import DocumentView from '#models/document_view'
import access from '#services/access_service'
import reportService from '#services/report_service'
import { sessionValidator, updateSessionValidator } from '#validators/exam'

/** Kỳ thi = một đề giao cho một nhóm trong một khoảng thời gian */
export default class ExamSessionsController {
  /**
   * GET /sessions
   * - Người ra đề/Admin: các kỳ thi mình quản lý
   * - Học viên: các kỳ thi của nhóm mình, kèm trạng thái làm bài
   */
  async index({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    const query = ExamSession.query().preload('exam').preload('group').orderBy('starts_at', 'desc')

    if (user.role === 'student') {
      query
        .whereIn('group_id', await access.groupIds(user, 'student'))
        .whereHas('exam', (q) => q.where('status', 'published'))
      const sessions = await query
      const attempts = await Attempt.query()
        .where('user_id', user.id)
        .whereIn(
          'exam_session_id',
          sessions.map((s) => s.id)
        )
      const docs = await DocumentView.query()
        .where('user_id', user.id)
        .where('completed', true)
        .select('document_id')
      const readDocs = new Set(docs.map((d) => d.documentId))
      return {
        data: sessions.map((s) => {
          const mine = attempts.filter((a) => a.examSessionId === s.id)
          return {
            id: s.id,
            title: s.title,
            examTitle: s.exam.title,
            mode: s.exam.mode,
            groupName: s.group.name,
            startsAt: s.startsAt,
            endsAt: s.endsAt,
            durationMinutes: s.exam.durationMinutes,
            maxAttempts: s.exam.maxAttempts,
            hasAccessCode: Boolean(s.accessCode),
            requiredDocumentId: s.requiredDocumentId,
            requiredDocumentDone: s.requiredDocumentId ? readDocs.has(s.requiredDocumentId) : true,
            state: s.isOpen ? 'open' : s.isClosed ? 'closed' : 'upcoming',
            attempts: mine.map((a) => ({
              id: a.id,
              status: a.status,
              attemptNo: a.attemptNo,
              submittedAt: a.submittedAt,
            })),
          }
        }),
      }
    }

    if (!user.isAdmin) {
      const groupIds = await access.groupIds(user, 'teacher')
      query.where((q) => q.where('created_by', user.id).orWhereIn('group_id', groupIds))
    }
    const sessions = await query
    return {
      data: sessions.map((s) => ({
        ...s.serialize(),
        examTitle: s.exam.title,
        groupName: s.group.name,
        state: s.isOpen ? 'open' : s.isClosed ? 'closed' : 'upcoming',
      })),
    }
  }

  async store({ request, auth, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const payload = await request.validateUsing(sessionValidator)
    const exam = await Exam.findOrFail(payload.examId)
    access.assertOwner(user, exam.ownerId)
    await access.assertManageGroup(user, payload.groupId)
    if (exam.status !== 'published')
      return response.unprocessableEntity({ message: 'Hãy phát hành đề trước khi giao' })

    const session = await ExamSession.create({
      ...payload,
      createdBy: user.id,
    })
    return response.created({ data: session })
  }

  async show({ params, auth }: HttpContext) {
    const session = await ExamSession.query()
      .where('id', params.id)
      .preload('exam')
      .preload('group')
      .firstOrFail()
    await access.assertManageSession(auth.getUserOrFail(), session)
    return { data: session }
  }

  async update({ params, request, auth }: HttpContext) {
    const session = await ExamSession.findOrFail(params.id)
    await access.assertManageSession(auth.getUserOrFail(), session)
    const payload = await request.validateUsing(updateSessionValidator)
    session.merge({
      ...payload,
      startsAt: payload.startsAt ?? session.startsAt,
      endsAt: payload.endsAt ?? session.endsAt,
    })
    await session.save()
    return { data: session }
  }

  async destroy({ params, auth, response }: HttpContext) {
    const session = await ExamSession.findOrFail(params.id)
    await access.assertManageSession(auth.getUserOrFail(), session)
    await session.delete()
    return response.noContent()
  }

  /** GET /sessions/:id/monitor — theo dõi trực tiếp (frontend gọi lại mỗi 5 giây) */
  async monitor({ params, auth }: HttpContext) {
    const session = await ExamSession.findOrFail(params.id)
    await access.assertManageSession(auth.getUserOrFail(), session)
    const attempts = await Attempt.query()
      .where('exam_session_id', session.id)
      .preload('user')
      .preload('proctorEvents', (q) => q.orderBy('created_at', 'desc').limit(5))
      .orderBy('started_at', 'desc')
    return {
      data: attempts.map((a) => ({
        attemptId: a.id,
        fullName: a.user.fullName,
        email: a.user.email,
        status: a.status,
        startedAt: a.startedAt,
        deadlineAt: a.deadlineAt,
        submittedAt: a.submittedAt,
        tabSwitches: a.tabSwitches,
        score: a.score,
        recentEvents: a.proctorEvents.map((e) => ({ type: e.type, at: e.createdAt })),
      })),
    }
  }

  /** GET /sessions/:id/report — thống kê điểm + phân tích câu hỏi */
  async report({ params, auth }: HttpContext) {
    const session = await ExamSession.findOrFail(params.id)
    await access.assertManageSession(auth.getUserOrFail(), session)
    return { data: await reportService.session(session) }
  }

  /** GET /sessions/:id/export — bảng điểm CSV (mở được bằng Excel) */
  async export({ params, auth, response }: HttpContext) {
    const session = await ExamSession.findOrFail(params.id)
    await access.assertManageSession(auth.getUserOrFail(), session)
    const { results } = await reportService.session(session)
    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const csv = [
      ['Họ tên', 'Email', 'Điểm', 'Điểm tối đa', 'Trạng thái', 'Số lần rời tab', 'Nộp lúc']
        .map(escape)
        .join(','),
      ...results.map((r) =>
        [r.fullName, r.email, r.score, r.maxScore, r.status, r.tabSwitches, r.submittedAt?.toISO()]
          .map(escape)
          .join(',')
      ),
    ].join('\r\n')
    response.header('Content-Type', 'text/csv; charset=utf-8')
    response.header(
      'Content-Disposition',
      `attachment; filename="bang-diem-ky-thi-${session.id}.csv"`
    )
    return '﻿' + csv
  }
}
