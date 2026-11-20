import vine from '@vinejs/vine'

const option = vine.object({
  id: vine.string().trim().maxLength(4),
  text: vine.string().trim().maxLength(2000),
})

const fields = {
  type: vine.enum(['single', 'multiple', 'true_false', 'short', 'essay'] as const),
  content: vine.string().trim().maxLength(20000),
  options: vine.array(option).maxLength(10).optional(),
  correctAnswers: vine.array(vine.string().trim()).optional(),
  explanation: vine.string().trim().nullable().optional(),
  difficulty: vine.enum(['easy', 'medium', 'hard'] as const).optional(),
  tags: vine.array(vine.string().trim().toLowerCase()).optional(),
  defaultPoints: vine.number().positive().max(100).optional(),
  status: vine.enum(['draft', 'ready', 'archived'] as const).optional(),
  sourceDocumentId: vine.number().positive().nullable().optional(),
  sourceRef: vine.string().trim().maxLength(255).nullable().optional(),
}

export const questionValidator = vine.create(fields)

export const updateQuestionValidator = vine.create({
  ...fields,
  type: fields.type.optional(),
  content: fields.content.optional(),
})

export const bulkStatusValidator = vine.create({
  ids: vine.array(vine.number().positive()).minLength(1),
  status: vine.enum(['draft', 'ready', 'archived'] as const),
})
