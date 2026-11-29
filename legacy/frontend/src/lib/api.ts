const BASE = import.meta.env.VITE_API_BASE_URL || '' // same-origin via nginx/vite proxy

export class ApiError extends Error {
  status: number
  errors?: Record<string, string[]>

  constructor(status: number, message: string, errors?: Record<string, string[]>) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

let token: string | null = localStorage.getItem('token')

export function setToken(t: string | null) {
  token = t
  if (t) localStorage.setItem('token', t)
  else localStorage.removeItem('token')
}

export function getToken() { return token }

type Body = BodyInit | Record<string, unknown> | null | undefined

async function request<T>(path: string, options: RequestInit = {}, body?: Body): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers as Record<string, string>),
  }
  if (token) headers.Authorization = `Bearer ${token}`
  let payload = body
  if (payload && typeof payload !== 'string' && !(payload instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(payload)
  }

  const res = await fetch(`${BASE}${path}`, { ...options, headers, body: payload ?? undefined })

  if (res.status === 401 && token) {
    setToken(null)
    window.location.href = '/login'
    throw new ApiError(401, 'unauthenticated')
  }

  const json = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw new ApiError(res.status, json.message || `HTTP ${res.status}`, json.errors)
  }
  return json as T
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: Record<string, unknown> | FormData) => request<T>(path, { method: 'POST' }, body),
  put: <T>(path: string, body?: Record<string, unknown> | FormData) => request<T>(path, { method: 'PUT' }, body),
  del: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  upload: <T>(path: string, form: FormData) =>
    request<T>(path, { method: 'POST' }, form), // multipart; Content-Type set by browser
}
