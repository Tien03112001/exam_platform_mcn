import db from '@adonisjs/lucid/services/db'
import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import { bulkUsersValidator, createUserValidator, updateUserValidator } from '#validators/user'

/** Quản lý người dùng — chỉ Admin (Người ra đề được phép tìm kiếm để thêm vào nhóm) */
export default class UsersController {
  /** GET /users?role=&q=&page= */
  async index({ request }: HttpContext) {
    const { role, q, page = 1, perPage = 20 } = request.qs()
    const query = User.query().orderBy('id', 'desc')
    if (role) query.where('role', role)
    if (q) query.where((w) => w.whereILike('email', `%${q}%`).orWhereILike('full_name', `%${q}%`))
    return query.paginate(Number(page), Math.min(Number(perPage), 100))
  }

  async store({ request, response }: HttpContext) {
    const payload = await request.validateUsing(createUserValidator)
    const user = await User.create(payload)
    return response.created({ data: user })
  }

  /** POST /users/bulk — bỏ qua email đã tồn tại */
  async bulk({ request }: HttpContext) {
    const { users } = await request.validateUsing(bulkUsersValidator)
    const rows = await db
      .from('users')
      .whereIn(
        'email',
        users.map((u) => u.email.toLowerCase())
      )
      .select('email')
    const existing = new Set(rows.map((r) => r.email as string))
    const fresh = users.filter((u) => !existing.has(u.email.toLowerCase()))
    const created = await db.transaction((trx) => User.createMany(fresh, { client: trx }))
    return { data: { created: created.length, skipped: users.length - fresh.length } }
  }

  async update({ params, request }: HttpContext) {
    const user = await User.findOrFail(params.id)
    user.merge(await request.validateUsing(updateUserValidator))
    await user.save()
    return { data: user }
  }

  /** DELETE /users/:id — khóa tài khoản thay vì xóa để giữ lịch sử thi */
  async destroy({ params, auth, response }: HttpContext) {
    const user = await User.findOrFail(params.id)
    if (user.id === auth.user!.id)
      return response.badRequest({ message: 'Không thể tự khóa tài khoản của mình' })
    user.isActive = false
    await user.save()
    return { data: user }
  }
}
