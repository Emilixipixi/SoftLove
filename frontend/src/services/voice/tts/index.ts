import { BrowserTts } from './browserTts'
import { ServerAudioTts } from './serverAudioTts'
import { SilentTts } from './silentTts'
import type { TextToSpeech } from './types'

export type { SpeakOptions, TextToSpeech } from './types'

/** Elige la implementación según lo que soporta el navegador. */
export function createTextToSpeech(): TextToSpeech {
  const browser: TextToSpeech =
    typeof window !== 'undefined' && 'speechSynthesis' in window
      ? new BrowserTts(window.speechSynthesis)
      : new SilentTts()
  // Primero la voz generada por el backend (suena en cualquier iPhone); si no hay, la del navegador.
  if (typeof window !== 'undefined' && typeof Audio !== 'undefined') return new ServerAudioTts(browser)
  return browser
}
