/**
 * Client gọi API backend (AdonisJS). Token lưu ở localStorage.
 * Mọi response dạng { data: ... } (hoặc { meta, data } khi phân trang).
 */
const BASE = import.meta.env.VITE_API_URL ?? '/api/v1'
const TOKEN_KEY = 'exam_token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export class ApiError extends Error {
  status: number
  details: unknown
  constructor(status: number, message: string, details?: unknown) {
    super(message)
    this.status = status
    this.details = details
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const token = tokenStore.get()
  if (token) headers.Authorization = `Bearer ${token}`
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  })
  if (res.status === 204) return undefined as T
  const text = await res.text()
  const json = text ? JSON.parse(text) : undefined
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/login')) {
      tokenStore.clear()
      window.location.href = '/login'
    }
    const message = json?.errors?.[0]?.message ?? json?.message ?? `Lỗi ${res.status}`
    throw new ApiError(res.status, message, json)
  }
  return json as T
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body ?? {}),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body ?? {}),
  delete: <T>(path: string) => request<T>('DELETE', path),
  /** Tải file CSV/nhị phân kèm token */
  async download(path: string, fileName: string) {
    const res = await fetch(`${BASE}${path}`, { headers: { Authorization: `Bearer ${tokenStore.get()}` } })
    if (!res.ok) throw new ApiError(res.status, 'Không tải được file')
    const url = URL.createObjectURL(await res.blob())
    const a = Object.assign(document.createElement('a'), { href: url, download: fileName })
    a.click()
    URL.revokeObjectURL(url)
  },
  baseUrl: BASE,
}

/** Upload thẳng lên S3/MinIO qua presigned URL, có tiến độ */
export function uploadToPresignedUrl(url: string, file: File, onProgress?: (pct: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100))
    xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error(`Upload lỗi ${xhr.status}`)))
    xhr.onerror = () => reject(new Error('Upload thất bại (kiểm tra CORS của MinIO)'))
    xhr.send(file)
  })
}
