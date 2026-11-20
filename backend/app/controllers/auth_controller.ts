import User from '#models/user'
import { loginValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import UserTransformer from '#transformers/user_transformer'

export default class AuthController {
  /** POST /auth/login */
  async login({ request, response, serialize }: HttpContext) {
    const { email, password } = await request.validateUsing(loginValidator)
    const user = await User.verifyCredentials(email, password)
    if (!user.isActive) return response.forbidden({ message: 'Tài khoản đã bị khóa' })
    const token = await User.accessTokens.create(user)
    return serialize({ user: UserTransformer.transform(user), token: token.value!.release() })
  }

  /** GET /auth/me */
  async me({ auth, serialize }: HttpContext) {
    return serialize(UserTransformer.transform(auth.getUserOrFail()))
  }

  /** POST /auth/logout */
  async logout({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    if (user.currentAccessToken)
      await User.accessTokens.delete(user, user.currentAccessToken.identifier)
    return { message: 'Đã đăng xuất' }
  }
}
