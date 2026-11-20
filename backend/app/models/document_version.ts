import { DocumentVersionSchema } from '#database/schema'
import { belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Document from '#models/document'

export default class DocumentVersion extends DocumentVersionSchema {
  static readonly OFFICE_MIME = [
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.oasis.opendocument.text',
    'application/vnd.oasis.opendocument.presentation',
  ]

  @belongsTo(() => Document)
  declare document: BelongsTo<typeof Document>

  get isVideo() {
    return this.mimeType.startsWith('video/')
  }

  get isPdf() {
    return this.mimeType === 'application/pdf'
  }

  get isOffice() {
    return DocumentVersion.OFFICE_MIME.includes(this.mimeType)
  }
}
