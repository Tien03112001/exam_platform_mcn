import { test } from '@japa/runner'
import wordImport from '#services/word_import_service'

test.group('Tách câu hỏi từ Word', () => {
  test('nhận diện đủ các loại câu hỏi', ({ assert }) => {
    const { questions, errors } = wordImport.parse(`
Câu 1: Thủ đô của Việt Nam?
A. TP.HCM
*B. Hà Nội
C. Huế
Mức độ: dễ
Tag: dia-ly

Câu 2: Số nguyên tố?
A. 2
B. 4
C. 5
Đáp án: A, C

Câu 3: Trái đất quay quanh Mặt trời.
A. Đúng
B. Sai
Đáp án: A

Câu 4: 2 + 2 = ?
Đáp án: 4 | bốn

Câu 5: Trình bày quan điểm của bạn.
`)
    assert.lengthOf(errors, 0)
    assert.deepEqual(
      questions.map((q) => q.type),
      ['single', 'multiple', 'true_false', 'short', 'essay']
    )
    assert.deepEqual(questions[0].correctAnswers, ['B'])
    assert.equal(questions[0].difficulty, 'easy')
    assert.deepEqual(questions[0].tags, ['dia-ly'])
    assert.deepEqual(questions[1].correctAnswers, ['A', 'C'])
    assert.deepEqual(questions[3].correctAnswers, ['4', 'bốn'])
  })

  test('báo lỗi câu trắc nghiệm thiếu đáp án', ({ assert }) => {
    const { questions, errors } = wordImport.parse('Câu 1: Hỏi gì đó\nA. x\nB. y')
    assert.lengthOf(questions, 0)
    assert.lengthOf(errors, 1)
  })
})
