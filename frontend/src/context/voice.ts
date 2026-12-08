import { createContext, useContext } from 'react'

import type { SpeakOptions } from '../services/voice/tts'

export interface VoiceContextValue {
  /** El estudiante tiene la voz activada (se recuerda en el dispositivo). */
  enabled: boolean
  /** Este dispositivo tiene una voz en español. */
  available: boolean
  /** SoftBot está hablando ahora mismo. */
  speaking: boolean
  /** Último mensaje de SoftBot (subtítulo). */
  subtitle: string | null
  setEnabled: (enabled: boolean) => void
  /** Muestra el subtítulo y, si la voz está activa, lo dice en voz alta. */
  say: (text: string, options?: SpeakOptions) => void
  repeat: () => void
  /** Calla a SoftBot de inmediato (por ejemplo, cuando el estudiante empieza a hablar). */
  stop: () => void
  /** Llamar dentro de un toque del usuario (requisito de iOS). */
  unlock: () => void
}

const noop = () => undefined

/** Valor por defecto: sin voz. Permite usar componentes fuera del proveedor (pruebas, Live). */
export const VoiceContext = createContext<VoiceContextValue>({
  enabled: false,
  available: false,
  speaking: false,
  subtitle: null,
  setEnabled: noop,
  say: noop,
  repeat: noop,
  stop: noop,
  unlock: noop,
})

export function useVoice(): VoiceContextValue {
  return useContext(VoiceContext)
}
