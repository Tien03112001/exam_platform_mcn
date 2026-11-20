import { Badge } from '@/components/ui/badge'

const MAP: Record<string, { label: string; variant: 'default' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' }> = {
  ready: { label: 'Sẵn sàng', variant: 'success' },
  draft: { label: 'Nháp', variant: 'secondary' },
  archived: { label: 'Lưu trữ', variant: 'outline' },
  published: { label: 'Đã phát hành', variant: 'success' },
  processing: { label: 'Đang xử lý', variant: 'warning' },
  uploading: { label: 'Đang tải lên', variant: 'warning' },
  failed: { label: 'Lỗi', variant: 'destructive' },
  open: { label: 'Đang mở', variant: 'success' },
  upcoming: { label: 'Sắp mở', variant: 'secondary' },
  closed: { label: 'Đã đóng', variant: 'outline' },
  in_progress: { label: 'Đang làm', variant: 'warning' },
  submitted: { label: 'Chờ chấm', variant: 'secondary' },
  graded: { label: 'Đã chấm', variant: 'success' },
}

export function StatusBadge({ status }: { status: string }) {
  const item = MAP[status] ?? { label: status, variant: 'outline' as const }
  return <Badge variant={item.variant}>{item.label}</Badge>
}
