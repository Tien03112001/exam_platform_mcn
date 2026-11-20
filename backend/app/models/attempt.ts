import { AttemptSchema } from '#database/schema'
import { belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import { decimalColumn, jsonColumn } from '#models/helpers'
import type { AttemptAnswers, AttemptGrading, PaperItem } from '#types/domain'
import ExamSession from '#models/exam_session'
import User from '#models/user'
import ProctorEvent from '#models/proctor_event'

export default class Attempt extends AttemptSchema {
  @column(jsonColumn)
  declare paper: PaperItem[]

  @column(jsonColumn)
  declare answers: AttemptAnswers

  @column(jsonColumn)
  declare grading: AttemptGrading

  @column(decimalColumn)
  declare score: number | null

  @column(decimalColumn)
  declare maxScore: number | null

  @belongsTo(() => ExamSession)
  declare examSession: BelongsTo<typeof ExamSession>

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>

  @hasMany(() => ProctorEvent)
  declare proctorEvents: HasMany<typeof ProctorEvent>
}
