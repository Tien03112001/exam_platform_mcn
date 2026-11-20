import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import type { Role } from '#types/domain'

/**
 * Chỉ cho phép các vai trò được liệt kê.
 * Dùng: .use(middleware.role({ roles: ['admin', 'teacher'] }))
 */
export default class RoleMiddleware {
  async handle(ctx: HttpContext, next: NextFn, options: { roles: Role[] }) {
    const user = ctx.auth.getUserOrFail()
    if (!user.isActive) {
      return ctx.response.forbidden({ message: 'Tài khoản đã bị khóa' })
    }
    if (!options.roles.includes(user.role)) {
      return ctx.response.forbidden({ message: 'Bạn không có quyền truy cập chức năng này' })
    }
    return next()
  }
}
