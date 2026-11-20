import { QuestionImportSchema } from '#database/schema'
import { column } from '@adonisjs/lucid/orm'
import { jsonColumn } from '#models/helpers'

export default class QuestionImport extends QuestionImportSchema {
  @column(jsonColumn)
  declare errors: string[]
}
