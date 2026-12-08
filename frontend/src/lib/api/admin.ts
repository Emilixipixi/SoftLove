import { clearAdminSession, readAdminSession } from '../adminSession'
import { ApiError, apiRequest } from './client'
import type { components } from './schema'

type S = components['schemas']
export type AdminToken = S['TokenOut']
export type School = S['SchoolOut']
export type EventSummary = S['EventSummaryOut']
export type EventDetail = S['EventDetailOut']
export type EventCreated = S['EventCreatedOut']
// Los campos con valor por defecto en el backend son opcionales al crear.
export type EventCreate = Pick<S['EventCreate'], 'school_id' | 'name' | 'event_date'> & Partial<S['EventCreate']>
export type EventUpdate = S['EventUpdate']
export type AdminStats = S['AdminStatsOut']
export type LiveScreen = EventDetail['live_screen']
export type AdminEventStatus = S['StatusRequest']['status']

const enc = encodeURIComponent
const BASE = '/api/v1/admin'

type Method = 'GET' | 'POST' | 'PATCH'

/** Petición autenticada. Si la sesión venció, la cierra y el panel vuelve al login. */
async function call<T>(path: string, method: Method = 'GET', body?: unknown): Promise<T> {
  const session = readAdminSession()
  if (!session) {
    clearAdminSession()
    throw new ApiError(401, 'ADMIN_UNAUTHORIZED', 'Inicia sesión para continuar.')
  }
  try {
    return await apiRequest<T>(`${BASE}${path}`, {
      method,
      body,
      headers: { Authorization: `Bearer ${session.token}` },
    })
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) clearAdminSession()
    throw error
  }
}

/** Descarga un archivo protegido (QR) como Blob. */
async function blob(path: string): Promise<Blob> {
  const session = readAdminSession()
  const response = await fetch(`${BASE}${path}`, {
    headers: session ? { Authorization: `Bearer ${session.token}` } : {},
  })
  if (response.status === 401) clearAdminSession()
  if (!response.ok) throw new ApiError(response.status, 'DOWNLOAD_FAILED', 'No se pudo descargar el archivo.')
  return response.blob()
}

export const adminApi = {
  login: (username: string, password: string) =>
    apiRequest<AdminToken>(`${BASE}/auth/login`, { method: 'POST', body: { username, password } }),

  schools: () => call<School[]>('/schools'),
  createSchool: (name: string, city: string | null) => call<School>('/schools', 'POST', { name, city }),

  events: () => call<EventSummary[]>('/events'),
  createEvent: (data: EventCreate) => call<EventCreated>('/events', 'POST', data),
  event: (id: string) => call<EventDetail>(`/events/${enc(id)}`),
  updateEvent: (id: string, data: EventUpdate) => call<EventDetail>(`/events/${enc(id)}`, 'PATCH', data),
  setStatus: (id: string, status: AdminEventStatus) =>
    call<EventDetail>(`/events/${enc(id)}/status`, 'POST', { status }),
  setScreen: (id: string, screen: LiveScreen) => call<EventDetail>(`/events/${enc(id)}/live`, 'POST', { screen }),
  setActiveQuestion: (id: string, questionId: string | null) =>
    call<EventDetail>(
      `/events/${enc(id)}/live`,
      'POST',
      questionId ? { active_question_id: questionId } : { clear_active_question: true },
    ),
  setDemo: (id: string, enabled: boolean) => call<EventDetail>(`/events/${enc(id)}/demo`, 'POST', { enabled }),
  resetDemo: (id: string) => call<EventDetail>(`/events/${enc(id)}/demo/reset`, 'POST'),
  newLiveLink: (id: string) => call<S['LiveLinkOut']>(`/events/${enc(id)}/live-link`, 'POST'),
  newCode: (id: string) => call<S['CodeOut']>(`/events/${enc(id)}/code`, 'POST'),
  stats: (id: string) => call<AdminStats>(`/events/${enc(id)}/stats`),
  deleteData: (id: string, confirmCode: string) =>
    call<S['DeleteDataOut']>(`/events/${enc(id)}/delete-data`, 'POST', { confirm_code: confirmCode }),
  qr: (id: string, format: 'png' | 'svg') => blob(`/events/${enc(id)}/qr.${format}`),
}
