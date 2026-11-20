import { GroupSchema } from '#database/schema'
import { manyToMany } from '@adonisjs/lucid/orm'
import type { ManyToMany } from '@adonisjs/lucid/types/relations'
import User from '#models/user'

export default class Group extends GroupSchema {
  @manyToMany(() => User, {
    pivotTable: 'group_members',
    pivotColumns: ['member_role'],
    pivotTimestamps: true,
  })
  declare members: ManyToMany<typeof User>
}
