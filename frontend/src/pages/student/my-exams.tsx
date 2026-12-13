import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { BookOpen, Clock, Lock, PlayCircle } from 'lucide-react'
import { api } from '@/lib/api'
import { formatDateTime } from '@/lib/utils'
import { EmptyState, PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface MySession {
  id: number
  title: string
  examTitle: string
  mode: 'practice' | 'exam'
  groupName: string
  startsAt: string
  endsAt: string
  durationMinutes: number
  maxAttempts: number
  hasAccessCode: boolean
  requiredDocumentId: number | null
  requiredDocumentDone: boolean
  state: 'open' | 'upcoming' | 'closed'
  attempts: { id: number; status: string; attemptNo: number; submittedAt: string | null }[]
}

export default function MyExamsPage() {
  const navigate = useNavigate()
  const [codeFor, setCodeFor] = useState<MySession | null>(null)
  const [code, setCode] = useState('')
  const { data, isLoading } = useQuery({ queryKey: ['sessions'], queryFn: () => api.get<{ data: MySession[] }>('/sessions') })

  const start = useMutation({
    mutationFn: ({ id, accessCode }: { id: number; accessCode?: string }) => api.post<{ data: { attemptId: number } }>(`/sessions/${id}/attempts`, { accessCode }),
    onSuccess: (res) => navigate(`/attempts/${res.data.attemptId}`),
    onError: (e) => toast.error(e.message),
  })

  const begin = (s: MySession) => {
    const running = s.attempts.find((a) => a.status === 'in_progress')
    if (running) return navigate(`/attempts/${running.id}`)
    if (s.hasAccessCode) return setCodeFor(s)
    start.mutate({ id: s.id })
  }

  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Bài thi của tôi' }]} title="Bài thi của tôi" description="Luyện tập và kiểm tra được giao cho nhóm của bạn" />
      {!isLoading && data?.data.length === 0 && <EmptyState>Chưa có bài thi nào được giao.</EmptyState>}
      <div className="grid gap-4 md:grid-cols-2">
        {data?.data.map((s) => {
          const used = s.attempts.length
          const running = s.attempts.some((a) => a.status === 'in_progress')
          const canStart = s.state === 'open' && s.requiredDocumentDone && (running || used < s.maxAttempts)
          return (
            <Card key={s.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle>{s.title}</CardTitle>
                  <StatusBadge status={s.state} />
                </div>
                <CardDescription>{s.examTitle} · {s.groupName}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline">{s.mode === 'practice' ? 'Luyện tập' : 'Kiểm tra'}</Badge>
                  <span className="flex items-center gap-1"><Clock className="size-3" /> {s.durationMinutes} phút</span>
                  <span>Đã làm {used}/{s.maxAttempts} lần</span>
                  <span>Đóng: {formatDateTime(s.endsAt)}</span>
                </div>
                {!s.requiredDocumentDone && s.requiredDocumentId && (
                  <div className="flex items-center gap-2 rounded-md bg-warning/10 p-2 text-sm text-amber-800">
                    <Lock className="size-4" /> Cần đọc xong tài liệu trước khi thi.
                    <Link className="ml-auto inline-flex items-center gap-1 font-medium underline" to={`/documents/${s.requiredDocumentId}`}><BookOpen className="size-3" /> Đọc ngay</Link>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button disabled={!canStart || start.isPending} onClick={() => begin(s)}>
                    <PlayCircle /> {running ? 'Tiếp tục làm bài' : 'Bắt đầu'}
                  </Button>
                  {s.attempts.filter((a) => a.status !== 'in_progress').map((a) => (
                    <Button key={a.id} variant="outline" asChild><Link to={`/results/${a.id}`}>Kết quả lần {a.attemptNo}</Link></Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
      <Dialog open={!!codeFor} onOpenChange={(v) => !v && setCodeFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nhập mã truy cập</DialogTitle></DialogHeader>
          <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Mã do Người ra đề cung cấp" />
          <DialogFooter><Button onClick={() => codeFor && start.mutate({ id: codeFor.id, accessCode: code })}>Vào thi</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
