/**
 * Kiểu dữ liệu nghiệp vụ dùng chung giữa model, service và controller.
 */
export type Role = 'admin' | 'teacher' | 'student'
export type QuestionType = 'single' | 'multiple' | 'true_false' | 'short' | 'essay'
export type Difficulty = 'easy' | 'medium' | 'hard'

export interface QuestionOption {
  id: string
  text: string
}

/** Một quy tắc trong ma trận đề */
export interface BlueprintRule {
  tags?: string[]
  difficulty?: Difficulty
  type?: QuestionType
  count: number
  points: number
}

/** Một câu trong đề riêng của từng lượt làm bài */
export interface PaperItem {
  questionId: number
  points: number
  optionOrder: string[]
}

export type AttemptAnswers = Record<string, string[]>

export interface QuestionGrade {
  score: number
  correct: boolean | null
  comment?: string | null
  gradedBy?: number | null
}

export type AttemptGrading = Record<string, QuestionGrade>
