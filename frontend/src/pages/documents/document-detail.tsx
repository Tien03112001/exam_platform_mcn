import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Hls from 'hls.js'
import { toast } from 'sonner'
import { CheckCircle2, Download, ExternalLink, Share2, Trash2 } from 'lucide-react'
import { api, tokenStore } from '@/lib/api'
import type { Group } from '@/lib/types'
import { formatBytes, formatDateTime } from '@/lib/utils'
import { Field, PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Label } from '@/components/ui/label'

interface DocumentDetail {
  id: number
  title: string
  description: string | null
  kind: 'file' | 'video' | 'link'
  externalUrl: string | null
  tags: string[]
  owner: { id: number; fullName: string }
  permission: { canView: boolean; canDownload: boolean; canManage: boolean }
  version: { id: number; versionNo: number; fileName: string; mimeType: string; size: number; status: string; error: string | null; hasVideo: boolean } | null
  previewUrl: string | null
  watermarkText: string | null
  progress: { secondsSpent: number; completed: boolean } | null
}

/** Watermark chéo lặp lại phủ lên nội dung (chống chụp màn hình phát tán) */
function Watermark({ text }: { text: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      <div className="absolute -inset-1/2 flex rotate-[-30deg] flex-wrap content-start gap-x-24 gap-y-20 opacity-[0.12]">
        {Array.from({ length: 80 }).map((_, i) => <span key={i} className="text-lg font-semibold whitespace-nowrap">{text}</span>)}
      </div>
    </div>
  )
}

function VideoPlayer({ documentId }: { documentId: number }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const src = `${api.baseUrl}/documents/${documentId}/hls`
    if (!ref.current) return
    if (Hls.isSupported()) {
      const hls = new Hls({
        // Chỉ gắn token khi gọi API lấy playlist; các đoạn video là URL S3 đã ký sẵn
        xhrSetup: (xhr, url) => {
          if (url.includes('/documents/')) xhr.setRequestHeader('Authorization', `Bearer ${tokenStore.get()}`)
        },
      })
      hls.loadSource(src)
      hls.attachMedia(ref.current)
      return () => hls.destroy()
    }
  }, [documentId])
  return <video ref={ref} controls className="aspect-video w-full rounded-md bg-black" />
}

