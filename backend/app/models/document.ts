import { DocumentSchema } from '#database/schema'
import { belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import { jsonColumn } from '#models/helpers'
import User from '#models/user'
import DocumentVersion from '#models/document_version'
import DocumentShare from '#models/document_share'

export default class Document extends DocumentSchema {
  @column(jsonColumn)
  declare tags: string[]

  @belongsTo(() => User, { foreignKey: 'ownerId' })
  declare owner: BelongsTo<typeof User>

  @hasMany(() => DocumentVersion)
  declare versions: HasMany<typeof DocumentVersion>

  @belongsTo(() => DocumentVersion, { foreignKey: 'currentVersionId' })
  declare currentVersion: BelongsTo<typeof DocumentVersion>

  @hasMany(() => DocumentShare)
  declare shares: HasMany<typeof DocumentShare>
}
