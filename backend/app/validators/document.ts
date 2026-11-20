import vine from '@vinejs/vine'

export const createDocumentValidator = vine.create({
  title: vine.string().trim().maxLength(255),
  description: vine.string().trim().nullable().optional(),
  tags: vine.array(vine.string().trim().toLowerCase()).optional(),
  kind: vine.enum(['file', 'video', 'link'] as const),
  externalUrl: vine.string().url().optional().requiredWhen('kind', '=', 'link'),
  allowDownload: vine.boolean().optional(),
  watermark: vine.boolean().optional(),
  // Thông tin file sẽ upload (kind = file | video)
  fileName: vine.string().maxLength(255).optional().requiredWhen('kind', '!=', 'link'),
  mimeType: vine.string().maxLength(150).optional().requiredWhen('kind', '!=', 'link'),
  size: vine
    .number()
    .min(0)
    .max(2 * 1024 * 1024 * 1024)
    .optional(),
})

export const updateDocumentValidator = vine.create({
  title: vine.string().trim().maxLength(255).optional(),
  description: vine.string().trim().nullable().optional(),
  tags: vine.array(vine.string().trim().toLowerCase()).optional(),
  allowDownload: vine.boolean().optional(),
  watermark: vine.boolean().optional(),
})

export const newVersionValidator = vine.create({
  fileName: vine.string().maxLength(255),
  mimeType: vine.string().maxLength(150),
  size: vine
    .number()
    .min(0)
    .max(2 * 1024 * 1024 * 1024)
    .optional(),
})

export const shareValidator = vine.create({
  groupId: vine.number().positive().optional(),
  userId: vine.number().positive().optional().requiredIfMissing('groupId'),
  canDownload: vine.boolean().optional(),
  expiresAt: vine.date({ formats: { utc: true } }).optional(),
})

export const progressValidator = vine.create({
  secondsSpent: vine.number().min(0).max(3600),
  completed: vine.boolean().optional(),
})
