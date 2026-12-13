import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'

/** Một mục breadcrumb: có `to` là liên kết, mục cuối (trang hiện tại) không cần `to` */
export interface Crumb {
  label: string
  to?: string
}

export function PageHeader({
  title,
  description,
  actions,
  breadcrumbs,
  backTo,
}: {
  title: string
  description?: string
  actions?: ReactNode
  /** Các mục sau "Tổng quan"; mục cuối là trang hiện tại */
  breadcrumbs?: Crumb[]
  /** Hiện nút quay lại trỏ tới đường dẫn này */
  backTo?: string
}) {
  const crumbs: Crumb[] = [{ label: 'Tổng quan', to: '/' }, ...(breadcrumbs ?? [])]
  return (
    <div className="mb-6 space-y-3">
      {breadcrumbs && (
        <Breadcrumb>
          <BreadcrumbList>
            {crumbs.map((c, i) => (
              <Fragment key={`${c.label}-${i}`}>
                {i > 0 && <BreadcrumbSeparator />}
                <BreadcrumbItem>
                  {c.to && i < crumbs.length - 1 ? (
                    <BreadcrumbLink asChild><Link to={c.to}>{c.label}</Link></BreadcrumbLink>
                  ) : (
                    <BreadcrumbPage className="max-w-80 truncate">{c.label}</BreadcrumbPage>
                  )}
                </BreadcrumbItem>
              </Fragment>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-2">
          {backTo && (
            <Button asChild variant="outline" size="icon" className="mt-0.5 shrink-0" aria-label="Quay lại">
              <Link to={backTo}><ArrowLeft /></Link>
            </Button>
          )}
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">{children}</div>
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
