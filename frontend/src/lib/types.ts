export type Role = 'admin' | 'teacher' | 'student'
export type QuestionType = 'single' | 'multiple' | 'true_false' | 'short' | 'essay'
export type Difficulty = 'easy' | 'medium' | 'hard'

export interface User {
  id: number
  fullName: string | null
  email: string
  role: Role
  isActive: boolean
  initials?: string
}

export interface Paginated<T> {
  meta: { total: number; perPage: number; currentPage: number; lastPage: number }
  data: T[]
}

export interface Group {
  id: number
  name: string
  description: string | null
  studentCount?: number
  canManage?: boolean
  members?: { id: number; fullName: string; email: string; memberRole: 'teacher' | 'student' }[]
}

export interface DocumentItem {
  id: number
  title: string
  description: string | null
  tags: string[]
  kind: 'file' | 'video' | 'link'
  owner: { id: number; fullName: string | null }
  isOwner: boolean
  status: 'uploading' | 'processing' | 'ready' | 'failed'
  mimeType: string | null
  completed: boolean
  updatedAt: string
}

export interface QuestionOption {
  id: string
  text: string
}

export interface Question {
  id: number
  type: QuestionType
  content: string
  options: QuestionOption[]
  correctAnswers: string[]
  explanation: string | null
  difficulty: Difficulty
  tags: string[]
  defaultPoints: number
  status: 'draft' | 'ready' | 'archived'
  version: number
  sourceDocumentId: number | null
  sourceRef: string | null
  ownerId: number
  owner?: { id: number; fullName: string | null; email: string }
}

export interface BlueprintRule {
  tags?: string[]
  difficulty?: Difficulty
  type?: QuestionType
  count: number
  points: number
}

export interface Exam {
  id: number
  title: string
  description: string | null
  mode: 'practice' | 'exam'
  durationMinutes: number
  maxAttempts: number
  shuffleQuestions: boolean
  shuffleOptions: boolean
  showResult: 'immediately' | 'after_close' | 'never'
  showAnswers: boolean
  passScore: number | null
  blueprint: BlueprintRule[] | null
  status: 'draft' | 'published'
  questionCount?: number
  questions?: (Question & { points: number })[]
}

export const QUESTION_TYPE_LABEL: Record<QuestionType, string> = {
  single: 'Một đáp án',
  multiple: 'Nhiều đáp án',
  true_false: 'Đúng / Sai',
  short: 'Trả lời ngắn',
  essay: 'Tự luận',
}

export const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' }
export const ROLE_LABEL: Record<Role, string> = { admin: 'Admin', teacher: 'Người ra đề', student: 'Học viên' }
