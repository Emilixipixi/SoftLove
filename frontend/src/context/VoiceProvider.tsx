import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { createTextToSpeech, type SpeakOptions, type TextToSpeech } from '../services/voice/tts'
import { VoiceContext, type VoiceContextValue } from './voice'

const STORAGE_KEY = 'softlove:voice-enabled'

function readEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'false'
  } catch {
    return true
  }
}

interface VoiceProviderProps {
  children: ReactNode
  /** Permite inyectar otra implementación (pruebas o un servicio TTS externo). */
  tts?: TextToSpeech
}

export function VoiceProvider({ children, tts: injected }: VoiceProviderProps) {
  const [tts] = useState<TextToSpeech>(() => injected ?? createTextToSpeech())
  const [enabled, setEnabledState] = useState(readEnabled)
  const [available, setAvailable] = useState(tts.available)
  const [speaking, setSpeaking] = useState(false)
  const [subtitle, setSubtitle] = useState<string | null>(null)
  const lastText = useRef<string | null>(null)

  useEffect(() => {
    const offSpeaking = tts.onSpeakingChange(setSpeaking)
    const offAvailable = tts.onAvailabilityChange(setAvailable)
    return () => {
      offSpeaking()
      offAvailable()
      tts.cancel()
    }
  }, [tts])

  const setEnabled = useCallback(
    (value: boolean) => {
      setEnabledState(value)
      try {
        localStorage.setItem(STORAGE_KEY, String(value))
      } catch {
        // Sin almacenamiento: la preferencia dura solo esta visita.
      }
      if (!value) tts.cancel()
    },
    [tts],
  )

  const say = useCallback(
    (text: string, options?: SpeakOptions) => {
      lastText.current = text
      setSubtitle(text)
      if (enabled) void tts.speak(text, options)
    },
    [enabled, tts],
  )

  const repeat = useCallback(() => {
    if (!lastText.current) return
    tts.unlock()
    void tts.speak(lastText.current, { replacePending: true })
  }, [tts])

  const stop = useCallback(() => {
    tts.cancel()
  }, [tts])

  const unlock = useCallback(() => {
    tts.unlock()
  }, [tts])

  const value = useMemo<VoiceContextValue>(
    () => ({ enabled, available, speaking, subtitle, setEnabled, say, repeat, stop, unlock }),
    [enabled, available, speaking, subtitle, setEnabled, say, repeat, stop, unlock],
  )

  return <VoiceContext.Provider value={value}>{children}</VoiceContext.Provider>
}
