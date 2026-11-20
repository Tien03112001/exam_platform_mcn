import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Học liệu: tài liệu, phiên bản, chia sẻ và lượt xem.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('documents', (table) => {
      table.increments('id')
      table.string('title').notNullable()
      table.text('description').nullable()
      table
        .integer('owner_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
      table.jsonb('tags').notNullable().defaultTo('[]')
      // file | video | link
      table.string('kind', 20).notNullable().defaultTo('file')
      table.string('external_url').nullable()
      table.integer('current_version_id').unsigned().nullable()
      table.boolean('allow_download').notNullable().defaultTo(true)
      table.boolean('watermark').notNullable().defaultTo(false)
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })

    this.schema.createTable('document_versions', (table) => {
      table.increments('id')
      table
        .integer('document_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('documents')
        .onDelete('CASCADE')
      table.integer('version_no').notNullable()
      table.string('file_key').notNullable()
      table.string('file_name').notNullable()
      table.string('mime_type').notNullable()
      table.bigInteger('size').notNullable().defaultTo(0)
      // Bản PDF xem trước (sau khi LibreOffice chuyển đổi)
      table.string('preview_key').nullable()
      // Playlist HLS (sau khi FFmpeg chuyển đổi video)
      table.string('hls_key').nullable()
      table.text('extracted_text').nullable()
      // uploading | processing | ready | failed
      table.string('status', 20).notNullable().defaultTo('uploading')
      table.text('error').nullable()
      table.integer('created_by').unsigned().references('id').inTable('users').onDelete('SET NULL')
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
      table.unique(['document_id', 'version_no'])
    })

    this.schema.createTable('document_shares', (table) => {
      table.increments('id')
      table
        .integer('document_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('documents')
        .onDelete('CASCADE')
      table
        .integer('group_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('groups')
        .onDelete('CASCADE')
      table
        .integer('user_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
      table.boolean('can_download').notNullable().defaultTo(false)
      table.timestamp('expires_at').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })

    this.schema.createTable('document_views', (table) => {
      table.increments('id')
      table
        .integer('document_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('documents')
        .onDelete('CASCADE')
      table
        .integer('user_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
      table.integer('seconds_spent').notNullable().defaultTo(0)
      table.boolean('completed').notNullable().defaultTo(false)
      table.boolean('downloaded').notNullable().defaultTo(false)
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
      table.unique(['document_id', 'user_id'])
    })
  }

  async down() {
    this.schema.dropTable('document_views')
    this.schema.dropTable('document_shares')
    this.schema.dropTable('document_versions')
    this.schema.dropTable('documents')
  }
}
