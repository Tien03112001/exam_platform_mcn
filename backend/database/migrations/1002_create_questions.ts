import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Ngân hàng câu hỏi và các lượt import từ file Word.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('questions', (table) => {
      table.increments('id')
      table
        .integer('owner_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
      // single | multiple | true_false | short | essay
      table.string('type', 20).notNullable()
      table.text('content').notNullable()
      // [{ id: 'A', text: '...' }]
      table.jsonb('options').notNullable().defaultTo('[]')
      // single/true_false: ['A'] · multiple: ['A','C'] · short: ['đáp án 1','đáp án 2'] · essay: []
      table.jsonb('correct_answers').notNullable().defaultTo('[]')
      table.text('explanation').nullable()
      // easy | medium | hard
      table.string('difficulty', 10).notNullable().defaultTo('medium')
      table.jsonb('tags').notNullable().defaultTo('[]')
      table.decimal('default_points', 6, 2).notNullable().defaultTo(1)
      // draft | ready | archived
      table.string('status', 10).notNullable().defaultTo('draft')
      table.integer('version').notNullable().defaultTo(1)
      // Liên kết với tài liệu nguồn: câu sai -> dẫn về đúng trang/mục để ôn lại
      table
        .integer('source_document_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('documents')
        .onDelete('SET NULL')
      table.string('source_ref').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
      table.index(['owner_id', 'status'])
    })

    this.schema.createTable('question_imports', (table) => {
      table.increments('id')
      table
        .integer('owner_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
      table.string('file_key').notNullable()
      table.string('file_name').notNullable()
      // pending | processing | done | failed
      table.string('status', 20).notNullable().defaultTo('pending')
      table.integer('created_count').notNullable().defaultTo(0)
      table.jsonb('errors').notNullable().defaultTo('[]')
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable('question_imports')
    this.schema.dropTable('questions')
  }
}
