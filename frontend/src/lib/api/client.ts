// Cliente HTTP mínimo con un único formato de error.
// El backend responde los errores como { error: { code, message, details } }.

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: Record<string, unknown>

  constructor(status: number, code: string, message: string, details: Record<string, unknown> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  headers?: Record<string, string>
  signal?: AbortSignal
  /** Cuerpo multipart (audio). El navegador pone el Content-Type con su boundary. */
  formData?: FormData
}

const NETWORK_MESSAGE = 'No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.'

function isErrorBody(
  value: unknown,
): value is { error: { code: string; message: string; details?: Record<string, unknown> } } {
  if (typeof value !== 'object' || value === null || !('error' in value)) return false
  const error = value.error
  return typeof error === 'object' && error !== null && 'code' in error && 'message' in error
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json', ...options.headers }
  const init: RequestInit = { method: options.method ?? 'GET', headers }
  if (options.signal) init.signal = options.signal
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(options.body)
  }
  if (options.formData) init.body = options.formData

  let response: Response
  try {
    response = await fetch(path, init)
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'AbortError') throw cause
    throw new ApiError(0, 'NETWORK_ERROR', NETWORK_MESSAGE)
  }

  if (response.status === 204) return undefined as T

  const data: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    if (isErrorBody(data)) {
      throw new ApiError(response.status, data.error.code, data.error.message, data.error.details ?? {})
    }
    // Sin el formato del backend y con 5xx: el servidor no respondió (caído o inalcanzable).
    if (response.status >= 500) {
      throw new ApiError(
        response.status,
        'SERVER_UNAVAILABLE',
        'El servidor de SoftLove no responde. Inténtalo en un momento.',
      )
    }
    throw new ApiError(response.status, 'UNKNOWN_ERROR', 'Algo salió mal. Inténtalo de nuevo.')
  }
  return data as T
}
