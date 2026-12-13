import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Download } from 'lucide-react'
import { api } from '@/lib/api'
import { DIFFICULTY_LABEL, QUESTION_TYPE_LABEL, type Difficulty, type QuestionType } from '@/lib/types'
import { formatDateTime } from '@/lib/utils'
import { PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

interface Monitor {
  attemptId: number
  fullName: string
  email: string
  status: string
  startedAt: string
  deadlineAt: string
  submittedAt: string | null
  tabSwitches: number
  score: number | null
  recentEvents: { type: string; at: string }[]
}

interface Report {
  summary: { participants: number; average: number; highest: number | null; lowest: number | null; pendingGrading: number; distribution: { range: string; count: number }[] }
  results: { attemptId: number; fullName: string; email: string; score: number | null; maxScore: number | null; status: string; tabSwitches: number; submittedAt: string }[]
  items: { questionId: number; content: string; type: QuestionType; declaredDifficulty: Difficulty; difficultyIndex: number | null; discrimination: number | null; flag: string | null; optionCounts: Record<string, number> }[]
}

const EVENT_LABEL: Record<string, string> = { tab_hidden: 'Rời tab', fullscreen_exit: 'Thoát toàn màn hình', copy: 'Copy', paste: 'Paste', reconnect: 'Kết nối lại' }

export default function SessionDetailPage() {
  const { id } = useParams()
  // ?tab=results: quay lại đúng tab sau khi chấm bài
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') ?? 'monitor'
  const session = useQuery({ queryKey: ['session', id], queryFn: () => api.get<{ data: { title: string; startsAt: string; endsAt: string; exam: { title: string }; group: { name: string } } }>(`/sessions/${id}`) })
  const monitor = useQuery({ queryKey: ['monitor', id], queryFn: () => api.get<{ data: Monitor[] }>(`/sessions/${id}/monitor`), refetchInterval: 5000 })
  const report = useQuery({ queryKey: ['report', id], queryFn: () => api.get<{ data: Report }>(`/sessions/${id}/report`) })
  const s = session.data?.data
  const r = report.data?.data
  const maxBucket = Math.max(1, ...(r?.summary.distribution.map((d) => d.count) ?? [1]))

  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Kỳ thi', to: '/sessions' }, { label: s?.title ?? 'Kỳ thi' }]} backTo="/sessions"
        title={s?.title ?? 'Kỳ thi'}
        description={s ? `${s.exam.title} · ${s.group.name} · ${formatDateTime(s.startsAt)} → ${formatDateTime(s.endsAt)}` : undefined}
        actions={<Button variant="outline" onClick={() => api.download(`/sessions/${id}/export`, `bang-diem-${id}.csv`)}><Download /> Xuất bảng điểm</Button>}
      />
      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true })}>
        <TabsList>
          <TabsTrigger value="monitor">Theo dõi trực tiếp</TabsTrigger>
          <TabsTrigger value="results" onClick={() => report.refetch()}>Kết quả & chấm bài</TabsTrigger>
          <TabsTrigger value="items" onClick={() => report.refetch()}>Phân tích câu hỏi</TabsTrigger>
        </TabsList>

        <TabsContent value="monitor">
          <Card>
            <CardHeader><CardTitle>Thí sinh</CardTitle><CardDescription>Tự cập nhật mỗi 5 giây</CardDescription></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Thí sinh</TableHead><TableHead>Trạng thái</TableHead><TableHead>Bắt đầu</TableHead><TableHead>Hạn nộp</TableHead><TableHead>Rời tab</TableHead><TableHead>Sự kiện gần đây</TableHead></TableRow></TableHeader>
                <TableBody>
                  {monitor.data?.data.map((m) => (
                    <TableRow key={m.attemptId}>
                      <TableCell>{m.fullName}<div className="text-xs text-muted-foreground">{m.email}</div></TableCell>
                      <TableCell><StatusBadge status={m.status} /></TableCell>
                      <TableCell>{formatDateTime(m.startedAt)}</TableCell>
                      <TableCell>{formatDateTime(m.deadlineAt)}</TableCell>
                      <TableCell>{m.tabSwitches > 0 ? <Badge variant="warning"><AlertTriangle /> {m.tabSwitches}</Badge> : 0}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{m.recentEvents.map((e) => EVENT_LABEL[e.type] ?? e.type).join(', ') || '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="results" className="space-y-4">
          {r && (
            <div className="grid gap-4 md:grid-cols-5">
              {[
                ['Số thí sinh', r.summary.participants],
                ['Điểm TB', r.summary.average],
                ['Cao nhất', r.summary.highest ?? '—'],
                ['Thấp nhất', r.summary.lowest ?? '—'],
                ['Chờ chấm', r.summary.pendingGrading],
              ].map(([label, value]) => (
                <Card key={label as string} className="py-4"><CardContent><div className="text-2xl font-semibold">{value}</div><div className="text-xs text-muted-foreground">{label}</div></CardContent></Card>
              ))}
            </div>
          )}
          {r && (
            <Card>
              <CardHeader><CardTitle>Phổ điểm (% điểm tối đa)</CardTitle></CardHeader>
              <CardContent>
                <div className="flex h-40 items-end gap-2">
                  {r.summary.distribution.map((d) => (
                    <div key={d.range} className="flex flex-1 flex-col items-center gap-1">
                      <span className="text-xs">{d.count || ''}</span>
                      <div className="w-full rounded-t bg-primary/80" style={{ height: `${(d.count / maxBucket) * 120}px` }} />
                      <span className="text-[10px] text-muted-foreground">{d.range}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
          <Card>
            <CardHeader><CardTitle>Bảng điểm</CardTitle><CardDescription>Mỗi học viên lấy lượt có điểm cao nhất</CardDescription></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Học viên</TableHead><TableHead>Điểm</TableHead><TableHead>Trạng thái</TableHead><TableHead>Rời tab</TableHead><TableHead>Nộp lúc</TableHead><TableHead /></TableRow></TableHeader>
                <TableBody>
                  {r?.results.map((x) => (
                    <TableRow key={x.attemptId}>
                      <TableCell>{x.fullName}<div className="text-xs text-muted-foreground">{x.email}</div></TableCell>
                      <TableCell className="font-medium">{x.score ?? '—'} / {x.maxScore}</TableCell>
                      <TableCell><StatusBadge status={x.status} /></TableCell>
                      <TableCell>{x.tabSwitches}</TableCell>
                      <TableCell>{formatDateTime(x.submittedAt)}</TableCell>
                      <TableCell className="text-right"><Button size="sm" variant={x.status === 'submitted' ? 'default' : 'outline'} asChild><Link to={`/grading/${x.attemptId}`}>{x.status === 'submitted' ? 'Chấm bài' : 'Xem bài'}</Link></Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="items">
          <Card>
            <CardHeader>
              <CardTitle>Phân tích câu hỏi</CardTitle>
              <CardDescription>Độ khó p = tỉ lệ điểm đạt được (thấp = khó). Độ phân biệt D = p(27% điểm cao) − p(27% điểm thấp); D &lt; 0.2 nên xem lại câu hỏi.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Câu hỏi</TableHead><TableHead>Loại</TableHead><TableHead>Mức độ khai báo</TableHead><TableHead>Độ khó p</TableHead><TableHead>Độ phân biệt D</TableHead><TableHead>Lựa chọn</TableHead></TableRow></TableHeader>
                <TableBody>
                  {r?.items.map((i) => (
                    <TableRow key={i.questionId}>
                      <TableCell className="max-w-sm"><span className="line-clamp-2 text-sm">#{i.questionId} {i.content}</span></TableCell>
                      <TableCell>{QUESTION_TYPE_LABEL[i.type]}</TableCell>
                      <TableCell>{DIFFICULTY_LABEL[i.declaredDifficulty]}</TableCell>
                      <TableCell>{i.difficultyIndex ?? '—'}</TableCell>
                      <TableCell>{i.discrimination ?? '—'} {i.flag && <Badge variant="warning">Xem lại</Badge>}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{Object.entries(i.optionCounts).filter(([k]) => k.length <= 2).map(([k, v]) => `${k}:${v}`).join('  ')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
