import { ProctorEventSchema } from '#database/schema'
import { column } from '@adonisjs/lucid/orm'
import { jsonColumn } from '#models/helpers'

export default class ProctorEvent extends ProctorEventSchema {
  @column(jsonColumn)
  declare payload: Record<string, unknown> | null
}
