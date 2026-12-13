import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'
import { api } from '@/lib/api'
import type { DocumentItem, Exam, Group } from '@/lib/types'
import { SELECT_ANY, formatDateTime, fromSelectValue, toLocalInput, toSelectValue } from '@/lib/utils'
import { EmptyState, Field, PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface SessionRow {
  id: number
  title: string
  examTitle: string
  groupName: string
  state: string
  startsAt: string
  endsAt: string
}

export default function SessionsPage() {
  const [open, setOpen] = useState(false)
  const { data, isLoading } = useQuery({ queryKey: ['sessions'], queryFn: () => api.get<{ data: SessionRow[] }>('/sessions') })
  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Kỳ thi' }]} title="Kỳ thi" description="Giao đề cho nhóm, theo dõi trực tiếp, chấm bài và xem báo cáo" actions={<Button onClick={() => setOpen(true)}><Plus /> Tổ chức kỳ thi</Button>} />
      {!isLoading && data?.data.length === 0 && <EmptyState>Chưa có kỳ thi.</EmptyState>}
      <div className="grid gap-3">
        {data?.data.map((s) => (
          <Link key={s.id} to={`/sessions/${s.id}`}>
            <Card className="py-4 transition-shadow hover:shadow-md">
              <CardContent className="flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium">{s.title}</div>
                  <div className="text-xs text-muted-foreground">{s.examTitle} · {s.groupName} · {formatDateTime(s.startsAt)} → {formatDateTime(s.endsAt)}</div>
                </div>
                <StatusBadge status={s.state} />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
      {open && <CreateSessionDialog onClose={() => setOpen(false)} />}
    </div>
  )
}

function CreateSessionDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient()
  const exams = useQuery({ queryKey: ['exams'], queryFn: () => api.get<{ data: Exam[] }>('/exams') })
  const groups = useQuery({ queryKey: ['groups'], queryFn: () => api.get<{ data: Group[] }>('/groups') })
  const docs = useQuery({ queryKey: ['documents', 'mine', ''], queryFn: () => api.get<{ data: DocumentItem[] }>('/documents?scope=mine') })
  const now = new Date()
  const [form, setForm] = useState({
    title: '',
    examId: '',
    groupId: '',
    startsAt: toLocalInput(now),
    endsAt: toLocalInput(new Date(now.getTime() + 7 * 86400_000)),
    requiredDocumentId: '',
    accessCode: '',
  })
  const create = useMutation({
    mutationFn: () =>
      api.post('/sessions', {
        title: form.title,
        examId: Number(form.examId),
        groupId: Number(form.groupId),
        startsAt: new Date(form.startsAt).toISOString(),
        endsAt: new Date(form.endsAt).toISOString(),
        requiredDocumentId: form.requiredDocumentId ? Number(form.requiredDocumentId) : null,
        accessCode: form.accessCode || null,
      }),
    onSuccess: () => {
      toast.success('Đã tạo kỳ thi')
      qc.invalidateQueries({ queryKey: ['sessions'] })
      onClose()
    },
    onError: (e) => toast.error(e.message),
  })
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tổ chức kỳ thi</DialogTitle>
          <DialogDescription>Chỉ chọn được đề đã phát hành và nhóm bạn phụ trách.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <Field label="Tên kỳ thi"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Đề thi">
            <Select value={form.examId} onValueChange={(v) => setForm({ ...form, examId: v })}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Chọn đề" /></SelectTrigger>
              <SelectContent>
                {exams.data?.data.filter((e) => e.status === 'published').map((e) => <SelectItem key={e.id} value={String(e.id)}>{e.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Giao cho nhóm">
            <Select value={form.groupId} onValueChange={(v) => setForm({ ...form, groupId: v })}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Chọn nhóm" /></SelectTrigger>
              <SelectContent>
                {groups.data?.data.filter((g) => g.canManage).map((g) => <SelectItem key={g.id} value={String(g.id)}>{g.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Mở lúc"><Input type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} /></Field>
            <Field label="Đóng lúc"><Input type="datetime-local" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} /></Field>
          </div>
          <Field label="Điều kiện mở đề (tùy chọn)" hint="Học viên phải đánh dấu đọc xong tài liệu này mới được vào thi">
            <Select value={toSelectValue(form.requiredDocumentId)} onValueChange={(v) => setForm({ ...form, requiredDocumentId: fromSelectValue(v) })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_ANY}>— Không yêu cầu —</SelectItem>
                {docs.data?.data.map((d) => <SelectItem key={d.id} value={String(d.id)}>{d.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Mã truy cập (tùy chọn)"><Input value={form.accessCode} onChange={(e) => setForm({ ...form, accessCode: e.target.value })} /></Field>
        </div>
        <DialogFooter><Button disabled={!form.title || !form.examId || !form.groupId || create.isPending} onClick={() => create.mutate()}>Tạo kỳ thi</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
