import { type Capture, type SpeechToText, SttError } from './types'

// Tipos mínimos de la Web Speech API (no están en lib.dom de TypeScript).
interface RecognitionResultList {
  readonly length: number
  [index: number]: { isFinal: boolean; [index: number]: { transcript: string } | undefined } | undefined
}

interface RecognitionEvent {
  results: RecognitionResultList
}

interface RecognitionErrorEvent {
  error: string
}

export interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onstart: (() => void) | null
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: ((event: RecognitionErrorEvent) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

type RecognitionConstructor = new () => Recognition

export function getRecognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: RecognitionConstructor
    webkitSpeechRecognition?: RecognitionConstructor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

function toError(code: string): SttError {
  if (code === 'not-allowed' || code === 'service-not-allowed') return new SttError('permission-denied')
  if (code === 'audio-capture') return new SttError('no-microphone')
  return new SttError('failed')
}

/** Reconocimiento del navegador. Entrega texto; el audio no sale del dispositivo hacia SoftLove. */
export function createBrowserStt(Ctor: RecognitionConstructor): SpeechToText {
  let recognition: Recognition | null = null
  let transcript = ''
  let failure: SttError | null = null
  let finish: ((capture: Capture) => void) | null = null
  let fail: ((error: SttError) => void) | null = null

  const reset = () => {
    recognition = null
    finish = null
    fail = null
  }

  return {
    mode: 'browser',

    start() {
      return new Promise<void>((resolve, reject) => {
        const r = new Ctor()
        r.lang = 'es-EC'
        r.continuous = true
        r.interimResults = false
        r.maxAlternatives = 1
        transcript = ''
        failure = null
        let started = false
        r.onstart = () => {
          started = true
          resolve()
        }
        r.onresult = (event) => {
          const parts: string[] = []
          for (let i = 0; i < event.results.length; i += 1) {
            const text = event.results[i]?.[0]?.transcript
            if (text) parts.push(text)
          }
          transcript = parts.join(' ').trim()
        }
        r.onerror = (event) => {
          // "no-speech" y "aborted" no son fallos: simplemente no hubo texto.
          if (event.error === 'no-speech' || event.error === 'aborted') return
          failure = toError(event.error)
          if (!started) reject(failure)
        }
        r.onend = () => {
          if (!started && !failure) reject(new SttError('failed'))
          if (failure && fail) fail(failure)
          else finish?.({ kind: 'text', text: transcript })
          transcript = ''
          reset()
        }
        recognition = r
        try {
          r.start()
        } catch {
          reset()
          reject(new SttError('failed'))
        }
      })
    },

    stop() {
      return new Promise<Capture>((resolve, reject) => {
        if (!recognition) {
          resolve({ kind: 'text', text: '' })
          return
        }
        finish = resolve
        fail = reject
        recognition.stop()
      })
    },

    abort() {
      const r = recognition
      finish = null
      fail = null
      transcript = ''
      r?.abort()
    },
  }
}
