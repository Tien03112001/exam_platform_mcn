import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { CheckCircle2, Clock, Flag, Maximize, WifiOff } from 'lucide-react'
import { api } from '@/lib/api'
import { QUESTION_TYPE_LABEL, type QuestionOption, type QuestionType } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'

interface PaperQuestion {
  index: number
  questionId: number
  type: QuestionType
  content: string
  points: number
  options: QuestionOption[]
}

interface AttemptData {
  id: number
  status: string
  title: string
  examTitle: string
  remainingSeconds: number
  questions: PaperQuestion[]
  answers: Record<string, string[]>
}

const formatClock = (s: number) => {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return `${h ? `${h}:` : ''}${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

/**
 * Màn hình làm bài.
 * - Đồng hồ khởi tạo từ thời gian còn lại do server trả về.
 * - Tự lưu: ngay khi đổi đáp án (gộp 1,5 giây) + định kỳ 15 giây; lưu dự phòng vào localStorage khi mất mạng.
 * - Ghi log giám sát: rời tab, thoát toàn màn hình, copy/paste.
 */
export default function TakeExamPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState<AttemptData | null>(null)
  const [answers, setAnswers] = useState<Record<string, string[]>>({})
  const [remaining, setRemaining] = useState(0)
  const [current, setCurrent] = useState(0)
  const [flagged, setFlagged] = useState<Set<number>>(new Set())
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [offline, setOffline] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const dirty = useRef<Record<string, string[]>>({})
  const submitting = useRef(false)
  const backupKey = `attempt-${id}-backup`

  // Tải đề
  useEffect(() => {
    api
      .get<{ data: AttemptData }>(`/attempts/${id}`)
      .then((res) => {
        if (res.data.status !== 'in_progress') return navigate(`/results/${id}`, { replace: true })
        const backup = JSON.parse(localStorage.getItem(backupKey) ?? '{}')
        setData(res.data)
        setAnswers({ ...res.data.answers, ...backup })
        dirty.current = backup
        setRemaining(res.data.remainingSeconds)
      })
      .catch((e) => {
        toast.error(e.message)
        navigate('/my-exams')
      })
  }, [id, navigate, backupKey])

  const flush = useCallback(async () => {
    const pending = dirty.current
    if (!Object.keys(pending).length) return
    dirty.current = {}
    try {
      const res = await api.put<{ data: { savedAt: string; remainingSeconds: number } }>(`/attempts/${id}/answers`, { answers: pending })
      setSavedAt(res.data.savedAt)
      setRemaining(res.data.remainingSeconds) // đồng bộ lại đồng hồ với server
      setOffline(false)
      localStorage.removeItem(backupKey)
    } catch {
      dirty.current = { ...pending, ...dirty.current }
      localStorage.setItem(backupKey, JSON.stringify(dirty.current))
      setOffline(true)
    }
  }, [id, backupKey])

  const submit = useCallback(async () => {
    if (submitting.current) return
    submitting.current = true
    try {
      await api.post(`/attempts/${id}/submit`, { answers: { ...dirty.current } })
      localStorage.removeItem(backupKey)
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {})
      toast.success('Đã nộp bài')
      navigate(`/results/${id}`, { replace: true })
    } catch (e) {
      submitting.current = false
      toast.error((e as Error).message)
    }
  }, [id, navigate, backupKey])

  // Đồng hồ đếm ngược + tự nộp khi hết giờ (server cũng tự nộp nếu trình duyệt bị tắt)
  useEffect(() => {
    if (!data) return
    const timer = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(timer)
          submit()
          return 0
        }
        return r - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [data, submit])

  // Tự lưu định kỳ
  useEffect(() => {
    const timer = setInterval(flush, 15_000)
    return () => clearInterval(timer)
  }, [flush])

  // Gộp các thay đổi liên tiếp rồi lưu sau 1,5 giây
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined)
  const setAnswer = (questionId: number, value: string[]) => {
    setAnswers((a) => ({ ...a, [questionId]: value }))
    dirty.current[questionId] = value
    clearTimeout(debounce.current)
    debounce.current = setTimeout(flush, 1500)
  }

  // Giám sát
  useEffect(() => {
    const log = (type: string) => api.post(`/attempts/${id}/events`, { type }).catch(() => {})
    const onVisibility = () => document.visibilityState === 'hidden' && log('tab_hidden')
    const onFullscreen = () => !document.fullscreenElement && log('fullscreen_exit')
    const onCopy = () => log('copy')
    const onPaste = () => log('paste')
    const onOnline = () => { log('reconnect'); flush() }
    document.addEventListener('visibilitychange', onVisibility)
    document.addEventListener('fullscreenchange', onFullscreen)
    document.addEventListener('copy', onCopy)
    document.addEventListener('paste', onPaste)
    window.addEventListener('online', onOnline)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      document.removeEventListener('fullscreenchange', onFullscreen)
      document.removeEventListener('copy', onCopy)
      document.removeEventListener('paste', onPaste)
      window.removeEventListener('online', onOnline)
    }
  }, [id, flush])

  if (!data)
    return (
      <div className="mx-auto grid max-w-6xl gap-6 p-6 lg:grid-cols-[1fr_260px]" aria-label="Đang tải đề">
        <Skeleton className="h-96" />
        <Skeleton className="h-64" />
      </div>
    )

  const q = data.questions[current]
  const value = answers[q.questionId] ?? []
  const answeredCount = data.questions.filter((x) => (answers[x.questionId] ?? []).some((v) => v.trim())).length

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-10 flex items-center gap-4 border-b bg-background px-6 py-3">
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{data.title}</div>
          <div className="text-xs text-muted-foreground">
            Đã trả lời {answeredCount}/{data.questions.length}
            {savedAt && ` · Đã lưu ${new Date(savedAt).toLocaleTimeString('vi-VN')}`}
          </div>
        </div>
        {offline && <Badge variant="warning"><WifiOff /> Mất kết nối — đang lưu tạm trên máy</Badge>}
        <Button size="sm" variant="ghost" onClick={() => document.documentElement.requestFullscreen().catch(() => {})}><Maximize /> Toàn màn hình</Button>
        <div className={cn('flex items-center gap-2 rounded-md px-3 py-1.5 font-mono text-lg font-semibold', remaining < 300 ? 'bg-destructive/10 text-destructive' : 'bg-accent')}>
          <Clock className="size-4" /> {formatClock(remaining)}
        </div>
        <Button onClick={() => setConfirm(true)}><CheckCircle2 /> Nộp bài</Button>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 p-6 lg:grid-cols-[1fr_260px]">
        <Card>
          <CardContent className="space-y-5">
            <div className="flex items-center gap-2">
              <span className="text-lg font-semibold">Câu {q.index}</span>
              <Badge variant="secondary">{QUESTION_TYPE_LABEL[q.type]}</Badge>
              <span className="text-sm text-muted-foreground">{q.points} điểm</span>
              <Button
                size="sm"
                variant={flagged.has(q.index) ? 'secondary' : 'ghost'}
                className="ml-auto"
                onClick={() => { const f = new Set(flagged); if (f.has(q.index)) f.delete(q.index); else f.add(q.index); setFlagged(f) }}
              >
                <Flag /> {flagged.has(q.index) ? 'Bỏ đánh dấu' : 'Đánh dấu xem lại'}
              </Button>
            </div>
            <p className="text-base whitespace-pre-line select-none">{q.content}</p>

            {(q.type === 'single' || q.type === 'true_false') && (
              <RadioGroup value={value[0] ?? ''} onValueChange={(v) => setAnswer(q.questionId, [v])} className="gap-2">
                {q.options.map((o) => (
                  <Label
                    key={o.id}
                    htmlFor={`opt-${q.questionId}-${o.id}`}
                    className={cn('cursor-pointer gap-3 rounded-md border p-3 font-normal leading-normal transition-colors hover:bg-accent', value[0] === o.id && 'border-primary bg-accent')}
                  >
                    <RadioGroupItem id={`opt-${q.questionId}-${o.id}`} value={o.id} />
                    <span className="font-medium">{o.id}.</span> {o.text}
                  </Label>
                ))}
              </RadioGroup>
            )}
            {q.type === 'multiple' && (
              <div className="grid gap-2">
                <p className="text-xs text-muted-foreground">Chọn tất cả đáp án đúng</p>
                {q.options.map((o) => (
                  <Label key={o.id} className={cn('cursor-pointer gap-3 rounded-md border p-3 font-normal leading-normal hover:bg-accent', value.includes(o.id) && 'border-primary bg-accent')}>
                    <Checkbox checked={value.includes(o.id)} onCheckedChange={(v) => setAnswer(q.questionId, v ? [...value, o.id] : value.filter((x) => x !== o.id))} />
                    <span className="font-medium">{o.id}.</span> {o.text}
                  </Label>
                ))}
              </div>
            )}
            {q.type === 'short' && <Input value={value[0] ?? ''} onChange={(e) => setAnswer(q.questionId, [e.target.value])} placeholder="Nhập câu trả lời" />}
            {q.type === 'essay' && <Textarea rows={10} value={value[0] ?? ''} onChange={(e) => setAnswer(q.questionId, [e.target.value])} placeholder="Trình bày câu trả lời" />}

            <Separator />
            <div className="flex justify-between">
              <Button variant="outline" disabled={current === 0} onClick={() => setCurrent(current - 1)}>Câu trước</Button>
              <Button variant="outline" disabled={current === data.questions.length - 1} onClick={() => setCurrent(current + 1)}>Câu sau</Button>
            </div>
          </CardContent>
        </Card>

        <Card className="h-fit lg:sticky lg:top-20">
          <CardContent>
            <div className="mb-3 text-sm font-medium">Danh sách câu</div>
            <div className="grid grid-cols-5 gap-2">
              {data.questions.map((x, i) => {
                const done = (answers[x.questionId] ?? []).some((v) => v.trim())
                return (
                  <Button
                    key={x.questionId}
                    size="sm"
                    variant={done ? 'default' : 'outline'}
                    aria-current={i === current ? 'step' : undefined}
                    onClick={() => setCurrent(i)}
                    className={cn('relative h-9', i === current && 'ring-2 ring-ring ring-offset-1')}
                  >
                    {x.index}
                    {flagged.has(x.index) && <Flag className="absolute -top-1 -right-1 size-3 fill-warning text-warning" />}
                  </Button>
                )
              })}
            </div>
            <div className="mt-4 space-y-1 text-xs text-muted-foreground">
              <div className="flex items-center gap-2"><span className="size-3 rounded-sm bg-primary" /> Đã trả lời</div>
              <div className="flex items-center gap-2"><Flag className="size-3 fill-warning text-warning" /> Đánh dấu xem lại</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nộp bài?</DialogTitle>
            <DialogDescription>
              Bạn đã trả lời {answeredCount}/{data.questions.length} câu.
              {answeredCount < data.questions.length && ` Còn ${data.questions.length - answeredCount} câu chưa làm.`}
              {flagged.size > 0 && ` Có ${flagged.size} câu đang đánh dấu xem lại.`} Sau khi nộp không thể sửa.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>Làm tiếp</Button>
            <Button onClick={submit}>Nộp bài</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
