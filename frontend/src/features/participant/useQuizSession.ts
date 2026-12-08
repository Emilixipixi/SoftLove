import { useCallback, useEffect, useRef, useState } from 'react'

import { ApiError } from '../../lib/api/client'
import { participantApi } from '../../lib/api/participant'
import type { Profile, Question } from '../../lib/api/types'

export type QuizState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string; restartable: boolean }
  | { kind: 'cooldown'; untilMs: number }
  | { kind: 'paused' }
  | { kind: 'unauthorized' }
  | { kind: 'question' }
  | { kind: 'finishing' }
  | { kind: 'done'; profile: Profile }

interface Session {
  attemptId: string
  questions: Question[]
  /** La universidad puede desactivar la voz con IA; entonces solo se responde tocando. */
  voiceAiEnabled: boolean
}

function toState(error: unknown): QuizState {
  if (error instanceof ApiError) {
    if (error.code === 'COOLDOWN_ACTIVE') {
      const retry = Number(error.details.retry_after_seconds ?? 0)
      return { kind: 'cooldown', untilMs: Date.now() + retry * 1000 }
    }
    if (error.code === 'EVENT_PAUSED') return { kind: 'paused' }
    if (error.status === 401) return { kind: 'unauthorized' }
    const restartable = error.code === 'ATTEMPT_EXPIRED' || error.code === 'ATTEMPT_CLOSED'
    return { kind: 'error', message: error.message, restartable }
  }
  return { kind: 'error', message: 'Algo salió mal. Inténtalo de nuevo.', restartable: true }
}

/**
 * Conversación táctil: inicia un intento, guarda cada respuesta en el backend y lo completa.
 * El backend valida el límite de intentos; aquí solo se refleja su respuesta.
 */
export function useQuizSession(token: string | null) {
  const [state, setState] = useState<QuizState>({ kind: 'loading' })
  const [session, setSession] = useState<Session | null>(null)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  // Evita iniciar dos intentos cuando React monta el efecto dos veces en desarrollo.
  const startPromise = useRef<Promise<Session> | null>(null)

  // Se suscribe al intento en curso. No cambia estado de forma síncrona: solo al resolverse.
  const begin = useCallback(
    (fresh: boolean) => {
      if (!token) return () => undefined
      if (fresh || !startPromise.current) {
        startPromise.current = (async () => {
          const attempt = await participantApi.startAttempt(token)
          const activity = await participantApi.getActivity(token)
          return {
            attemptId: attempt.id,
            questions: activity.questions,
            voiceAiEnabled: activity.voice_ai_enabled,
          }
        })()
      }
      let cancelled = false
      startPromise.current.then(
        (s) => {
          if (cancelled) return
          setSession(s)
          setIndex(0)
          setAnswers({})
          setSaveError(null)
          setState({ kind: 'question' })
        },
        (error: unknown) => {
          if (!cancelled) setState(toState(error))
        },
      )
      return () => {
        cancelled = true
      }
    },
    [token],
  )

  useEffect(() => begin(false), [begin])

  const restart = useCallback(() => {
    setState({ kind: 'loading' })
    begin(true)
  }, [begin])

  /** Guarda la respuesta. Devuelve true si se guardó (para que SoftBot reaccione solo en ese caso). */
  const select = useCallback(
    async (optionId: string): Promise<boolean> => {
      if (!token || !session || saving) return false
      const question = session.questions[index]
      if (!question) return false
      setSaving(true)
      setSaveError(null)
      try {
        await participantApi.answer(token, session.attemptId, question.id, optionId)
        setAnswers((prev) => ({ ...prev, [question.id]: optionId }))
        const isLast = index === session.questions.length - 1
        if (!isLast) {
          setIndex(index + 1)
          return true
        }
        setState({ kind: 'finishing' })
        const profile = await participantApi.complete(token, session.attemptId)
        setState({ kind: 'done', profile })
        return true
      } catch (error) {
        const next = toState(error)
        if (next.kind === 'error' && !next.restartable) {
          // Error recuperable (red, validación): se queda en la pregunta y puede reintentar.
          setSaveError(next.message)
          setState({ kind: 'question' })
        } else {
          setState(next)
        }
        return false
      } finally {
        setSaving(false)
      }
    },
    [token, session, index, saving],
  )

  const back = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1))
  }, [])

  const question = session?.questions[index] ?? null
  return {
    state: token ? state : ({ kind: 'unauthorized' } as const),
    question,
    index,
    total: session?.questions.length ?? 0,
    selectedOptionId: question ? (answers[question.id] ?? null) : null,
    attemptId: session?.attemptId ?? null,
    voiceAiEnabled: session?.voiceAiEnabled ?? false,
    saving,
    saveError,
    select,
    back,
    restart,
  }
}
