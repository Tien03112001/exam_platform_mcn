import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '@/hooks/use-auth'
import AppLayout from '@/components/app-layout'
import type { Role } from '@/lib/types'
import LoginPage from '@/pages/login'
import DashboardPage from '@/pages/dashboard'
import UsersPage from '@/pages/admin/users'
import GroupsPage from '@/pages/groups/groups'
import GroupDetailPage from '@/pages/groups/group-detail'
import DocumentsPage from '@/pages/documents/documents'
import DocumentDetailPage from '@/pages/documents/document-detail'
import QuestionsPage from '@/pages/questions/questions'
import ExamsPage from '@/pages/exams/exams'
import ExamEditorPage from '@/pages/exams/exam-editor'
import SessionsPage from '@/pages/sessions/sessions'
import SessionDetailPage from '@/pages/sessions/session-detail'
import GradeAttemptPage from '@/pages/sessions/grade-attempt'
import MyExamsPage from '@/pages/student/my-exams'
import TakeExamPage from '@/pages/student/take-exam'
import ResultPage from '@/pages/student/result'

function Guard({ roles, children }: { roles?: Role[]; children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="p-10 text-center text-muted-foreground">Đang tải...</div>
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return <>{children}</>
}

const STAFF: Role[] = ['admin', 'teacher']

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      {/* Trang làm bài: toàn màn hình, không có sidebar */}
      <Route path="/attempts/:id" element={<Guard roles={['student']}><TakeExamPage /></Guard>} />
      <Route element={<Guard><AppLayout /></Guard>}>
        <Route index element={<DashboardPage />} />
        <Route path="users" element={<Guard roles={['admin']}><UsersPage /></Guard>} />
        <Route path="groups" element={<GroupsPage />} />
        <Route path="groups/:id" element={<GroupDetailPage />} />
        <Route path="documents" element={<DocumentsPage />} />
        <Route path="documents/:id" element={<DocumentDetailPage />} />
        <Route path="questions" element={<Guard roles={STAFF}><QuestionsPage /></Guard>} />
        <Route path="exams" element={<Guard roles={STAFF}><ExamsPage /></Guard>} />
        <Route path="exams/:id" element={<Guard roles={STAFF}><ExamEditorPage /></Guard>} />
        <Route path="sessions" element={<Guard roles={STAFF}><SessionsPage /></Guard>} />
        <Route path="sessions/:id" element={<Guard roles={STAFF}><SessionDetailPage /></Guard>} />
        <Route path="grading/:id" element={<Guard roles={STAFF}><GradeAttemptPage /></Guard>} />
        <Route path="my-exams" element={<Guard roles={['student']}><MyExamsPage /></Guard>} />
        <Route path="results/:id" element={<Guard roles={['student']}><ResultPage /></Guard>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
