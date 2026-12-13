import { QuestionSchema } from '#database/schema'
import { belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { decimalColumn, jsonColumn } from '#models/helpers'
import type { QuestionOption } from '#types/domain'
import Document from '#models/document'
import User from '#models/user'

export default class Question extends QuestionSchema {
  @column(jsonColumn)
  declare options: QuestionOption[]

  @column(jsonColumn)
  declare correctAnswers: string[]

  @column(jsonColumn)
  declare tags: string[]

  @column(decimalColumn)
  declare defaultPoints: number

  @belongsTo(() => User, { foreignKey: 'ownerId' })
  declare owner: BelongsTo<typeof User>

  @belongsTo(() => Document, { foreignKey: 'sourceDocumentId' })
  declare sourceDocument: BelongsTo<typeof Document>

  /** Câu khách quan có thể chấm tự động */
  get isAutoGradable() {
    return this.type !== 'essay'
  }
}
