import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Plus, UsersRound } from 'lucide-react'
import { api } from '@/lib/api'
import type { Group } from '@/lib/types'
import { useAuth } from '@/hooks/use-auth'
import { EmptyState, Field, PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export default function GroupsPage() {
  const { user } = useAuth()
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', description: '' })
  const { data } = useQuery({ queryKey: ['groups'], queryFn: () => api.get<{ data: Group[] }>('/groups') })
  const create = useMutation({
    mutationFn: () => api.post('/groups', form),
    onSuccess: () => {
      toast.success('Đã tạo nhóm')
      qc.invalidateQueries({ queryKey: ['groups'] })
      setOpen(false)
      setForm({ name: '', description: '' })
    },
    onError: (e) => toast.error(e.message),
  })

  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Nhóm / Lớp' }]}
        title="Nhóm / Lớp"
        description={user?.role === 'admin' ? 'Tạo nhóm, phân công Người ra đề và thêm học viên' : 'Các nhóm bạn tham gia'}
        actions={user?.role === 'admin' && <Button onClick={() => setOpen(true)}><Plus /> Tạo nhóm</Button>}
      />
      {data?.data.length === 0 && <EmptyState>Chưa có nhóm nào.</EmptyState>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data?.data.map((g) => (
          <Link key={g.id} to={`/groups/${g.id}`}>
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><UsersRound className="size-4 text-primary" /> {g.name}</CardTitle>
                <CardDescription>{g.description ?? '—'}</CardDescription>
                <div className="flex gap-2 pt-2">
                  <Badge variant="secondary">{g.studentCount} học viên</Badge>
                  {g.canManage && <Badge variant="success">Bạn quản lý</Badge>}
                </div>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Tạo nhóm / lớp</DialogTitle></DialogHeader>
          <Field label="Tên nhóm"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Mô tả"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <DialogFooter><Button disabled={!form.name || create.isPending} onClick={() => create.mutate()}>Tạo</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
