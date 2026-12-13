import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { BookOpen, ClipboardList, FileQuestion, GraduationCap, LayoutDashboard, LogOut, NotebookPen, Users, UsersRound } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { ROLE_LABEL, type Role } from '@/lib/types'

const NAV: { to: string; label: string; icon: typeof BookOpen; roles: Role[] }[] = [
  { to: '/', label: 'Tổng quan', icon: LayoutDashboard, roles: ['admin', 'teacher', 'student'] },
  { to: '/users', label: 'Người dùng', icon: Users, roles: ['admin'] },
  { to: '/groups', label: 'Nhóm / Lớp', icon: UsersRound, roles: ['admin', 'teacher', 'student'] },
  { to: '/documents', label: 'Học liệu', icon: BookOpen, roles: ['admin', 'teacher', 'student'] },
  { to: '/questions', label: 'Ngân hàng câu hỏi', icon: FileQuestion, roles: ['admin', 'teacher'] },
  { to: '/exams', label: 'Đề thi', icon: NotebookPen, roles: ['admin', 'teacher'] },
  { to: '/sessions', label: 'Kỳ thi', icon: ClipboardList, roles: ['admin', 'teacher'] },
  { to: '/my-exams', label: 'Bài thi của tôi', icon: GraduationCap, roles: ['student'] },
]

export default function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  if (!user) return null

  return (
    <div className="flex min-h-screen bg-muted/30">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r bg-background">
        <div className="flex items-center gap-2 px-5 py-4">
          <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <GraduationCap className="size-4" />
          </div>
          <div>
            <div className="text-sm font-semibold">Exam Platform</div>
            <div className="text-xs text-muted-foreground">Thi trực tuyến & Học liệu</div>
          </div>
        </div>
        <Separator />
        <nav className="flex-1 space-y-1 p-3">
          {NAV.filter((n) => n.roles.includes(user.role)).map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
                  isActive && 'bg-accent font-medium text-foreground'
                )
              }
            >
              <n.icon className="size-4" />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <Separator />
        <div className="p-3">
          <div className="mb-2 px-2">
            <div className="truncate text-sm font-medium">{user.fullName ?? user.email}</div>
            <div className="text-xs text-muted-foreground">{ROLE_LABEL[user.role]}</div>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start"
            onClick={async () => {
              await logout()
              navigate('/login')
            }}
          >
            <LogOut /> Đăng xuất
          </Button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  )
}
