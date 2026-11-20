import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Đề thi, câu hỏi trong đề, kỳ thi (giao cho nhóm), lượt làm bài và log giám sát.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('exams', (table) => {
      table.increments('id')
      table
        .integer('owner_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
      table.string('title').notNullable()
      table.text('description').nullable()
      // practice (luyện tập) | exam (kiểm tra/thi)
      table.string('mode', 10).notNullable().defaultTo('exam')
      table.integer('duration_minutes').notNullable().defaultTo(45)
      table.integer('max_attempts').notNullable().defaultTo(1)
      table.boolean('shuffle_questions').notNullable().defaultTo(true)
      table.boolean('shuffle_options').notNullable().defaultTo(true)
      // immediately | after_close | never
      table.string('show_result', 20).notNullable().defaultTo('immediately')
      table.boolean('show_answers').notNullable().defaultTo(false)
      table.decimal('pass_score', 6, 2).nullable()
      // null => đề cố định (exam_questions) · mảng => đề theo ma trận
      // [{ tags: ['chuong-1'], difficulty: 'easy', count: 5, points: 1 }]
      table.jsonb('blueprint').nullable()
      // draft | published
      table.string('status', 10).notNullable().defaultTo('draft')
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })

    this.schema.createTable('exam_questions', (table) => {
      table.increments('id')
      table
        .integer('exam_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('exams')
        .onDelete('CASCADE')
      table
        .integer('question_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('questions')
        .onDelete('CASCADE')
      table.integer('position').notNullable().defaultTo(0)
      table.decimal('points', 6, 2).notNullable().defaultTo(1)
      table.unique(['exam_id', 'question_id'])
    })

    this.schema.createTable('exam_sessions', (table) => {
      table.increments('id')
      table
        .integer('exam_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('exams')
        .onDelete('CASCADE')
      table
        .integer('group_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('groups')
        .onDelete('CASCADE')
      table.string('title').notNullable()
      table.timestamp('starts_at').notNullable()
      table.timestamp('ends_at').notNullable()
      // Điều kiện mở đề: phải đọc xong tài liệu này
      table
        .integer('required_document_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('documents')
        .onDelete('SET NULL')
      table.string('access_code').nullable()
      table.integer('created_by').unsigned().references('id').inTable('users').onDelete('SET NULL')
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })

    this.schema.createTable('attempts', (table) => {
      table.increments('id')
      table
        .integer('exam_session_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('exam_sessions')
        .onDelete('CASCADE')
      table
        .integer('user_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
      table.integer('attempt_no').notNullable().defaultTo(1)
      // in_progress | submitted (chờ chấm tự luận) | graded
      table.string('status', 20).notNullable().defaultTo('in_progress')
      table.timestamp('started_at').notNullable()
      table.timestamp('deadline_at').notNullable()
      table.timestamp('submitted_at').nullable()
      // Đề riêng của lượt làm: [{ questionId, points, optionOrder: ['B','A','D','C'] }]
      table.jsonb('paper').notNullable().defaultTo('[]')
      // { [questionId]: string[] }
      table.jsonb('answers').notNullable().defaultTo('{}')
      // { [questionId]: { score, correct, comment, gradedBy } }
      table.jsonb('grading').notNullable().defaultTo('{}')
      table.decimal('score', 8, 2).nullable()
      table.decimal('max_score', 8, 2).nullable()
      table.integer('tab_switches').notNullable().defaultTo(0)
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
      table.unique(['exam_session_id', 'user_id', 'attempt_no'])
    })

    this.schema.createTable('proctor_events', (table) => {
      table.increments('id')
      table
        .integer('attempt_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('attempts')
        .onDelete('CASCADE')
      // tab_hidden | fullscreen_exit | reconnect | copy | paste
      table.string('type', 30).notNullable()
      table.jsonb('payload').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable('proctor_events')
    this.schema.dropTable('attempts')
    this.schema.dropTable('exam_sessions')
    this.schema.dropTable('exam_questions')
    this.schema.dropTable('exams')
  }
}
