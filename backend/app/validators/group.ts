import vine from '@vinejs/vine'

export const groupValidator = vine.create({
  name: vine.string().trim().maxLength(200),
  description: vine.string().trim().nullable().optional(),
})

export const membersValidator = vine.create({
  members: vine
    .array(
      vine.object({
        userId: vine.number().positive(),
        memberRole: vine.enum(['teacher', 'student'] as const),
      })
    )
    .minLength(1),
})
