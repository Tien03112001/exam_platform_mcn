import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { CheckCircle2, FileText, Link2, Search, Upload, Video } from 'lucide-react'
import { api, uploadToPresignedUrl } from '@/lib/api'
import type { DocumentItem } from '@/lib/types'
import { useAuth } from '@/hooks/use-auth'
import { formatDateTime } from '@/lib/utils'
import { EmptyState, Field, PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'

const ICON = { file: FileText, video: Video, link: Link2 }

export default function DocumentsPage() {
  const { user } = useAuth()
  const isStaff = user?.role !== 'student'
  const isAdmin = user?.role === 'admin'
  // Admin mặc định xem tất cả tài liệu; Người ra đề mặc định xem tài liệu của mình
  const [scope, setScope] = useState(isAdmin || !isStaff ? 'all' : 'mine')
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['documents', scope, search],
    queryFn: () => api.get<{ data: DocumentItem[] }>(`/documents?scope=${scope}&q=${encodeURIComponent(search)}`),
    refetchInterval: (query) => (query.state.data?.data.some((d) => d.status === 'processing') ? 3000 : false),
  })

  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Học liệu' }]}
        title="Học liệu"
        description={isStaff ? 'Tải lên, chia sẻ tài liệu và theo dõi lượt xem' : 'Tài liệu được chia sẻ cho bạn'}
        actions={isStaff && <Button onClick={() => setOpen(true)}><Upload /> Tải tài liệu lên</Button>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {isStaff && (
          <Tabs value={scope} onValueChange={setScope}>
            <TabsList>
              {isAdmin && <TabsTrigger value="all">Tất cả</TabsTrigger>}
              <TabsTrigger value="mine">Của tôi</TabsTrigger>
              <TabsTrigger value="shared">Được chia sẻ</TabsTrigger>
            </TabsList>
          </Tabs>
        )}
        <form onSubmit={(e) => { e.preventDefault(); setSearch(q) }} className="flex gap-2">
          <Input placeholder="Tìm trong tiêu đề và nội dung" value={q} onChange={(e) => setQ(e.target.value)} className="w-72" />
          <Button variant="outline" size="icon" type="submit"><Search /></Button>
        </form>
      </div>

      {!isLoading && data?.data.length === 0 && <EmptyState>Chưa có tài liệu.</EmptyState>}
      <div className="grid gap-3">
        {data?.data.map((d) => {
          const Icon = ICON[d.kind]
          return (
            <Link key={d.id} to={`/documents/${d.id}`}>
              <Card className="py-4 transition-shadow hover:shadow-md">
                <CardContent className="flex items-center gap-4">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-accent text-primary"><Icon className="size-5" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 font-medium">
                      {d.title}
                      {d.completed && <CheckCircle2 className="size-4 text-success" />}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {d.owner.fullName} · cập nhật {formatDateTime(d.updatedAt)}
                    </div>
                  </div>
                  <div className="hidden gap-1 md:flex">{d.tags.map((t) => <Badge key={t} variant="outline">#{t}</Badge>)}</div>
                  {d.status !== 'ready' && <StatusBadge status={d.status} />}
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>
      {open && <UploadDialog onClose={() => setOpen(false)} />}
    </div>
  )
}

function UploadDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient()
  const [file, setFile] = useState<File | null>(null)
  const [link, setLink] = useState('')
  const [form, setForm] = useState({ title: '', description: '', tags: '', allowDownload: true, watermark: false })
  const [progress, setProgress] = useState<number | null>(null)

  const upload = useMutation({
    mutationFn: async () => {
      const base = {
        title: form.title || file?.name || 'Tài liệu',
        description: form.description || null,
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
        allowDownload: form.allowDownload,
        watermark: form.watermark,
      }
      if (!file) {
        return api.post('/documents', { ...base, kind: 'link', externalUrl: link })
      }
      const kind = file.type.startsWith('video/') ? 'video' : 'file'
      const res = await api.post<{ data: { document: { id: number }; version: { id: number }; uploadUrl: string } }>('/documents', {
        ...base,
        kind,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
      })
      setProgress(0)
      await uploadToPresignedUrl(res.data.uploadUrl, file, setProgress)
      await api.post(`/documents/${res.data.document.id}/versions/${res.data.version.id}/complete`)
    },
    onSuccess: () => {
      toast.success('Đã tải lên. Hệ thống đang xử lý tài liệu.')
      qc.invalidateQueries({ queryKey: ['documents'] })
      onClose()
    },
    onError: (e) => toast.error(e.message),
  })

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tải tài liệu lên</DialogTitle>
          <DialogDescription>Hỗ trợ PDF, Word, PowerPoint, Excel (chuyển sang PDF để xem), video (chuyển sang HLS), hoặc liên kết ngoài.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <Field label="File"><Input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field>
          {!file && <Field label="Hoặc liên kết ngoài"><Input placeholder="https://..." value={link} onChange={(e) => setLink(e.target.value)} /></Field>}
          <Field label="Tiêu đề"><Input value={form.title} placeholder={file?.name} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Mô tả"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <Field label="Tag" hint="Cách nhau bởi dấu phẩy, ví dụ: chuong-1, an-toan"><Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} /></Field>
          <Label className="font-normal"><Checkbox checked={form.allowDownload} onCheckedChange={(v) => setForm({ ...form, allowDownload: !!v })} /> Cho phép tải về (khi chia sẻ có bật quyền tải)</Label>
          <Label className="font-normal"><Checkbox checked={form.watermark} onCheckedChange={(v) => setForm({ ...form, watermark: !!v })} /> Hiển thị watermark tên người xem</Label>
          {progress !== null && <Progress value={progress} />}
        </div>
        <DialogFooter>
          <Button disabled={(!file && !link) || upload.isPending} onClick={() => upload.mutate()}>
            {upload.isPending ? 'Đang tải lên...' : 'Tải lên'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
