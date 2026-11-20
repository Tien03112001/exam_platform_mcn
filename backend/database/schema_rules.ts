import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

/**
 * Quy tắc sinh file database/schema.ts
 *
 * Cột jsonb và decimal được bỏ qua ở file sinh tự động (skipColumns)
 * và khai báo thủ công trong model, để gắn hàm prepare/consume đúng kiểu.
 */
const domain = (name: string) => ({ tsType: `import('#types/domain').${name}` })

export default {
  tables: {
    users: { columns: { role: domain('Role') } },
    documents: { skipColumns: ['tags'] },
    questions: {
      columns: { type: domain('QuestionType'), difficulty: domain('Difficulty') },
      skipColumns: ['options', 'correct_answers', 'tags', 'default_points'],
    },
    question_imports: { skipColumns: ['errors'] },
    exams: { skipColumns: ['blueprint', 'pass_score'] },
    exam_questions: { skipColumns: ['points'] },
    attempts: { skipColumns: ['paper', 'answers', 'grading', 'score', 'max_score'] },
    proctor_events: { skipColumns: ['payload'] },
  },
} satisfies SchemaRules
