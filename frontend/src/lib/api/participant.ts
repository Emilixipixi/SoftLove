import { apiRequest } from './client'
import type {
  Activity,
  Attempt,
  Duo,
  GroupStats,
  JoinResponse,
  ParticipantStatus,
  Profile,
  PublicEvent,
  Turn,
  TurnRequest,
} from './types'

const enc = encodeURIComponent

function auth(token: string): Record<string, string> {
  return { 'X-Participant-Token': token }
}

export const participantApi = {
  getEvent: (code: string) => apiRequest<PublicEvent>(`/api/v1/public/events/${enc(code)}`),

  join: (code: string) =>
    apiRequest<JoinResponse>(`/api/v1/public/events/${enc(code)}/participants`, {
      method: 'POST',
      body: { consent: true },
    }),

  getStatus: (token: string) =>
    apiRequest<ParticipantStatus>('/api/v1/participant/status', { headers: auth(token) }),

  getActivity: (token: string) =>
    apiRequest<Activity>('/api/v1/participant/activity', { headers: auth(token) }),

  startAttempt: (token: string) =>
    apiRequest<Attempt>('/api/v1/participant/attempts', { method: 'POST', headers: auth(token) }),

  answer: (token: string, attemptId: string, questionId: string, optionId: string) =>
    apiRequest<undefined>(
      `/api/v1/participant/attempts/${enc(attemptId)}/responses/${enc(questionId)}`,
      { method: 'PUT', headers: auth(token), body: { option_id: optionId } },
    ),

  complete: (token: string, attemptId: string) =>
    apiRequest<Profile>(`/api/v1/participant/attempts/${enc(attemptId)}/complete`, {
      method: 'POST',
      headers: auth(token),
    }),

  getResult: (token: string) =>
    apiRequest<Profile>('/api/v1/participant/result', { headers: auth(token) }),

  /** Turno de voz con texto ya transcrito por el navegador. El texto no se guarda. */
  turn: (token: string, attemptId: string, body: TurnRequest) =>
    apiRequest<Turn>(`/api/v1/participant/attempts/${enc(attemptId)}/turns`, {
      method: 'POST',
      headers: auth(token),
      body,
    }),

  /** Turno de voz con audio: lo transcribe el backend y lo descarta. */
  turnAudio: (token: string, attemptId: string, questionId: string, audio: Blob, retry: boolean) => {
    const form = new FormData()
    form.append('question_id', questionId)
    form.append('retry', String(retry))
    form.append('audio', audio, 'turno')
    return apiRequest<Turn>(`/api/v1/participant/attempts/${enc(attemptId)}/turns/audio`, {
      method: 'POST',
      headers: auth(token),
      formData: form,
    })
  },

  // Modo Dúo: solo entre dos dispositivos que comparten un código en persona.
  createDuo: (token: string) =>
    apiRequest<Duo>('/api/v1/participant/duo', { method: 'POST', headers: auth(token) }),

  joinDuo: (token: string, code: string) =>
    apiRequest<Duo>('/api/v1/participant/duo/join', { method: 'POST', headers: auth(token), body: { code } }),

  getDuo: (token: string, duoId: string) =>
    apiRequest<Duo>(`/api/v1/participant/duo/${enc(duoId)}`, { headers: auth(token) }),

  confirmDuo: (token: string, duoId: string) =>
    apiRequest<Duo>(`/api/v1/participant/duo/${enc(duoId)}/confirm`, { method: 'POST', headers: auth(token) }),

  cancelDuo: (token: string, duoId: string) =>
    apiRequest<Duo>(`/api/v1/participant/duo/${enc(duoId)}/cancel`, { method: 'POST', headers: auth(token) }),

  getGroupStats: (token: string) =>
    apiRequest<GroupStats>('/api/v1/participant/group-stats', { headers: auth(token) }),
}
