import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'
import { api } from '@/lib/api'
import type { Exam } from '@/lib/types'
import { EmptyState, Field, PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { NativeSelect } from '@/components/ui/native-select'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export default function ExamsPage() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ title: '', mode: 'exam', kind: 'fixed' })
  const { data, isLoading } = useQuery({ queryKey: ['exams'], queryFn: () => api.get<{ data: Exam[] }>('/exams') })
  const create = useMutation({
    mutationFn: () =>
      api.post<{ data: Exam }>('/exams', {
        title: form.title,
        mode: form.mode,
        blueprint: form.kind === 'blueprint' ? [{ count: 5, points: 1 }] : null,
        showAnswers: form.mode === 'practice',
        maxAttempts: form.mode === 'practice' ? 10 : 1,
      }),
    onSuccess: (res) => navigate(`/exams/${res.data.id}`),
    onError: (e) => toast.error(e.message),
  })

  return (
    <div>
      <PageHeader title="Đề thi" description="Đề cố định hoặc đề theo ma trận (bốc ngẫu nhiên từ ngân hàng)" actions={<Button onClick={() => setOpen(true)}><Plus /> Tạo đề</Button>} />
      {!isLoading && data?.data.length === 0 && <EmptyState>Chưa có đề thi.</EmptyState>}
      <div className="grid gap-3">
        {data?.data.map((e) => (
          <Link key={e.id} to={`/exams/${e.id}`}>
            <Card className="py-4 transition-shadow hover:shadow-md">
              <CardContent className="flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium">{e.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {e.durationMinutes} phút · {e.blueprint ? `Ma trận ${e.blueprint.reduce((s, r) => s + r.count, 0)} câu` : `${e.questionCount} câu cố định`} · tối đa {e.maxAttempts} lần
                  </div>
                </div>
                <div className="flex gap-2">
                  <Badge variant="outline">{e.mode === 'practice' ? 'Luyện tập' : 'Kiểm tra'}</Badge>
                  <StatusBadge status={e.status} />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Tạo đề mới</DialogTitle></DialogHeader>
          <Field label="Tên đề"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Chế độ" hint="Luyện tập: làm nhiều lần, xem lời giải ngay. Kiểm tra: kiểm soát chặt.">
            <NativeSelect value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
              <option value="exam">Kiểm tra / Thi</option>
              <option value="practice">Luyện tập</option>
            </NativeSelect>
          </Field>
          <Field label="Cách lấy câu hỏi">
            <NativeSelect value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
              <option value="fixed">Đề cố định — tự chọn từng câu</option>
              <option value="blueprint">Theo ma trận — bốc ngẫu nhiên theo tag/mức độ</option>
            </NativeSelect>
          </Field>
          <DialogFooter><Button disabled={!form.title || create.isPending} onClick={() => create.mutate()}>Tạo và cấu hình</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
