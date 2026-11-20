/**
 * Danh sách job nền. Mỗi job là một hàm async nhận payload JSON.
 * API đẩy job vào RabbitMQ, worker (`node ace queue:work`) lấy ra xử lý.
 */
export interface JobPayloads {
  'document.process': { versionId: number }
  'question.import': { importId: number }
  'question.index': { questionId: number }
  'attempt.grade': { attemptId: number }
}

export type JobName = keyof JobPayloads

export const jobs: { [K in JobName]: (payload: JobPayloads[K]) => Promise<void> } = {
  'document.process': async ({ versionId }) => {
    const { default: processor } = await import('#services/document_processor')
    await processor.process(versionId)
  },
  'question.import': async ({ importId }) => {
    const { default: importQuestions } = await import('#jobs/import_questions')
    await importQuestions(importId)
  },
  'question.index': async ({ questionId }) => {
    const { default: Question } = await import('#models/question')
    const { default: search } = await import('#services/search_service')
    const question = await Question.find(questionId)
    if (question) await search.indexQuestion(question)
  },
  'attempt.grade': async ({ attemptId }) => {
    const { default: grading } = await import('#services/grading_service')
    await grading.autoGrade(attemptId)
  },
}
