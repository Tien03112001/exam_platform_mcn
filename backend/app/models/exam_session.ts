import { ExamSessionSchema } from '#database/schema'
import { belongsTo, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import Exam from '#models/exam'
import Group from '#models/group'
import Attempt from '#models/attempt'

export default class ExamSession extends ExamSessionSchema {
  @belongsTo(() => Exam)
  declare exam: BelongsTo<typeof Exam>

  @belongsTo(() => Group)
  declare group: BelongsTo<typeof Group>

  @hasMany(() => Attempt)
  declare attempts: HasMany<typeof Attempt>

  get isOpen() {
    const now = DateTime.now()
    return now >= this.startsAt && now <= this.endsAt
  }

  get isClosed() {
    return DateTime.now() > this.endsAt
  }
}
