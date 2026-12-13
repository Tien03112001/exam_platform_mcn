import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { CheckCircle2 } from 'lucide-react'
import { api } from '@/lib/api'
import { QUESTION_TYPE_LABEL, type QuestionOption, type QuestionType } from '@/lib/types'
import { PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'

interface Item {
  index: number
  questionId: number
  type: QuestionType
  content: string
  options: QuestionOption[]
  correctAnswers: string[]
  explanation: string | null
  points: number
  answer: string[]
  grade: { score: number; correct: boolean | null; comment?: string | null; gradedBy?: number | null } | null
}

interface GradingData {
  session: { id: number; title: string }
  student: { fullName: string; email: string }
  status: string
  score: number
  maxScore: number
  tabSwitches: number
  items: Item[]
}

export default function GradeAttemptPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { data } = useQuery({
    queryKey: ['grading', id],
    queryFn: () => api.get<{ data: GradingData }>(`/grading/attempts/${id}`),
  })
  const d = data?.data
  if (!d) return null

  const resultsUrl = `/sessions/${d.session.id}?tab=results`
  const pending = d.items.filter((i) => !i.grade).length
  const finish = () => {
    qc.invalidateQueries({ queryKey: ['report', String(d.session.id)] })
    toast.success(`Đã hoàn thành chấm bài của ${d.student.fullName}: ${d.score ?? 0}/${d.maxScore} điểm`)
    navigate(resultsUrl)
  }

  return (
    <div>
      <PageHeader
        breadcrumbs={[
          { label: 'Kỳ thi', to: '/sessions' },
          { label: d.session.title, to: resultsUrl },
          { label: `Chấm bài: ${d.student.fullName}` },
        ]}
        backTo={resultsUrl}
        title={`Bài làm của ${d.student.fullName}`}
        description={`${d.student.email} · Điểm hiện tại ${d.score ?? 0}/${d.maxScore} · Rời tab ${d.tabSwitches} lần`}
        actions={
          <>
            <StatusBadge status={d.status} />
            <Button disabled={pending > 0} onClick={finish}>
              <CheckCircle2 /> {pending > 0 ? `Còn ${pending} câu chưa chấm` : 'Hoàn thành chấm'}
            </Button>
          </>
        }
      />
      {pending > 0 ? (
        <Alert className="mb-4">
          <AlertTitle>Còn {pending} câu chưa chấm</AlertTitle>
          <AlertDescription>Chấm điểm các câu được viền vàng, sau đó bấm "Hoàn thành chấm".</AlertDescription>
        </Alert>
      ) : null}
      <div className="space-y-4">
        {d.items.map((item) => <GradeItem key={item.questionId} attemptId={Number(id)} item={item} />)}
      </div>
      <div className="mt-6 flex justify-between">
        <Button variant="outline" onClick={() => navigate(resultsUrl)}>Quay lại danh sách bài</Button>
        <Button disabled={pending > 0} onClick={finish}><CheckCircle2 /> Hoàn thành chấm</Button>
      </div>
    </div>
  )
}

function GradeItem({ attemptId, item }: { attemptId: number; item: Item }) {
  const qc = useQueryClient()
  const [score, setScore] = useState(String(item.grade?.score ?? ''))
  const [comment, setComment] = useState(item.grade?.comment ?? '')
  const save = useMutation({
    mutationFn: () => api.post(`/grading/attempts/${attemptId}`, { questionId: item.questionId, score: Number(score), comment: comment || null }),
    onSuccess: () => {
      toast.success(`Đã chấm câu ${item.index}`)
      qc.invalidateQueries({ queryKey: ['grading', String(attemptId)] })
    },
    onError: (e) => toast.error(e.message),
  })
  const pending = !item.grade
  return (
    <Card className={pending ? 'border-warning' : ''}>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="font-medium">Câu {item.index}</span>
          <Badge variant="secondary">{QUESTION_TYPE_LABEL[item.type]}</Badge>
          <span className="text-sm text-muted-foreground">{item.points} điểm</span>
          {pending ? <Badge variant="warning">Chưa chấm</Badge> : <Badge variant={item.grade!.correct ? 'success' : 'outline'}>{item.grade!.score} điểm</Badge>}
        </div>
        <p className="text-sm whitespace-pre-line">{item.content}</p>
        {item.options.length > 0 ? (
          <div className="grid gap-1 text-sm">
            {item.options.map((o) => (
              <div key={o.id} className={item.correctAnswers.includes(o.id) ? 'text-success' : ''}>
                {item.answer.includes(o.id) ? '● ' : '○ '}{o.id}. {o.text}
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-md bg-muted p-3 text-sm whitespace-pre-line">{item.answer[0] || <span className="text-muted-foreground">(Không trả lời)</span>}</div>
        )}
        {item.type === 'short' && <p className="text-xs text-success">Đáp án chấp nhận: {item.correctAnswers.join(' | ')}</p>}
        <Separator />
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-28"><Label className="mb-1.5 text-xs">Điểm (tối đa {item.points})</Label><Input type="number" min={0} max={item.points} step={0.25} value={score} onChange={(e) => setScore(e.target.value)} /></div>
          <div className="min-w-60 flex-1"><Label className="mb-1.5 text-xs">Nhận xét</Label><Textarea rows={1} value={comment} onChange={(e) => setComment(e.target.value)} /></div>
          <Button disabled={score === '' || save.isPending} onClick={() => save.mutate()}>{pending ? 'Chấm' : 'Cập nhật điểm'}</Button>
        </div>
      </CardContent>
    </Card>
  )
}
