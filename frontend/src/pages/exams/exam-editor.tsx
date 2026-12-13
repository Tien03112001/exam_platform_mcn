import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ArrowDown, ArrowUp, Eye, Plus, Rocket, Save, Trash2 } from 'lucide-react'
import { api } from '@/lib/api'
import { DIFFICULTY_LABEL, QUESTION_TYPE_LABEL, type BlueprintRule, type Exam, type Paginated, type Question } from '@/lib/types'
import { Field, PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SELECT_ANY, fromSelectValue, toSelectValue } from '@/lib/utils'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Label } from '@/components/ui/label'

type Picked = { questionId: number; points: number; content: string; type: Question['type'] }

export default function ExamEditorPage() {
  const { id } = useParams()
  const qc = useQueryClient()
  const { data } = useQuery({ queryKey: ['exam', id], queryFn: () => api.get<{ data: Exam }>(`/exams/${id}`) })
  const tagStats = useQuery({ queryKey: ['question-tags'], queryFn: () => api.get<{ data: { tag: string; difficulty: string; total: number }[] }>('/questions/tags') })
  const [exam, setExam] = useState<Exam | null>(null)
  const [picked, setPicked] = useState<Picked[]>([])
  const [picker, setPicker] = useState(false)
  const [preview, setPreview] = useState<(Question & { index: number; points: number })[] | null>(null)

  useEffect(() => {
    if (!data) return
    setExam(data.data)
    setPicked((data.data.questions ?? []).map((q) => ({ questionId: q.id, points: q.points, content: q.content, type: q.type })))
  }, [data])

  const save = useMutation({
    mutationFn: async () => {
      if (!exam) return
      const { title, description, mode, durationMinutes, maxAttempts, shuffleQuestions, shuffleOptions, showResult, showAnswers, passScore, blueprint } = exam
      await api.put(`/exams/${id}`, { title, description, mode, durationMinutes, maxAttempts, shuffleQuestions, shuffleOptions, showResult, showAnswers, passScore, blueprint })
      if (!blueprint) await api.put(`/exams/${id}/questions`, { questions: picked.map(({ questionId, points }) => ({ questionId, points })) })
    },
    onSuccess: () => {
      toast.success('Đã lưu đề')
      qc.invalidateQueries({ queryKey: ['exam', id] })
    },
    onError: (e) => toast.error(e.message),
  })

  const publish = useMutation({
    mutationFn: async () => {
      await save.mutateAsync()
      await api.post(`/exams/${id}/publish`)
    },
    onSuccess: () => {
      toast.success('Đã phát hành đề. Có thể giao cho nhóm ở mục Kỳ thi.')
      qc.invalidateQueries({ queryKey: ['exam', id] })
    },
    onError: (e) => toast.error(e.message),
  })

  const openPreview = async () => {
    try {
      await save.mutateAsync()
      const res = await api.get<{ data: (Question & { index: number; points: number })[] }>(`/exams/${id}/preview`)
      setPreview(res.data)
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  if (!exam) return null
  const set = (patch: Partial<Exam>) => setExam({ ...exam, ...patch })
  const rules = exam.blueprint
  const setRule = (i: number, patch: Partial<BlueprintRule>) => set({ blueprint: rules!.map((r, j) => (j === i ? { ...r, ...patch } : r)) })
  const available = (rule: BlueprintRule) =>
    (tagStats.data?.data ?? [])
      .filter((s) => (!rule.tags?.length || rule.tags.includes(s.tag)) && (!rule.difficulty || rule.difficulty === s.difficulty))
      .reduce((sum, s) => sum + s.total, 0)
  const total = rules ? rules.reduce((s, r) => s + r.count * r.points, 0) : picked.reduce((s, p) => s + p.points, 0)

  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Đề thi', to: '/exams' }, { label: exam.title }]} backTo="/exams"
        title={exam.title}
        description={`Tổng điểm: ${total}`}
        actions={
          <>
            <StatusBadge status={exam.status} />
            <Button variant="outline" onClick={openPreview}><Eye /> Xem thử đề</Button>
            <Button variant="outline" onClick={() => save.mutate()} disabled={save.isPending}><Save /> Lưu</Button>
            <Button onClick={() => publish.mutate()} disabled={publish.isPending}><Rocket /> Phát hành</Button>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader><CardTitle>Cấu hình</CardTitle></CardHeader>
          <CardContent className="grid gap-3">
            <Field label="Tên đề"><Input value={exam.title} onChange={(e) => set({ title: e.target.value })} /></Field>
            <Field label="Mô tả"><Textarea value={exam.description ?? ''} onChange={(e) => set({ description: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Thời gian (phút)"><Input type="number" min={1} value={exam.durationMinutes} onChange={(e) => set({ durationMinutes: Number(e.target.value) })} /></Field>
              <Field label="Số lần làm"><Input type="number" min={1} value={exam.maxAttempts} onChange={(e) => set({ maxAttempts: Number(e.target.value) })} /></Field>
            </div>
            <Field label="Chế độ">
              <Select value={exam.mode} onValueChange={(v) => set({ mode: v as Exam['mode'] })}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="exam">Kiểm tra / Thi</SelectItem>
                  <SelectItem value="practice">Luyện tập</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Công bố kết quả">
              <Select value={exam.showResult} onValueChange={(v) => set({ showResult: v as Exam['showResult'] })}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="immediately">Ngay sau khi nộp</SelectItem>
                  <SelectItem value="after_close">Sau khi kỳ thi đóng</SelectItem>
                  <SelectItem value="never">Không công bố</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Điểm đạt (tùy chọn)"><Input type="number" value={exam.passScore ?? ''} onChange={(e) => set({ passScore: e.target.value === '' ? null : Number(e.target.value) })} /></Field>
            <Label className="font-normal"><Checkbox checked={exam.shuffleQuestions} onCheckedChange={(v) => set({ shuffleQuestions: !!v })} /> Trộn thứ tự câu hỏi</Label>
            <Label className="font-normal"><Checkbox checked={exam.shuffleOptions} onCheckedChange={(v) => set({ shuffleOptions: !!v })} /> Trộn thứ tự phương án</Label>
            <Label className="font-normal"><Checkbox checked={exam.showAnswers} onCheckedChange={(v) => set({ showAnswers: !!v })} /> Cho xem đáp án và lời giải</Label>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{rules ? 'Ma trận đề' : `Câu hỏi trong đề (${picked.length})`}</CardTitle>
            <CardDescription>
              {rules ? 'Mỗi lượt làm bài, hệ thống bốc ngẫu nhiên câu "Sẵn sàng" theo từng quy tắc.' : 'Chọn câu từ ngân hàng, sắp xếp thứ tự và đặt điểm.'}
            </CardDescription>
            <div className="pt-2">
              <Button size="sm" variant="outline" onClick={() => set({ blueprint: rules ? null : [{ count: 5, points: 1 }] })}>
                Chuyển sang {rules ? 'đề cố định' : 'đề theo ma trận'}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {rules ? (
              <div className="space-y-3">
                <Table>
                  <TableHeader>
                    <TableRow><TableHead>Tag</TableHead><TableHead>Mức độ</TableHead><TableHead>Số câu</TableHead><TableHead>Điểm/câu</TableHead><TableHead>Có sẵn</TableHead><TableHead /></TableRow>
                  </TableHeader>
                  <TableBody>
                    {rules.map((r, i) => {
                      const avail = available(r)
                      return (
                        <TableRow key={i}>
                          <TableCell><Input placeholder="chuong-1, chuong-2" value={(r.tags ?? []).join(', ')} onChange={(e) => setRule(i, { tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })} /></TableCell>
                          <TableCell>
                            <Select value={toSelectValue(r.difficulty ?? '')} onValueChange={(v) => setRule(i, { difficulty: (fromSelectValue(v) || undefined) as BlueprintRule['difficulty'] })}>
                              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value={SELECT_ANY}>Bất kỳ</SelectItem>
                                {Object.entries(DIFFICULTY_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell><Input type="number" min={1} className="w-20" value={r.count} onChange={(e) => setRule(i, { count: Number(e.target.value) })} /></TableCell>
                          <TableCell><Input type="number" min={0.25} step={0.25} className="w-20" value={r.points} onChange={(e) => setRule(i, { points: Number(e.target.value) })} /></TableCell>
                          <TableCell><Badge variant={avail >= r.count ? 'success' : 'destructive'}>{avail}</Badge></TableCell>
                          <TableCell><Button size="icon" variant="ghost" onClick={() => set({ blueprint: rules.filter((_, j) => j !== i) })}><Trash2 /></Button></TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
                <Button size="sm" variant="outline" onClick={() => set({ blueprint: [...rules, { count: 1, points: 1 }] })}><Plus /> Thêm quy tắc</Button>
                <p className="text-xs text-muted-foreground">Cột “Có sẵn” đếm câu Sẵn sàng khớp tag/mức độ (một câu có nhiều tag có thể được đếm nhiều lần).</p>
              </div>
            ) : (
              <div className="space-y-2">
                {picked.map((p, i) => (
                  <div key={p.questionId} className="flex items-center gap-2 rounded-md border p-2">
                    <span className="w-6 text-sm font-semibold">{i + 1}.</span>
                    <div className="min-w-0 flex-1">
                      <Badge variant="secondary" className="mb-1">{QUESTION_TYPE_LABEL[p.type]}</Badge>
                      <p className="truncate text-sm">{p.content}</p>
                    </div>
                    <Input type="number" className="w-20" min={0.25} step={0.25} value={p.points} onChange={(e) => setPicked(picked.map((x, j) => (j === i ? { ...x, points: Number(e.target.value) } : x)))} />
                    <Button size="icon" variant="ghost" disabled={i === 0} onClick={() => { const c = [...picked]; [c[i - 1], c[i]] = [c[i], c[i - 1]]; setPicked(c) }}><ArrowUp /></Button>
                    <Button size="icon" variant="ghost" disabled={i === picked.length - 1} onClick={() => { const c = [...picked]; [c[i + 1], c[i]] = [c[i], c[i + 1]]; setPicked(c) }}><ArrowDown /></Button>
                    <Button size="icon" variant="ghost" onClick={() => setPicked(picked.filter((_, j) => j !== i))}><Trash2 /></Button>
                  </div>
                ))}
                <Button variant="outline" onClick={() => setPicker(true)}><Plus /> Chọn câu từ ngân hàng</Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {picker && (
        <QuestionPicker
          exclude={new Set(picked.map((p) => p.questionId))}
          onClose={() => setPicker(false)}
          onPick={(qs) => setPicked([...picked, ...qs.map((q) => ({ questionId: q.id, points: q.defaultPoints, content: q.content, type: q.type }))])}
        />
      )}
      {preview && (
        <Dialog open onOpenChange={(v) => !v && setPreview(null)}>
          <DialogContent className="sm:max-w-3xl">
            <DialogHeader><DialogTitle>Xem thử một đề (đáp án tô xanh)</DialogTitle></DialogHeader>
            <div className="space-y-4">
              {preview.map((q) => (
                <div key={q.index} className="rounded-md border p-3">
                  <div className="mb-1 text-sm font-medium">Câu {q.index} ({q.points} điểm) — {QUESTION_TYPE_LABEL[q.type]}</div>
                  <p className="text-sm whitespace-pre-line">{q.content}</p>
                  {q.options.map((o) => <div key={o.id} className={`text-sm ${q.correctAnswers.includes(o.id) ? 'font-medium text-success' : 'text-muted-foreground'}`}>{o.id}. {o.text}</div>)}
                </div>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

function QuestionPicker({ exclude, onClose, onPick }: { exclude: Set<number>; onClose: () => void; onPick: (q: Question[]) => void }) {
  const [q, setQ] = useState('')
  const [tag, setTag] = useState('')
  const [selected, setSelected] = useState<Question[]>([])
  const { data } = useQuery({
    queryKey: ['questions-pick', q, tag],
    queryFn: () => api.get<Paginated<Question>>(`/questions?status=ready&perPage=100&q=${encodeURIComponent(q)}&tag=${encodeURIComponent(tag)}`),
  })
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader><DialogTitle>Chọn câu hỏi (chỉ câu Sẵn sàng)</DialogTitle></DialogHeader>
        <div className="flex gap-2">
          <Input placeholder="Tìm nội dung" value={q} onChange={(e) => setQ(e.target.value)} />
          <Input placeholder="tag" className="w-40" value={tag} onChange={(e) => setTag(e.target.value)} />
        </div>
        <div className="max-h-[50vh] space-y-1 overflow-y-auto">
          {data?.data.filter((x) => !exclude.has(x.id)).map((x) => (
            <Label key={x.id} className="cursor-pointer items-start gap-3 rounded-md p-2 font-normal leading-normal hover:bg-accent">
              <Checkbox className="mt-1" checked={selected.some((s) => s.id === x.id)} onCheckedChange={(v) => setSelected(v ? [...selected, x] : selected.filter((s) => s.id !== x.id))} />
              <div className="text-sm">
                <div className="mb-0.5 flex gap-1"><Badge variant="secondary">{QUESTION_TYPE_LABEL[x.type]}</Badge><Badge variant="outline">{DIFFICULTY_LABEL[x.difficulty]}</Badge>{x.tags.map((t) => <Badge key={t} variant="outline">#{t}</Badge>)}</div>
                {x.content}
              </div>
            </Label>
          ))}
        </div>
        <DialogFooter><Button disabled={!selected.length} onClick={() => { onPick(selected); onClose() }}>Thêm {selected.length} câu</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
