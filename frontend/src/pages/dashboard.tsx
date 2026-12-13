import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, ClipboardList, FileQuestion, GraduationCap } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { api } from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { formatDateTime } from '@/lib/utils'
import type { DocumentItem, Paginated, Question } from '@/lib/types'

interface SessionRow {
  id: number
  title: string
  examTitle: string
  groupName: string
  state: string
  startsAt: string
  endsAt: string
}

function Stat({ icon: Icon, label, value, to }: { icon: typeof BookOpen; label: string; value: number | string; to: string }) {
  return (
    <Link to={to}>
      <Card className="transition-shadow hover:shadow-md">
        <CardContent className="flex items-center gap-4">
          <div className="flex size-10 items-center justify-center rounded-lg bg-accent text-primary"><Icon className="size-5" /></div>
          <div>
            <div className="text-2xl font-semibold">{value}</div>
            <div className="text-sm text-muted-foreground">{label}</div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const isStaff = user?.role !== 'student'
  const sessions = useQuery({ queryKey: ['sessions'], queryFn: () => api.get<{ data: SessionRow[] }>('/sessions') })
  const documents = useQuery({ queryKey: ['documents', 'all', ''], queryFn: () => api.get<{ data: DocumentItem[] }>('/documents') })
  const questions = useQuery({
    queryKey: ['questions-count'],
    enabled: isStaff,
    queryFn: () => api.get<Paginated<Question>>('/questions?perPage=1'),
  })

  const open = sessions.data?.data.filter((s) => s.state === 'open') ?? []

  return (
    <div>
      <PageHeader breadcrumbs={[]} title={`Xin chào, ${user?.fullName ?? user?.email}`} description="Tổng quan hoạt động học và thi" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={BookOpen} label="Tài liệu" value={documents.data?.data.length ?? '…'} to="/documents" />
        {isStaff ? (
          <>
            <Stat icon={FileQuestion} label="Câu hỏi" value={questions.data?.meta.total ?? '…'} to="/questions" />
            <Stat icon={ClipboardList} label="Kỳ thi" value={sessions.data?.data.length ?? '…'} to="/sessions" />
          </>
        ) : (
          <Stat icon={GraduationCap} label="Bài thi đang mở" value={open.length} to="/my-exams" />
        )}
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Kỳ thi đang mở</CardTitle>
          <CardDescription>Các kỳ thi trong thời gian làm bài</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {open.length === 0 && <p className="text-sm text-muted-foreground">Không có kỳ thi nào đang mở.</p>}
          {open.map((s) => (
            <Link
              key={s.id}
              to={isStaff ? `/sessions/${s.id}` : '/my-exams'}
              className="flex items-center justify-between rounded-md border p-3 hover:bg-accent"
            >
              <div>
                <div className="font-medium">{s.title}</div>
                <div className="text-xs text-muted-foreground">
                  {s.examTitle} · {s.groupName} · đóng lúc {formatDateTime(s.endsAt)}
                </div>
              </div>
              <StatusBadge status={s.state} />
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
