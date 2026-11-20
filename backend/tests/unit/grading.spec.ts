import { test } from '@japa/runner'
import grading from '#services/grading_service'
import Question from '#models/question'

const make = (attrs: Partial<Question>) => Object.assign(new Question(), attrs)

test.group('Chấm điểm tự động', () => {
  test('một đáp án', ({ assert }) => {
    const q = make({ type: 'single', correctAnswers: ['B'] })
    assert.deepEqual(grading.gradeQuestion(q, ['B'], 2), { score: 2, correct: true })
    assert.deepEqual(grading.gradeQuestion(q, ['A'], 2), { score: 0, correct: false })
    assert.deepEqual(grading.gradeQuestion(q, [], 2), { score: 0, correct: false })
  })

  test('nhiều đáp án: phải đúng hết', ({ assert }) => {
    const q = make({ type: 'multiple', correctAnswers: ['A', 'C'] })
    assert.isTrue(grading.gradeQuestion(q, ['C', 'A'], 1)!.correct)
    assert.isFalse(grading.gradeQuestion(q, ['A'], 1)!.correct)
    assert.isFalse(grading.gradeQuestion(q, ['A', 'B', 'C'], 1)!.correct)
  })

  test('trả lời ngắn không phân biệt hoa thường, khoảng trắng', ({ assert }) => {
    const q = make({ type: 'short', correctAnswers: ['Hà Nội'] })
    assert.isTrue(grading.gradeQuestion(q, ['  hà   nội '], 1)!.correct)
  })

  test('tự luận chờ chấm tay', ({ assert }) => {
    assert.isNull(grading.gradeQuestion(make({ type: 'essay', correctAnswers: [] }), ['...'], 3))
  })
})
