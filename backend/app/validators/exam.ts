import vine from '@vinejs/vine'

const blueprintRule = vine.object({
  tags: vine.array(vine.string().trim().toLowerCase()).optional(),
  difficulty: vine.enum(['easy', 'medium', 'hard'] as const).optional(),
  type: vine.enum(['single', 'multiple', 'true_false', 'short', 'essay'] as const).optional(),
  count: vine.number().positive().max(200),
  points: vine.number().positive().max(100),
})

const fields = {
  title: vine.string().trim().maxLength(255),
  description: vine.string().trim().nullable().optional(),
  mode: vine.enum(['practice', 'exam'] as const).optional(),
  durationMinutes: vine.number().positive().max(600).optional(),
  maxAttempts: vine.number().positive().max(100).optional(),
  shuffleQuestions: vine.boolean().optional(),
  shuffleOptions: vine.boolean().optional(),
  showResult: vine.enum(['immediately', 'after_close', 'never'] as const).optional(),
  showAnswers: vine.boolean().optional(),
  passScore: vine.number().min(0).nullable().optional(),
  blueprint: vine.array(blueprintRule).nullable().optional(),
}

export const examValidator = vine.create(fields)
export const updateExamValidator = vine.create({ ...fields, title: fields.title.optional() })

export const examQuestionsValidator = vine.create({
  questions: vine.array(
    vine.object({
      questionId: vine.number().positive(),
      points: vine.number().positive().max(100).optional(),
    })
  ),
})

export const sessionValidator = vine.create({
  examId: vine.number().positive(),
  groupId: vine.number().positive(),
  title: vine.string().trim().maxLength(255),
  startsAt: vine.date({ formats: { utc: true } }),
  endsAt: vine.date({ formats: { utc: true } }).afterField('startsAt'),
  requiredDocumentId: vine.number().positive().nullable().optional(),
  accessCode: vine.string().trim().maxLength(50).nullable().optional(),
})

export const updateSessionValidator = vine.create({
  title: vine.string().trim().maxLength(255).optional(),
  startsAt: vine.date({ formats: { utc: true } }).optional(),
  endsAt: vine.date({ formats: { utc: true } }).optional(),
  requiredDocumentId: vine.number().positive().nullable().optional(),
  accessCode: vine.string().trim().maxLength(50).nullable().optional(),
})

export const startAttemptValidator = vine.create({
  accessCode: vine.string().trim().nullable().optional(),
})

export const saveAnswersValidator = vine.create({
  answers: vine.record(vine.array(vine.string().maxLength(20000)).maxLength(10)),
})

export const proctorEventValidator = vine.create({
  type: vine.enum(['tab_hidden', 'fullscreen_exit', 'reconnect', 'copy', 'paste'] as const),
  payload: vine.record(vine.any()).nullable().optional(),
})

export const gradeValidator = vine.create({
  questionId: vine.number().positive(),
  score: vine.number().min(0),
  comment: vine.string().trim().maxLength(5000).nullable().optional(),
})
