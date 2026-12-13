import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import { api } from '@/lib/api'
import { DIFFICULTY_LABEL, QUESTION_TYPE_LABEL, type DocumentItem, type Question, type QuestionType } from '@/lib/types'
import { Field } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SELECT_ANY, toSelectValue } from '@/lib/utils'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

const LETTERS = 'ABCDEFGH'
type Draft = Omit<Question, 'id' | 'version' | 'ownerId' | 'owner'>

const EMPTY: Draft = {
  type: 'single',
  content: '',
  options: [
    { id: 'A', text: '' },
    { id: 'B', text: '' },
    { id: 'C', text: '' },
    { id: 'D', text: '' },
  ],
  correctAnswers: [],
  explanation: '',
  difficulty: 'medium',
  tags: [],
  defaultPoints: 1,
  status: 'ready',
  sourceDocumentId: null,
  sourceRef: '',
}

export function QuestionFormDialog({ question, onClose }: { question: Question | null; onClose: () => void }) {
  const qc = useQueryClient()
  const [form, setForm] = useState<Draft>(question ? { ...question } : EMPTY)
  const [tagText, setTagText] = useState((question?.tags ?? []).join(', '))
  const docs = useQuery({ queryKey: ['documents', 'mine', ''], queryFn: () => api.get<{ data: DocumentItem[] }>('/documents?scope=mine') })

  const setType = (type: QuestionType) => {
    let options = form.options
    if (type === 'true_false') options = [{ id: 'A', text: 'Đúng' }, { id: 'B', text: 'Sai' }]
    else if (type === 'short' || type === 'essay') options = []
    else if (!options.length || form.type === 'true_false') options = EMPTY.options
    setForm({ ...form, type, options, correctAnswers: [] })
  }

  const toggleCorrect = (id: string) => {
    if (form.type === 'multiple') {
      setForm({ ...form, correctAnswers: form.correctAnswers.includes(id) ? form.correctAnswers.filter((x) => x !== id) : [...form.correctAnswers, id] })
    } else setForm({ ...form, correctAnswers: [id] })
  }

  const save = useMutation({
    mutationFn: () => {
      const body = {
        ...form,
        options: form.options.filter((o) => o.text.trim()),
        tags: tagText.split(',').map((t) => t.trim()).filter(Boolean),
        explanation: form.explanation || null,
        sourceRef: form.sourceRef || null,
      }
      return question ? api.put(`/questions/${question.id}`, body) : api.post('/questions', body)
    },
    onSuccess: () => {
      toast.success('Đã lưu câu hỏi')
      qc.invalidateQueries({ queryKey: ['questions'] })
      onClose()
    },
    onError: (e) => toast.error(e.message),
  })

  const hasOptions = ['single', 'multiple', 'true_false'].includes(form.type)

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader><DialogTitle>{question ? `Sửa câu hỏi #${question.id}` : 'Thêm câu hỏi'}</DialogTitle></DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-3 md:grid-cols-4">
            <Field label="Loại câu">
              <Select value={form.type} onValueChange={(v) => setType(v as QuestionType)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(QUESTION_TYPE_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Mức độ">
              <Select value={form.difficulty} onValueChange={(v) => setForm({ ...form, difficulty: v as Draft['difficulty'] })}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(DIFFICULTY_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Điểm mặc định"><Input type="number" min={0.25} step={0.25} value={form.defaultPoints} onChange={(e) => setForm({ ...form, defaultPoints: Number(e.target.value) })} /></Field>
            <Field label="Trạng thái">
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as Draft['status'] })}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Nháp</SelectItem>
                  <SelectItem value="ready">Sẵn sàng</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="Nội dung câu hỏi"><Textarea rows={3} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></Field>

          {hasOptions && (
            <div className="grid gap-2">
              <div className="text-sm font-medium">Phương án <span className="font-normal text-muted-foreground">(tích vào đáp án đúng)</span></div>
              {form.options.map((o, i) => (
                <div key={o.id} className="flex items-center gap-2">
                  <Checkbox checked={form.correctAnswers.includes(o.id)} onCheckedChange={() => toggleCorrect(o.id)} />
                  <span className="w-5 text-sm font-semibold">{o.id}.</span>
                  <Input
                    value={o.text}
                    disabled={form.type === 'true_false'}
                    onChange={(e) => setForm({ ...form, options: form.options.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })}
                  />
                  {form.type !== 'true_false' && form.options.length > 2 && (
                    <Button size="icon" variant="ghost" onClick={() => setForm({ ...form, options: form.options.filter((_, j) => j !== i), correctAnswers: form.correctAnswers.filter((c) => c !== o.id) })}>
                      <Trash2 />
                    </Button>
                  )}
                </div>
              ))}
              {form.type !== 'true_false' && form.options.length < 8 && (
                <Button variant="outline" size="sm" className="w-fit" onClick={() => setForm({ ...form, options: [...form.options, { id: LETTERS[form.options.length], text: '' }] })}>
                  <Plus /> Thêm phương án
                </Button>
              )}
            </div>
          )}
          {form.type === 'short' && (
            <Field label="Đáp án chấp nhận" hint="Nhiều đáp án cách nhau bởi dấu |, không phân biệt hoa thường">
              <Input value={form.correctAnswers.join(' | ')} onChange={(e) => setForm({ ...form, correctAnswers: e.target.value.split('|').map((x) => x.trim()).filter(Boolean) })} />
            </Field>
          )}

          <Field label="Lời giải / giải thích"><Textarea value={form.explanation ?? ''} onChange={(e) => setForm({ ...form, explanation: e.target.value })} /></Field>
          <Field label="Tag" hint="Dùng để lập ma trận đề, ví dụ: chuong-1, mat-ma"><Input value={tagText} onChange={(e) => setTagText(e.target.value)} /></Field>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Tài liệu nguồn" hint="Học viên làm sai sẽ được gợi ý ôn lại tài liệu này">
              <Select value={toSelectValue(form.sourceDocumentId ?? '')} onValueChange={(v) => setForm({ ...form, sourceDocumentId: v === SELECT_ANY ? null : Number(v) })}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={SELECT_ANY}>— Không —</SelectItem>
                  {docs.data?.data.map((d) => <SelectItem key={d.id} value={String(d.id)}>{d.title}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Vị trí trong tài liệu"><Input placeholder="VD: Mục 2.1, trang 15" value={form.sourceRef ?? ''} onChange={(e) => setForm({ ...form, sourceRef: e.target.value })} /></Field>
          </div>
        </div>
        <DialogFooter><Button disabled={!form.content || save.isPending} onClick={() => save.mutate()}>Lưu</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
