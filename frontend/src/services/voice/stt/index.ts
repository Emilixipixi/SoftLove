import { createBrowserStt, getRecognitionConstructor } from './browserStt'
import { canRecord, createServerStt } from './serverStt'
import type { SpeechToText, SttMode } from './types'

export * from './types'

export function configuredSttMode(): SttMode {
  const value: unknown = import.meta.env.VITE_STT_MODE
  return value === 'server' || value === 'mock' ? value : 'browser'
}

/**
 * Crea el reconocimiento de voz según VITE_STT_MODE.
 * Si el navegador no tiene reconocimiento propio (Firefox, algunos iOS), intenta grabar audio
 * para el backend. Si tampoco puede, devuelve null y la pantalla usa solo las tarjetas.
 * En modo mock devuelve null: la pantalla muestra un campo de texto de demo.
 */
export function createSpeechToText(mode: SttMode = configuredSttMode()): SpeechToText | null {
  if (mode === 'mock') return null
  if (mode === 'browser') {
    const Ctor = getRecognitionConstructor()
    if (Ctor) return createBrowserStt(Ctor)
  }
  return canRecord() ? createServerStt() : null
}
