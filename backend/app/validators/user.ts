import vine from '@vinejs/vine'

const email = () => vine.string().email().maxLength(254)
const password = () => vine.string().minLength(8).maxLength(64)
const role = () => vine.enum(['admin', 'teacher', 'student'] as const)

export const loginValidator = vine.create({
  email: email(),
  password: vine.string(),
})

export const createUserValidator = vine.create({
  fullName: vine.string().trim().maxLength(120),
  email: email().unique({ table: 'users', column: 'email' }),
  password: password(),
  role: role(),
})

export const updateUserValidator = vine.create({
  fullName: vine.string().trim().maxLength(120).optional(),
  password: password().optional(),
  role: role().optional(),
  isActive: vine.boolean().optional(),
})

/** Thêm nhiều người dùng một lần (frontend đọc file Excel/CSV rồi gửi JSON) */
export const bulkUsersValidator = vine.create({
  users: vine
    .array(
      vine.object({
        fullName: vine.string().trim().maxLength(120),
        email: email(),
        password: password(),
        role: role(),
      })
    )
    .minLength(1)
    .maxLength(1000),
})
