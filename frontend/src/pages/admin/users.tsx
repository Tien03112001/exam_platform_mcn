import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Plus, Upload } from 'lucide-react'
import { api } from '@/lib/api'
import { ROLE_LABEL, type Paginated, type Role, type User } from '@/lib/types'
import { PageHeader, Field } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SELECT_ANY, fromSelectValue, toSelectValue } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

export default function UsersPage() {
  const qc = useQueryClient()
  const [q, setQ] = useState('')
  const [role, setRole] = useState('')
  const [page, setPage] = useState(1)
  const [openCreate, setOpenCreate] = useState(false)
  const [openBulk, setOpenBulk] = useState(false)

  const { data } = useQuery({
    queryKey: ['users', q, role, page],
    queryFn: () => api.get<Paginated<User>>(`/users?q=${encodeURIComponent(q)}&role=${role}&page=${page}`),
  })

  const toggle = useMutation({
    mutationFn: (u: User) => api.patch(`/users/${u.id}`, { isActive: !u.isActive }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })

  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Người dùng' }]}
        title="Người dùng"
        description="Admin tạo tài khoản và phân vai trò"
        actions={
          <>
            <Button variant="outline" onClick={() => setOpenBulk(true)}><Upload /> Thêm hàng loạt</Button>
            <Button onClick={() => setOpenCreate(true)}><Plus /> Thêm người dùng</Button>
          </>
        }
      />
      <Card>
        <CardContent>
          <div className="mb-4 flex gap-2">
            <Input placeholder="Tìm theo tên hoặc email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} className="max-w-xs" />
            <div className="w-44">
              <Select value={toSelectValue(role)} onValueChange={(v) => setRole(fromSelectValue(v))}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={SELECT_ANY}>Tất cả vai trò</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="teacher">Người ra đề</SelectItem>
                  <SelectItem value="student">Học viên</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Họ tên</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Vai trò</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.data.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.fullName}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell><Badge variant="secondary">{ROLE_LABEL[u.role]}</Badge></TableCell>
                  <TableCell>{u.isActive ? <Badge variant="success">Hoạt động</Badge> : <Badge variant="outline">Đã khóa</Badge>}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="ghost" onClick={() => toggle.mutate(u)}>{u.isActive ? 'Khóa' : 'Mở khóa'}</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {data && data.meta.lastPage > 1 && (
            <div className="mt-4 flex items-center justify-end gap-2 text-sm">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button>
              <span>Trang {page}/{data.meta.lastPage}</span>
              <Button size="sm" variant="outline" disabled={page >= data.meta.lastPage} onClick={() => setPage(page + 1)}>Sau</Button>
            </div>
          )}
        </CardContent>
      </Card>
      <CreateUserDialog open={openCreate} onOpenChange={setOpenCreate} />
      <BulkDialog open={openBulk} onOpenChange={setOpenBulk} />
    </div>
  )
}

function CreateUserDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const qc = useQueryClient()
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'student' as Role })
  const create = useMutation({
    mutationFn: () => api.post('/users', form),
    onSuccess: () => {
      toast.success('Đã tạo người dùng')
      qc.invalidateQueries({ queryKey: ['users'] })
      onOpenChange(false)
      setForm({ fullName: '', email: '', password: '', role: 'student' })
    },
    onError: (e) => toast.error(e.message),
  })
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Thêm người dùng</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <Field label="Họ tên"><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></Field>
          <Field label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Mật khẩu" hint="Tối thiểu 8 ký tự"><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
          <Field label="Vai trò">
            <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as Role })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="student">Học viên</SelectItem>
                <SelectItem value="teacher">Người ra đề</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
        <DialogFooter><Button onClick={() => create.mutate()} disabled={create.isPending}>Tạo</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Dán dữ liệu từ Excel (mỗi dòng: Họ tên <tab> Email <tab> Mật khẩu <tab> Vai trò) */
function BulkDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const qc = useQueryClient()
  const [text, setText] = useState('')
  const roleOf = (v: string): Role => (/admin/i.test(v) ? 'admin' : /teacher|ra đề|giáo viên/i.test(v) ? 'teacher' : 'student')
  const rows = text
    .split('\n')
    .map((l) => l.split(/\t|,|;/).map((x) => x.trim()))
    .filter((c) => c.length >= 3 && c[1]?.includes('@'))
    .map((c) => ({ fullName: c[0], email: c[1], password: c[2], role: roleOf(c[3] ?? '') }))
  const bulk = useMutation({
    mutationFn: () => api.post<{ data: { created: number; skipped: number } }>('/users/bulk', { users: rows }),
    onSuccess: (res) => {
      toast.success(`Đã tạo ${res.data.created}, bỏ qua ${res.data.skipped} email trùng`)
      qc.invalidateQueries({ queryKey: ['users'] })
      onOpenChange(false)
      setText('')
    },
    onError: (e) => toast.error(e.message),
  })
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Thêm người dùng hàng loạt</DialogTitle>
          <DialogDescription>Copy từ Excel và dán vào đây. Cột: Họ tên | Email | Mật khẩu | Vai trò (học viên / người ra đề / admin)</DialogDescription>
        </DialogHeader>
        <Textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder={'Nguyễn Văn A\ta@example.com\tMatKhau@123\thọc viên'} />
        <p className="text-sm text-muted-foreground">Nhận diện được {rows.length} dòng hợp lệ.</p>
        <DialogFooter><Button disabled={!rows.length || bulk.isPending} onClick={() => bulk.mutate()}>Tạo {rows.length} tài khoản</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
