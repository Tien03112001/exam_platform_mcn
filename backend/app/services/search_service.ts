import { Client } from '@opensearch-project/opensearch'
import logger from '@adonisjs/core/services/logger'
import env from '#start/env'
import type Question from '#models/question'
import type Document from '#models/document'

const QUESTION_INDEX = 'questions'
const DOCUMENT_INDEX = 'documents'

/**
 * Tìm kiếm toàn văn câu hỏi và tài liệu bằng OpenSearch.
 * Khi không cấu hình OPENSEARCH_URL, controller sẽ dùng ILIKE của PostgreSQL.
 */
class SearchService {
  private client = env.get('OPENSEARCH_URL')
    ? new Client({ node: env.get('OPENSEARCH_URL') })
    : null

  get enabled() {
    return this.client !== null
  }

  async ensureIndices() {
    if (!this.client) return
    for (const index of [QUESTION_INDEX, DOCUMENT_INDEX]) {
      const exists = await this.client.indices.exists({ index })
      if (!exists.body) {
        await this.client.indices.create({
          index,
          body: {
            settings: {
              analysis: {
                analyzer: {
                  vi: {
                    type: 'custom',
                    tokenizer: 'standard',
                    filter: ['lowercase', 'asciifolding'],
                  },
                },
              },
            },
            mappings: {
              properties: {
                ownerId: { type: 'integer' },
                title: { type: 'text', analyzer: 'vi' },
                content: { type: 'text', analyzer: 'vi' },
                tags: { type: 'keyword' },
                status: { type: 'keyword' },
                difficulty: { type: 'keyword' },
                type: { type: 'keyword' },
              },
            },
          },
        })
      }
    }
  }

  async indexQuestion(question: Question) {
    if (!this.client) return
    await this.client.index({
      index: QUESTION_INDEX,
      id: String(question.id),
      refresh: true,
      body: {
        ownerId: question.ownerId,
        content: [question.content, ...question.options.map((o) => o.text), question.explanation]
          .filter(Boolean)
          .join('\n'),
        tags: question.tags,
        status: question.status,
        difficulty: question.difficulty,
        type: question.type,
      },
    })
  }

  async indexDocument(document: Document, text: string | null) {
    if (!this.client) return
    await this.client.index({
      index: DOCUMENT_INDEX,
      id: String(document.id),
      refresh: true,
      body: {
        ownerId: document.ownerId,
        title: document.title,
        content: [document.description, text].filter(Boolean).join('\n'),
        tags: document.tags,
      },
    })
  }

  async remove(kind: 'question' | 'document', id: number) {
    if (!this.client) return
    await this.client
      .delete({ index: kind === 'question' ? QUESTION_INDEX : DOCUMENT_INDEX, id: String(id) })
      .catch((error) => logger.warn({ err: error }, 'Không xóa được bản ghi trên OpenSearch'))
  }

  /** Trả về danh sách id phù hợp, sắp theo độ liên quan */
  async search(kind: 'question' | 'document', query: string, filter: Record<string, unknown> = {}) {
    if (!this.client) return null
    const must = Object.entries(filter)
      .filter(([, v]) => v !== undefined && v !== null)
      .map(([field, value]) =>
        Array.isArray(value) ? { terms: { [field]: value } } : { term: { [field]: value } }
      )
    const res = await this.client.search({
      index: kind === 'question' ? QUESTION_INDEX : DOCUMENT_INDEX,
      body: {
        size: 200,
        query: {
          bool: {
            must: [
              {
                bool: {
                  should: [
                    // Khớp nguyên cụm: điểm cao nhất
                    { multi_match: { query, fields: ['title^2', 'content'], type: 'phrase', slop: 2, boost: 5 } },
                    // Khớp từng từ: phải có ít nhất 75% số từ; chỉ cho sai chính tả với từ từ 4 ký tự
                    {
                      multi_match: {
                        query,
                        fields: ['title^2', 'content'],
                        operator: 'or',
                        minimum_should_match: '75%',
                        fuzziness: 'AUTO:4,7',
                        prefix_length: 1,
                      },
                    },
                  ],
                  minimum_should_match: 1,
                },
              },
            ],
            filter: must as any,
          },
        },
      },
    })
    return (res.body.hits.hits as Array<{ _id: string }>).map((hit) => Number(hit._id))
  }
}

export default new SearchService()
