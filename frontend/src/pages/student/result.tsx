import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, CheckCircle2, XCircle } from 'lucide-react'
import { api } from '@/lib/api'
import { QUESTION_TYPE_LABEL, type QuestionOption, type QuestionType } from '@/lib/types'
import { cn } from '@/lib/utils'
import { PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

interface ResultItem {
  index: number
  questionId: number
  type: QuestionType
  content: string
  options: QuestionOption[]
  points: number
  yourAnswer: string[]
  score: number | null
  correct: boolean | null
  comment: string | null
  correctAnswers?: string[]
  explanation?: string | null
  review: { documentId: number; title: string; ref: string | null } | null
}

interface Result {
  id: number
  visible: boolean
  message?: string
  status: string
  score: number | null
  maxScore: number | null
  passed: boolean | null
  items: ResultItem[]
}

export default function ResultPage() {
  const { id } = useParams()
  const { data } = useQuery({
    queryKey: ['result', id],
    queryFn: () => api.get<{ data: Result }>(`/attempts/${id}/result`),
    refetchInterval: (q) => (q.state.data?.data.status === 'submitted' && q.state.data.data.score === null ? 2000 : false),
  })
  const r = data?.data
  if (!r) return null

  if (!r.visible) {
    return (
      <div>
        <PageHeader breadcrumbs={[{ label: 'Bài thi của tôi', to: '/my-exams' }, { label: 'Kết quả' }]} backTo="/my-exams" title="Kết quả" />
        <Alert><AlertTitle>Bạn đã nộp bài thành công</AlertTitle><AlertDescription>{r.message}</AlertDescription></Alert>
        <Button className="mt-4" variant="outline" asChild><Link to="/my-exams">Quay lại</Link></Button>
      </div>
    )
  }

  const wrongWithReview = r.items.filter((i) => i.review)

  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Bài thi của tôi', to: '/my-exams' }, { label: 'Kết quả' }]} backTo="/my-exams" title="Kết quả bài làm" />
      <Card className="mb-6">
        <CardContent className="flex flex-wrap items-center gap-6">
          <div>
            <div className="text-4xl font-bold">{r.score ?? '…'}<span className="text-xl text-muted-foreground">/{r.maxScore}</span></div>
            <div className="text-sm text-muted-foreground">Điểm</div>
          </div>
          <StatusBadge status={r.status} />
          {r.passed !== null && (r.passed ? <Badge variant="success">Đạt</Badge> : <Badge variant="destructive">Chưa đạt</Badge>)}
          {r.status === 'submitted' && <p className="text-sm text-muted-foreground">Một số câu tự luận đang chờ chấm, điểm sẽ cập nhật sau.</p>}
        </CardContent>
      </Card>

      {wrongWithReview.length > 0 && (
        <Alert variant="warning" className="mb-6">
          <BookOpen />
          <AlertTitle>Gợi ý ôn tập</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-4">
              {wrongWithReview.map((i) => (
                <li key={i.questionId}>
                  Câu {i.index}: xem lại{' '}
                  <Link className="font-medium underline" to={`/documents/${i.review!.documentId}`}>{i.review!.title}</Link>
                  {i.review!.ref && ` — ${i.review!.ref}`}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <div className="space-y-4">
        {r.items.map((i) => (
          <Card key={i.questionId}>
            <CardContent className="space-y-2">
              <div className="flex items-center gap-2">
                {i.correct === true && <CheckCircle2 className="size-5 text-success" />}
                {i.correct === false && <XCircle className="size-5 text-destructive" />}
                <span className="font-medium">Câu {i.index}</span>
                <Badge variant="secondary">{QUESTION_TYPE_LABEL[i.type]}</Badge>
                <span className="ml-auto text-sm">{i.score ?? '—'}/{i.points} điểm</span>
              </div>
              <p className="text-sm whitespace-pre-line">{i.content}</p>
              {i.options.length > 0 ? (
                <div className="grid gap-1 text-sm">
                  {i.options.map((o) => (
                    <div
                      key={o.id}
                      className={cn(
                        'rounded px-2 py-1',
                        i.yourAnswer.includes(o.id) && 'bg-accent font-medium',
                        i.correctAnswers?.includes(o.id) && 'text-success'
                      )}
                    >
                      {i.yourAnswer.includes(o.id) ? '● ' : '○ '}{o.id}. {o.text}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-md bg-muted p-2 text-sm whitespace-pre-line">{i.yourAnswer[0] || '(Không trả lời)'}</div>
              )}
              {i.type === 'short' && i.correctAnswers && <p className="text-sm text-success">Đáp án: {i.correctAnswers.join(' | ')}</p>}
              {i.explanation && <p className="rounded-md bg-accent/60 p-2 text-sm"><b>Lời giải:</b> {i.explanation}</p>}
              {i.comment && <p className="text-sm"><b>Nhận xét:</b> {i.comment}</p>}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
