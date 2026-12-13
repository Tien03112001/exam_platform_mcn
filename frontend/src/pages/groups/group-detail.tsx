import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Trash2, UserPlus } from 'lucide-react'
import { api } from '@/lib/api'
import type { Group, Paginated, User } from '@/lib/types'
import { useAuth } from '@/hooks/use-auth'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Label } from '@/components/ui/label'

export default function GroupDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const qc = useQueryClient()
  const [adding, setAdding] = useState<null | 'student' | 'teacher'>(null)
  const { data } = useQuery({ queryKey: ['group', id], queryFn: () => api.get<{ data: Group }>(`/groups/${id}`) })
  const group = data?.data

  const remove = useMutation({
    mutationFn: (userId: number) => api.delete(`/groups/${id}/members/${userId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['group', id] }),
  })

  if (!group) return null
  const teachers = group.members?.filter((m) => m.memberRole === 'teacher') ?? []
  const students = group.members?.filter((m) => m.memberRole === 'student') ?? []

  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Nhóm / Lớp', to: '/groups' }, { label: group.name }]} backTo="/groups"
        title={group.name}
        description={group.description ?? undefined}
        actions={
          group.canManage && (
            <>
              {user?.role === 'admin' && <Button variant="outline" onClick={() => setAdding('teacher')}><UserPlus /> Phân công Người ra đề</Button>}
              <Button onClick={() => setAdding('student')}><UserPlus /> Thêm học viên</Button>
            </>
          )
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>Người ra đề phụ trách</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {teachers.length === 0 && <p className="text-sm text-muted-foreground">Chưa phân công.</p>}
            {teachers.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-md border p-2 text-sm">
                <div><div className="font-medium">{t.fullName}</div><div className="text-xs text-muted-foreground">{t.email}</div></div>
                {user?.role === 'admin' && <Button size="icon" variant="ghost" onClick={() => remove.mutate(t.id)}><Trash2 /></Button>}
              </div>
            ))}
          </CardContent>
        </Card>
        {group.canManage && (
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Học viên ({students.length})</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Họ tên</TableHead><TableHead>Email</TableHead><TableHead /></TableRow></TableHeader>
                <TableBody>
                  {students.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>{s.fullName}</TableCell>
                      <TableCell>{s.email}</TableCell>
                      <TableCell className="text-right"><Button size="icon" variant="ghost" onClick={() => remove.mutate(s.id)}><Trash2 /></Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
      {adding && (
        <AddMembersDialog
          groupId={Number(id)}
          role={adding}
          existing={new Set(group.members?.map((m) => m.id))}
          onClose={() => setAdding(null)}
        />
      )}
    </div>
  )
}

function AddMembersDialog({ groupId, role, existing, onClose }: { groupId: number; role: 'student' | 'teacher'; existing: Set<number>; onClose: () => void }) {
  const qc = useQueryClient()
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState<number[]>([])
  const { data } = useQuery({
    queryKey: ['users-pick', role, q],
    queryFn: () => api.get<Paginated<User>>(`/users?role=${role}&perPage=50&q=${encodeURIComponent(q)}`),
  })
  const add = useMutation({
    mutationFn: () => api.post(`/groups/${groupId}/members`, { members: selected.map((userId) => ({ userId, memberRole: role })) }),
    onSuccess: () => {
      toast.success('Đã thêm thành viên')
      qc.invalidateQueries({ queryKey: ['group', String(groupId)] })
      onClose()
    },
    onError: (e) => toast.error(e.message),
  })
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{role === 'teacher' ? 'Phân công Người ra đề' : 'Thêm học viên'}</DialogTitle></DialogHeader>
        <Input placeholder="Tìm theo tên hoặc email" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="max-h-80 space-y-1 overflow-y-auto">
          {data?.data.filter((u) => !existing.has(u.id)).map((u) => (
            <Label key={u.id} className="cursor-pointer gap-3 rounded-md p-2 font-normal leading-normal hover:bg-accent">
              <Checkbox
                checked={selected.includes(u.id)}
                onCheckedChange={(v) => setSelected(v ? [...selected, u.id] : selected.filter((x) => x !== u.id))}
              />
              <div className="text-sm"><div>{u.fullName}</div><div className="text-xs text-muted-foreground">{u.email}</div></div>
              {!u.isActive && <Badge variant="outline">Đã khóa</Badge>}
            </Label>
          ))}
        </div>
        <DialogFooter><Button disabled={!selected.length || add.isPending} onClick={() => add.mutate()}>Thêm {selected.length}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
