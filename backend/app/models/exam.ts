import { ExamSchema } from '#database/schema'
import { column, hasMany, manyToMany } from '@adonisjs/lucid/orm'
import type { HasMany, ManyToMany } from '@adonisjs/lucid/types/relations'
import { decimalColumn, jsonColumn } from '#models/helpers'
import type { BlueprintRule } from '#types/domain'
import Question from '#models/question'
import ExamSession from '#models/exam_session'

export default class Exam extends ExamSchema {
  @column(jsonColumn)
  declare blueprint: BlueprintRule[] | null

  @column(decimalColumn)
  declare passScore: number | null

  @manyToMany(() => Question, {
    pivotTable: 'exam_questions',
    pivotColumns: ['position', 'points'],
  })
  declare questions: ManyToMany<typeof Question>

  @hasMany(() => ExamSession)
  declare sessions: HasMany<typeof ExamSession>
}
