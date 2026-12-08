import { useCallback, useEffect, useRef, useState } from 'react'

import type { SoftBotState } from '../../components/softbot/states'
import { useVoice } from '../../context/voice'
import { ApiError } from '../../lib/api/client'
import { participantApi } from '../../lib/api/participant'
import type { Turn } from '../../lib/api/types'
import { type Capture, type SpeechToText, STT_ERROR_MESSAGE, SttError } from '../../services/voice/stt'

/** Tiempo máximo escuchando: después se detiene solo. */
export const MAX_LISTEN_MS = 15_000
/** Tiempo para cambiar de idea antes de que la respuesta entendida se guarde sola. */
export const CONFIRM_DELAY_MS = 2_000

export type VoicePhase =
  | { kind: 'idle' }
  | { kind: 'listening' }
  | { kind: 'thinking' }
  | { kind: 'confirm'; optionId: string; label: string }
  | { kind: 'error'; message: string }

interface TurnState {
  questionId: string | null
  phase: VoicePhase
  /** true después de una repregunta: el siguiente turno es la segunda oportunidad. */
  retry: boolean
  /** Último comentario de SoftBot para este turno. */
  reply: string | null
  /** SoftBot pidió usar las tarjetas (no entendió dos veces, o un guardarraíl). */
  useCards: boolean
}

const IDLE: VoicePhase = { kind: 'idle' }

interface UseVoiceTurnOptions {
  token: string | null
  attemptId: string | null
  questionId: string | null
  /** El evento permite voz con IA y hay forma de escuchar (o modo demo de texto). */
  enabled: boolean
  stt: SpeechToText | null
  /** Guarda la opción entendida con el endpoint normal (solo option_id). */
  onConfirmed: (optionId: string) => void
}

/**
 * Un turno de voz: escuchar, enviar al backend, y según la respuesta confirmar (con 2 s para
 * cambiar de idea), repreguntar una vez o pedir las tarjetas. Las tarjetas siempre funcionan.
 * El texto y el audio solo viven en memoria durante el envío.
 */
