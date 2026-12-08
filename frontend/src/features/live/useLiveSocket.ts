import { useEffect, useRef, useState } from 'react'

import type { QuestionStats } from '../../lib/api/types'

export interface LiveEventInfo {
  id: string
  name: string
  school: string
  status: string
  code: string
  demo_mode: boolean
  stats_threshold: number
  live_screen: string
  active_question_id: string | null
}

export interface LiveSnapshot {
  event: LiveEventInfo
  join_url: string
  participants: number
  stats: QuestionStats[]
}

type Message =
  | { type: 'snapshot'; payload: LiveSnapshot }
  | { type: 'participants.count'; payload: { participants: number } }
  | { type: 'activity.notice'; payload: { message: string } }
  | { type: 'stats.update'; payload: { stats: QuestionStats[] } }
  | { type: 'error'; payload: { code: string } }
  // Controles del panel admin: el contenido es el estado completo (Fase 7).
  | { type: 'event.status' | 'screen.change' | 'question.active' | 'demo.mode'; payload: LiveSnapshot }

export type ConnectionState = 'connecting' | 'open' | 'reconnecting' | 'unauthorized'

export interface LiveNotice {
  id: number
  message: string
}

export interface LiveMilestone {
  id: number
  participants: number
}

/** Cada cuántos participantes SoftBot se emociona en la pantalla gigante. */
export const MILESTONE_EVERY = 10

export function crossedMilestone(previous: number, current: number): boolean {
  return current > previous && Math.floor(current / MILESTONE_EVERY) > Math.floor(previous / MILESTONE_EVERY)
}

const MAX_BACKOFF_MS = 10_000

function socketUrl(eventId: string): string {
  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
  return `${protocol}://${window.location.host}/ws/live/${encodeURIComponent(eventId)}`
}

/** Conexión de solo lectura a /ws/live con reconexión automática. */
export function useLiveSocket(eventId: string, token: string | null) {
  const [snapshot, setSnapshot] = useState<LiveSnapshot | null>(null)
  const [connection, setConnection] = useState<ConnectionState>('connecting')
  const [notice, setNotice] = useState<LiveNotice | null>(null)
  const [milestone, setMilestone] = useState<LiveMilestone | null>(null)
  const noticeCounter = useRef(0)
  const lastCount = useRef<number | null>(null)

  useEffect(() => {
    if (!token) return
    let ws: WebSocket | null = null
    let retryTimer: number | undefined
    let attempt = 0
    let stopped = false

    const connect = () => {
      ws = new WebSocket(socketUrl(eventId))
      ws.onopen = () => {
        ws?.send(JSON.stringify({ type: 'auth', token }))
      }
      ws.onmessage = (raw: MessageEvent<string>) => {
        const message = JSON.parse(raw.data) as Message
        switch (message.type) {
          case 'event.status':
          case 'screen.change':
          case 'question.active':
          case 'demo.mode':
            lastCount.current = message.payload.participants
            setSnapshot(message.payload)
            break
          case 'snapshot':
            attempt = 0
            lastCount.current = message.payload.participants
            setConnection('open')
            setSnapshot(message.payload)
            break
          case 'participants.count': {
            const count = message.payload.participants
            if (lastCount.current !== null && crossedMilestone(lastCount.current, count)) {
              noticeCounter.current += 1
              setMilestone({ id: noticeCounter.current, participants: count })
            }
            lastCount.current = count
            setSnapshot((s) => (s ? { ...s, participants: count } : s))
            break
          }
          case 'stats.update':
            setSnapshot((s) => (s ? { ...s, stats: message.payload.stats } : s))
            break
          case 'activity.notice':
            noticeCounter.current += 1
            setNotice({ id: noticeCounter.current, message: message.payload.message })
            break
          case 'error':
            stopped = true
            setConnection('unauthorized')
            break
        }
      }
      ws.onclose = () => {
        if (stopped) return
        setConnection('reconnecting')
        const delay = Math.min(1000 * 2 ** attempt, MAX_BACKOFF_MS)
        attempt += 1
        retryTimer = window.setTimeout(connect, delay)
      }
    }

    connect()
    return () => {
      stopped = true
      window.clearTimeout(retryTimer)
      ws?.close()
    }
  }, [eventId, token])

  return { snapshot, connection: token ? connection : ('unauthorized' as const), notice, milestone }
}
