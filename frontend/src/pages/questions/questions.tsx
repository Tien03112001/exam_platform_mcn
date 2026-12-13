import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { CheckCheck, FileUp, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuth } from '@/hooks/use-auth'
import { DIFFICULTY_LABEL, QUESTION_TYPE_LABEL, type Paginated, type Question } from '@/lib/types'
import { EmptyState, PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SELECT_ANY, fromSelectValue, toSelectValue } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { QuestionFormDialog } from './question-form'

export default function QuestionsPage() {
  const qc = useQueryClient()
  const { user } = useAuth()
  // Ngân hàng dùng chung: ai cũng xem được, chỉ người tạo và admin được sửa/xóa/đổi trạng thái
  const canEdit = (q: Question) => user?.role === 'admin' || q.ownerId === user?.id
  const [filters, setFilters] = useState({ q: '', owner: '', status: '', type: '', difficulty: '', tag: '' })
  const [applied, setApplied] = useState(filters)
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<number[]>([])
  const [editing, setEditing] = useState<Question | null | 'new'>(null)
  const [importing, setImporting] = useState(false)

  const qs = new URLSearchParams({ ...applied, page: String(page) }).toString()
  const { data, isLoading } = useQuery({ queryKey: ['questions', qs], queryFn: () => api.get<Paginated<Question>>(`/questions?${qs}`) })

  const bulk = useMutation({
    mutationFn: (status: string) => api.post('/questions/status', { ids: selected, status }),
    onSuccess: () => {
      toast.success('Đã cập nhật trạng thái')
      setSelected([])
      qc.invalidateQueries({ queryKey: ['questions'] })
    },
  })
  const archive = useMutation({
    mutationFn: (id: number) => api.delete(`/questions/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['questions'] }),
  })

  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Ngân hàng câu hỏi' }]}
        title="Ngân hàng câu hỏi"
        description="Ngân hàng dùng chung cho mọi Người ra đề: tạo câu hỏi, import từ Word, gắn tag và liên kết tài liệu nguồn"
        actions={
          <>
            <Button variant="outline" onClick={() => setImporting(true)}><FileUp /> Import từ Word</Button>
            <Button onClick={() => setEditing('new')}><Plus /> Thêm câu hỏi</Button>
          </>
        }
      />
      <Card>
        <CardContent>
          <form
            className="mb-4 grid gap-2 md:grid-cols-4 xl:grid-cols-7"
            onSubmit={(e) => { e.preventDefault(); setApplied(filters); setPage(1) }}
          >
            <Input className="md:col-span-2" placeholder="Tìm nội dung" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
            <Select value={toSelectValue(filters.owner)} onValueChange={(v) => setFilters({ ...filters, owner: fromSelectValue(v) })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_ANY}>Tất cả người tạo</SelectItem>
                <SelectItem value="mine">Câu của tôi</SelectItem>
              </SelectContent>
            </Select>
            <Select value={toSelectValue(filters.type)} onValueChange={(v) => setFilters({ ...filters, type: fromSelectValue(v) })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_ANY}>Mọi loại</SelectItem>
                {Object.entries(QUESTION_TYPE_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={toSelectValue(filters.difficulty)} onValueChange={(v) => setFilters({ ...filters, difficulty: fromSelectValue(v) })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_ANY}>Mọi mức độ</SelectItem>
                {Object.entries(DIFFICULTY_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={toSelectValue(filters.status)} onValueChange={(v) => setFilters({ ...filters, status: fromSelectValue(v) })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_ANY}>Nháp + Sẵn sàng</SelectItem>
                <SelectItem value="draft">Nháp</SelectItem>
                <SelectItem value="ready">Sẵn sàng</SelectItem>
                <SelectItem value="archived">Lưu trữ</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Input placeholder="tag" value={filters.tag} onChange={(e) => setFilters({ ...filters, tag: e.target.value })} />
              <Button size="icon" variant="outline" type="submit"><Search /></Button>
            </div>
          </form>

          {selected.length > 0 && (
            <div className="mb-3 flex items-center gap-2 rounded-md bg-accent p-2 text-sm">
              Đã chọn {selected.length} câu
              <Button size="sm" onClick={() => bulk.mutate('ready')}><CheckCheck /> Duyệt (Sẵn sàng)</Button>
              <Button size="sm" variant="outline" onClick={() => bulk.mutate('archived')}>Lưu trữ</Button>
            </div>
          )}

          {!isLoading && data?.data.length === 0 && <EmptyState>Chưa có câu hỏi phù hợp.</EmptyState>}
          <div className="divide-y">
            {data?.data.map((q) => (
              <div key={q.id} className="flex items-start gap-3 py-3">
                <Checkbox className="mt-1" disabled={!canEdit(q)} checked={selected.includes(q.id)} onCheckedChange={(v) => setSelected(v ? [...selected, q.id] : selected.filter((x) => x !== q.id))} />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-muted-foreground">#{q.id} · v{q.version} · {q.ownerId === user?.id ? 'Của tôi' : (q.owner?.fullName ?? q.owner?.email ?? 'Người khác')}</span>
                    <Badge variant="secondary">{QUESTION_TYPE_LABEL[q.type]}</Badge>
                    <Badge variant="outline">{DIFFICULTY_LABEL[q.difficulty]}</Badge>
                    <StatusBadge status={q.status} />
                    {q.tags.map((t) => <Badge key={t} variant="outline">#{t}</Badge>)}
                    {q.sourceDocumentId && <Badge variant="success">Có tài liệu nguồn</Badge>}
                  </div>
                  <p className="text-sm whitespace-pre-line">{q.content}</p>
                  {q.options.length > 0 && (
                    <div className="mt-1 grid gap-0.5 text-sm text-muted-foreground md:grid-cols-2">
                      {q.options.map((o) => (
                        <span key={o.id} className={q.correctAnswers.includes(o.id) ? 'font-medium text-success' : ''}>{o.id}. {o.text}</span>
                      ))}
                    </div>
                  )}
                  {q.type === 'short' && <p className="mt-1 text-sm text-success">Đáp án: {q.correctAnswers.join(' | ')}</p>}
                </div>
                {canEdit(q) && (
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" aria-label="Sửa" onClick={() => setEditing(q)}><Pencil /></Button>
                    <Button size="icon" variant="ghost" aria-label="Lưu trữ" onClick={() => archive.mutate(q.id)}><Trash2 /></Button>
                  </div>
                )}
              </div>
            ))}
          </div>
          {data && data.meta.lastPage > 1 && (
            <div className="mt-4 flex items-center justify-end gap-2 text-sm">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button>
              <span>Trang {page}/{data.meta.lastPage} · {data.meta.total} câu</span>
              <Button size="sm" variant="outline" disabled={page >= data.meta.lastPage} onClick={() => setPage(page + 1)}>Sau</Button>
            </div>
          )}
        </CardContent>
      </Card>
      {editing && <QuestionFormDialog question={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {importing && <ImportDialog onClose={() => setImporting(false)} />}
    </div>
  )
}

interface ImportJob {
  id: number
  status: 'pending' | 'processing' | 'done' | 'failed'
  createdCount: number
  errors: string[]
}

function ImportDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient()
  const [file, setFile] = useState<File | null>(null)
  const [job, setJob] = useState<ImportJob | null>(null)

  const upload = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      fd.append('file', file!)
      return api.post<{ data: ImportJob }>('/questions/import', fd)
    },
    onSuccess: (res) => setJob(res.data),
    onError: (e) => toast.error(e.message),
  })

  // Hỏi trạng thái job đến khi xong
  useEffect(() => {
    if (!job || job.status === 'done' || job.status === 'failed') return
    const timer = setTimeout(async () => {
      const res = await api.get<{ data: ImportJob }>(`/questions/imports/${job.id}`)
      setJob(res.data)
      if (res.data.status === 'done') qc.invalidateQueries({ queryKey: ['questions'] })
    }, 1000)
    return () => clearTimeout(timer)
  }, [job, qc])

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Import câu hỏi từ Word</DialogTitle>
          <DialogDescription>Câu hỏi được tạo ở trạng thái Nháp để bạn kiểm tra, sau đó chọn và bấm “Duyệt”.</DialogDescription>
        </DialogHeader>
        <pre className="rounded-md bg-muted p-3 text-xs leading-relaxed">{`Câu 1: Nội dung câu hỏi
A. Phương án A
*B. Phương án đúng (đánh dấu *)
C. Phương án C
Giải thích: ...        (tùy chọn)
Mức độ: dễ | trung bình | khó
Tag: chuong-1, mat-ma
Điểm: 1

Câu 2: Câu nhiều đáp án
A. ...  B. ...  C. ...
Đáp án: A, C

Câu 3: Câu trả lời ngắn
Đáp án: 443 | cổng 443

Câu 4: Câu tự luận (không có phương án, không có đáp án)`}</pre>
        <Input type="file" accept=".docx,.odt,.rtf,.txt" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        {job && (
          <Alert variant={job.status === 'failed' ? 'destructive' : 'default'}>
            <AlertTitle>
              {job.status === 'done' ? `Đã tạo ${job.createdCount} câu hỏi` : job.status === 'failed' ? 'Import thất bại' : 'Đang xử lý...'}
            </AlertTitle>
            {job.errors.length > 0 && (
              <AlertDescription>
                <ul className="list-disc pl-4">{job.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
              </AlertDescription>
            )}
          </Alert>
        )}
        <DialogFooter>
          {job?.status === 'done' ? (
            <Button onClick={onClose}>Xong</Button>
          ) : (
            <Button disabled={!file || upload.isPending || !!job} onClick={() => upload.mutate()}>Tải lên và tách câu hỏi</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