export function useVoiceTurn({ token, attemptId, questionId, enabled, stt, onConfirmed }: UseVoiceTurnOptions) {
  const { say, stop: stopVoice, unlock } = useVoice()
  const [state, setState] = useState<TurnState>({
    questionId: null,
    phase: IDLE,
    retry: false,
    reply: null,
    useCards: false,
  })
  const currentQuestion = useRef(questionId)
  const listenTimer = useRef<number | undefined>(undefined)
  const confirmTimer = useRef<number | undefined>(undefined)
  const onConfirmedRef = useRef(onConfirmed)

  useEffect(() => {
    onConfirmedRef.current = onConfirmed
  }, [onConfirmed])

  // Al cambiar de pregunta (o salir) se corta todo lo pendiente.
  useEffect(() => {
    currentQuestion.current = questionId
    return () => {
      window.clearTimeout(listenTimer.current)
      window.clearTimeout(confirmTimer.current)
      stt?.abort()
    }
  }, [questionId, stt])

  // El estado de otra pregunta no se muestra: se deriva, sin efectos que lo reinicien.
  const current: TurnState =
    state.questionId === questionId
      ? state
      : { questionId, phase: IDLE, retry: false, reply: null, useCards: false }

  const update = useCallback(
    (forQuestion: string, patch: Partial<TurnState>) => {
      if (currentQuestion.current !== forQuestion) return
      setState((prev) => {
        const base: TurnState =
          prev.questionId === forQuestion
            ? prev
            : { questionId: forQuestion, phase: IDLE, retry: false, reply: null, useCards: false }
        return { ...base, ...patch }
      })
    },
    [],
  )

  const handleTurn = useCallback(
    (forQuestion: string, turn: Turn) => {
      say(turn.softbot_reply, { replacePending: true })
      if (turn.action === 'confirm' && turn.option_id && turn.option_label) {
        const optionId = turn.option_id
        update(forQuestion, {
          phase: { kind: 'confirm', optionId, label: turn.option_label },
          reply: turn.softbot_reply,
          useCards: false,
        })
        window.clearTimeout(confirmTimer.current)
        confirmTimer.current = window.setTimeout(() => {
          if (currentQuestion.current === forQuestion) onConfirmedRef.current(optionId)
        }, CONFIRM_DELAY_MS)
        return
      }
      update(forQuestion, {
        phase: IDLE,
        reply: turn.softbot_reply,
        retry: turn.action === 'reprompt',
        useCards: turn.action === 'fallback',
      })
    },
    [say, update],
  )

  const send = useCallback(
    async (forQuestion: string, capture: Capture, retry: boolean) => {
      if (!token || !attemptId) return
      update(forQuestion, { phase: { kind: 'thinking' } })
      try {
        const turn =
          capture.kind === 'text'
            ? await participantApi.turn(token, attemptId, {
                question_id: forQuestion,
                transcript: capture.text,
                retry,
              })
            : await participantApi.turnAudio(token, attemptId, forQuestion, capture.audio, retry)
        handleTurn(forQuestion, turn)
      } catch (error) {
        const message =
          error instanceof ApiError && error.code === 'VOICE_AI_DISABLED'
            ? error.message
            : 'No pude procesar tu respuesta. Toca una opción o inténtalo de nuevo.'
        update(forQuestion, { phase: { kind: 'error', message }, useCards: true })
      }
    },
    [token, attemptId, handleTurn, update],
  )

  const stopListening = useCallback(async () => {
    window.clearTimeout(listenTimer.current)
    const forQuestion = currentQuestion.current
    if (!stt || !forQuestion) return
    try {
      const capture = await stt.stop()
      await send(forQuestion, capture, current.retry)
    } catch (error) {
      const code = error instanceof SttError ? error.code : 'failed'
      update(forQuestion, { phase: { kind: 'error', message: STT_ERROR_MESSAGE[code] } })
    }
  }, [stt, send, update, current.retry])

  const startListening = useCallback(async () => {
    const forQuestion = currentQuestion.current
    if (!stt || !forQuestion || !enabled) return
    // SoftBot se calla para no escucharse a sí mismo. El toque también desbloquea el audio en iOS.
    stopVoice()
    unlock()
    window.clearTimeout(confirmTimer.current)
    try {
      await stt.start()
    } catch (error) {
      const code = error instanceof SttError ? error.code : 'failed'
      update(forQuestion, { phase: { kind: 'error', message: STT_ERROR_MESSAGE[code] }, useCards: true })
      return
    }
    update(forQuestion, { phase: { kind: 'listening' }, reply: null })
    listenTimer.current = window.setTimeout(() => {
      void stopListening()
    }, MAX_LISTEN_MS)
  }, [stt, enabled, stopVoice, unlock, update, stopListening])

  /** Modo demo sin micrófono: el texto escrito se trata igual que lo transcrito. */
  const submitText = useCallback(
    (text: string) => {
      const forQuestion = currentQuestion.current
      if (!forQuestion || !enabled || !text.trim()) return
      stopVoice()
      void send(forQuestion, { kind: 'text', text }, current.retry)
    },
    [enabled, stopVoice, send, current.retry],
  )

  /** "Cambiar": cancela la respuesta entendida y deja elegir otra. */
  const cancelConfirm = useCallback(() => {
    window.clearTimeout(confirmTimer.current)
    const forQuestion = currentQuestion.current
    if (forQuestion) update(forQuestion, { phase: IDLE, reply: null })
  }, [update])

  /** Si el estudiante toca una tarjeta, se olvida la respuesta pendiente de la voz. */
  const clearPending = useCallback(() => {
    window.clearTimeout(confirmTimer.current)
    window.clearTimeout(listenTimer.current)
    stt?.abort()
  }, [stt])

  const phase = current.phase
  const botState: SoftBotState | null =
    phase.kind === 'listening'
      ? 'listening'
      : phase.kind === 'thinking'
        ? 'thinking'
        : phase.kind === 'confirm'
          ? 'happy'
          : current.retry
            ? 'surprised'
            : null

  return {
    phase,
    reply: current.reply,
    retry: current.retry,
    useCards: current.useCards,
    highlightedOptionId: phase.kind === 'confirm' ? phase.optionId : null,
    botState,
    startListening,
    stopListening,
    submitText,
    cancelConfirm,
    clearPending,
  }
}
