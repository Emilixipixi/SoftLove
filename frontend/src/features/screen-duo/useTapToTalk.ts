import { useCallback, useEffect, useRef } from 'react'

import { useVoice } from '../../context/voice'
import { type SpeechToText, STT_ERROR_MESSAGE, SttError } from '../../services/voice/stt'

export const MAX_LISTEN_MS = 15_000

/** Por qué no hubo respuesta: el navegador no escucha, no se dijo nada o falló el micrófono. */
export type Miss = { kind: 'unsupported' } | { kind: 'silence' } | { kind: 'error'; message: string }

interface TapToTalkHandlers {
  onListening: () => void
  onThinking: () => void
  onHeard: (text: string) => void | Promise<void>
  onMiss: (miss: Miss) => void
  onFail: (error: unknown) => void
}

/**
 * Micrófono de "toca para hablar": un toque empieza a escuchar y otro termina.
 * Escucha como máximo MAX_LISTEN_MS. Lo que se oye solo se entrega a `onHeard`; no se guarda.
 */
export function useTapToTalk(stt: SpeechToText | null, handlers: TapToTalkHandlers) {
  const { stop: stopVoice, unlock } = useVoice()
  const latest = useRef(handlers)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    latest.current = handlers
  })

  useEffect(
    () => () => {
      window.clearTimeout(timer.current)
      stt?.abort()
    },
    [stt],
  )

  const stopListening = useCallback(async () => {
    window.clearTimeout(timer.current)
    if (!stt) return
    latest.current.onThinking()
    try {
      const capture = await stt.stop()
      const text = capture.kind === 'text' ? capture.text.trim() : ''
      if (capture.kind !== 'text') latest.current.onMiss({ kind: 'unsupported' })
      else if (text.length < 2) latest.current.onMiss({ kind: 'silence' })
      else await latest.current.onHeard(text)
    } catch (e) {
      if (e instanceof SttError) latest.current.onMiss({ kind: 'error', message: STT_ERROR_MESSAGE[e.code] })
      else latest.current.onFail(e)
    }
  }, [stt])

  const startListening = useCallback(async () => {
    if (!stt) return
    stopVoice()
    unlock()
    try {
      await stt.start()
    } catch (e) {
      const message = e instanceof SttError ? STT_ERROR_MESSAGE[e.code] : STT_ERROR_MESSAGE.failed
      latest.current.onMiss({ kind: 'error', message })
      return
    }
    latest.current.onListening()
    timer.current = window.setTimeout(() => {
      void stopListening()
    }, MAX_LISTEN_MS)
  }, [stt, stopVoice, unlock, stopListening])

  return { startListening, stopListening }
}
