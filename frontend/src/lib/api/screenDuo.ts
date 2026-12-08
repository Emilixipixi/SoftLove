import { apiRequest } from './client'
import type { components } from './schema'

type S = components['schemas']
export type ScreenDuoStart = S['DuoScreenStartOut']
export type ScreenDuoQuestion = S['DuoScreenQuestionOut']
export type ScreenDuoAnswer = S['DuoScreenAnswerOut']
export type ScreenDuoResult = S['DuoScreenResultOut']
export type ScreenDuoModes = S['DuoScreenModesOut']
export type DuoMode = ScreenDuoModes['modes'][number]
export type Player = 'A' | 'B'

const BASE = '/api/v1/screen-duo'
const enc = encodeURIComponent

/** Dúo en pantalla. Los nombres nunca se envían: solo "A" y "B". */
export const screenDuoApi = {
  start: (eventCode: string, mode: DuoMode = 'amistad') =>
    apiRequest<ScreenDuoStart>(BASE, { method: 'POST', body: { event_code: eventCode, mode } }),
  /** Modos que permite el evento: Amistad siempre; Crush y Pareja si el organizador los activa. */
  modes: (eventCode: string) => apiRequest<ScreenDuoModes>(`${BASE}/modes/${enc(eventCode)}`),
  question: (sessionId: string, index: number) =>
    apiRequest<ScreenDuoQuestion>(`${BASE}/${enc(sessionId)}/questions/${String(index)}`, { method: 'POST' }),
  /** Respuesta libre, hablada o escrita. */
  answer: (sessionId: string, index: number, player: Player, transcript: string, retry: boolean) =>
    apiRequest<ScreenDuoAnswer>(`${BASE}/${enc(sessionId)}/questions/${String(index)}/answer`, {
      method: 'POST',
      body: { player, transcript, retry },
    }),
  result: (sessionId: string) => apiRequest<ScreenDuoResult>(`${BASE}/${enc(sessionId)}/result`),
}