export default function DocumentDetailPage() {
  const { id } = useParams()
  const qc = useQueryClient()
  const { data } = useQuery({
    queryKey: ['document', id],
    queryFn: () => api.get<{ data: DocumentDetail }>(`/documents/${id}`),
    refetchInterval: (q) => (q.state.data?.data.version?.status === 'processing' ? 3000 : false),
  })
  const doc = data?.data

  // Ghi nhận thời gian đọc mỗi 30 giây khi tab đang mở
  useEffect(() => {
    if (!doc) return
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') api.post(`/documents/${doc.id}/progress`, { secondsSpent: 30 }).catch(() => {})
    }, 30_000)
    return () => clearInterval(timer)
  }, [doc])

  const complete = useMutation({
    mutationFn: () => api.post(`/documents/${id}/progress`, { secondsSpent: 0, completed: true }),
    onSuccess: () => {
      toast.success('Đã đánh dấu hoàn thành')
      qc.invalidateQueries({ queryKey: ['document', id] })
    },
  })

  const download = async () => {
    try {
      const res = await api.get<{ data: { url: string } }>(`/documents/${id}/download`)
      window.open(res.data.url, '_blank')
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  if (!doc) return null

  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Học liệu', to: '/documents' }, { label: doc.title }]} backTo="/documents"
        title={doc.title}
        description={`${doc.owner.fullName}${doc.version ? ` · ${doc.version.fileName} (${formatBytes(doc.version.size)}) · phiên bản ${doc.version.versionNo}` : ''}`}
        actions={
          <>
            {doc.permission.canDownload && doc.version && <Button variant="outline" onClick={download}><Download /> Tải về</Button>}
            {doc.progress?.completed ? (
              <Badge variant="success" className="h-9 px-3"><CheckCircle2 /> Đã hoàn thành</Badge>
            ) : (
              <Button onClick={() => complete.mutate()}><CheckCircle2 /> Đánh dấu đã đọc xong</Button>
            )}
          </>
        }
      />
      {doc.description && <p className="mb-4 text-sm text-muted-foreground">{doc.description}</p>}

      <Tabs defaultValue="view">
        <TabsList>
          <TabsTrigger value="view">Nội dung</TabsTrigger>
          {doc.permission.canManage && <TabsTrigger value="share">Chia sẻ</TabsTrigger>}
          {doc.permission.canManage && <TabsTrigger value="views">Lượt xem</TabsTrigger>}
        </TabsList>
        <TabsContent value="view">
          <Card>
            <CardContent>
              {doc.kind === 'link' && doc.externalUrl && (
                <a href={doc.externalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-primary underline">
                  <ExternalLink className="size-4" /> {doc.externalUrl}
                </a>
              )}
              {doc.version && doc.version.status !== 'ready' && (
                <div className="flex items-center gap-2 text-sm">
                  <StatusBadge status={doc.version.status} />
                  {doc.version.status === 'failed' ? doc.version.error : 'Hệ thống đang chuyển đổi tài liệu, vui lòng chờ...'}
                </div>
              )}
              {doc.version?.status === 'ready' && (
                <div className="relative">
                  {doc.version.hasVideo ? (
                    <VideoPlayer documentId={doc.id} />
                  ) : doc.previewUrl && doc.version.mimeType.startsWith('image/') ? (
                    <img src={doc.previewUrl} alt={doc.title} className="mx-auto max-h-[75vh]" />
                  ) : doc.previewUrl ? (
                    <iframe title={doc.title} src={`${doc.previewUrl}#toolbar=${doc.permission.canDownload ? 1 : 0}`} className="h-[75vh] w-full rounded-md border" />
                  ) : (
                    <p className="text-sm text-muted-foreground">Định dạng này không xem trực tiếp được. {doc.permission.canDownload ? 'Hãy tải về để xem.' : ''}</p>
                  )}
                  {doc.watermarkText && <Watermark text={doc.watermarkText} />}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        {doc.permission.canManage && (
          <TabsContent value="share"><SharePanel documentId={doc.id} /></TabsContent>
        )}
        {doc.permission.canManage && (
          <TabsContent value="views"><ViewsPanel documentId={doc.id} /></TabsContent>
        )}
      </Tabs>
    </div>
  )
}

interface Share {
  id: number
  canDownload: boolean
  expiresAt: string | null
  group: { id: number; name: string } | null
  user: { id: number; fullName: string; email: string } | null
}

function SharePanel({ documentId }: { documentId: number }) {
  const qc = useQueryClient()
  const groups = useQuery({ queryKey: ['groups'], queryFn: () => api.get<{ data: Group[] }>('/groups') })
  const shares = useQuery({ queryKey: ['shares', documentId], queryFn: () => api.get<{ data: Share[] }>(`/documents/${documentId}/shares`) })
  const [form, setForm] = useState({ groupId: '', canDownload: false, expiresAt: '' })
  const add = useMutation({
    mutationFn: () =>
      api.post(`/documents/${documentId}/shares`, {
        groupId: Number(form.groupId),
        canDownload: form.canDownload,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : undefined,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shares', documentId] }),
    onError: (e) => toast.error(e.message),
  })
  const remove = useMutation({
    mutationFn: (shareId: number) => api.delete(`/documents/${documentId}/shares/${shareId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shares', documentId] }),
  })
  return (
    <Card>
      <CardHeader><CardTitle>Chia sẻ cho nhóm</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="grid items-end gap-3 md:grid-cols-4">
          <Field label="Nhóm">
            <Select value={form.groupId} onValueChange={(v) => setForm({ ...form, groupId: v })}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Chọn nhóm" /></SelectTrigger>
              <SelectContent>
                {groups.data?.data.map((g) => <SelectItem key={g.id} value={String(g.id)}>{g.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Hết hạn (tùy chọn)"><Input type="datetime-local" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} /></Field>
          <Label className="h-9 font-normal"><Checkbox checked={form.canDownload} onCheckedChange={(v) => setForm({ ...form, canDownload: !!v })} /> Cho tải về</Label>
          <Button disabled={!form.groupId} onClick={() => add.mutate()}><Share2 /> Chia sẻ</Button>
        </div>
        <Table>
          <TableHeader><TableRow><TableHead>Đối tượng</TableHead><TableHead>Quyền</TableHead><TableHead>Hết hạn</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {shares.data?.data.map((s) => (
              <TableRow key={s.id}>
                <TableCell>{s.group ? `Nhóm: ${s.group.name}` : `${s.user?.fullName} (${s.user?.email})`}</TableCell>
                <TableCell>{s.canDownload ? 'Xem + tải' : 'Chỉ xem'}</TableCell>
                <TableCell>{formatDateTime(s.expiresAt)}</TableCell>
                <TableCell className="text-right"><Button size="icon" variant="ghost" onClick={() => remove.mutate(s.id)}><Trash2 /></Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function ViewsPanel({ documentId }: { documentId: number }) {
  const { data } = useQuery({
    queryKey: ['views', documentId],
    queryFn: () =>
      api.get<{ data: { userId: number; fullName: string; email: string; secondsSpent: number; completed: boolean; downloaded: boolean; lastViewedAt: string }[] }>(
        `/documents/${documentId}/views`
      ),
  })
  return (
    <Card>
      <CardHeader><CardTitle>Ai đã xem tài liệu</CardTitle></CardHeader>
      <CardContent>
        <Table>
          <TableHeader><TableRow><TableHead>Học viên</TableHead><TableHead>Thời gian đọc</TableHead><TableHead>Hoàn thành</TableHead><TableHead>Đã tải</TableHead><TableHead>Lần cuối</TableHead></TableRow></TableHeader>
          <TableBody>
            {data?.data.map((v) => (
              <TableRow key={v.userId}>
                <TableCell>{v.fullName}<div className="text-xs text-muted-foreground">{v.email}</div></TableCell>
                <TableCell>{Math.round(v.secondsSpent / 60)} phút</TableCell>
                <TableCell>{v.completed ? <Badge variant="success">Có</Badge> : '—'}</TableCell>
                <TableCell>{v.downloaded ? 'Có' : '—'}</TableCell>
                <TableCell>{formatDateTime(v.lastViewedAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
