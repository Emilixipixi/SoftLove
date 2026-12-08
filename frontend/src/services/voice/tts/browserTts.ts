import { pickSpanishVoice } from './pickVoice'
import type { SpeakOptions, TextToSpeech } from './types'

interface QueueItem {
  text: string
  resolve: () => void
}

/** iOS: cada cuánto y cuántas veces se vuelven a buscar las voces (Safari no avisa con "voiceschanged"). */
const VOICE_POLL_MS = 300
const VOICE_POLL_TRIES = 20

interface AudioSessionNavigator {
  audioSession?: { type: string }
}

/**
 * iOS: pide sonido de "reproducción" para que la voz suene aunque el iPhone esté en silencio
 * y por el altavoz, no por el auricular (por ejemplo, después de usar el micrófono).
 * En navegadores sin esta función no hace nada.
 */
function preferPlaybackAudio(): void {
  try {
    const session = (navigator as AudioSessionNavigator).audioSession
    if (session && session.type !== 'playback') session.type = 'playback'
  } catch {
    // Sin Audio Session API: se sigue igual.
  }
}

/** WAV silencioso de 0,05 s. Reproducirlo en un toque activa el audio de la página en iOS. */
export function silentWavUrl(): string | null {
  try {
    const samples = 400
    const buffer = new ArrayBuffer(44 + samples * 2)
    const view = new DataView(buffer)
    const text = (offset: number, value: string) => {
      for (let i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i))
    }
    text(0, 'RIFF')
    view.setUint32(4, 36 + samples * 2, true)
    text(8, 'WAVEfmt ')
    view.setUint32(16, 16, true)
    view.setUint16(20, 1, true)
    view.setUint16(22, 1, true)
    view.setUint32(24, 8000, true)
    view.setUint32(28, 16000, true)
    view.setUint16(32, 2, true)
    view.setUint16(34, 16, true)
    text(36, 'data')
    view.setUint32(40, samples * 2, true)
    return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }))
  } catch {
    return null
  }
}

/** Tiempo máximo de un mensaje: Chrome a veces no dispara "onend" y la cola quedaría trabada. */
export function maxDurationMs(text: string): number {
  return 3000 + text.length * 90
}

/**
 * TTS con speechSynthesis del navegador.
 * - Cola: nunca dos mensajes a la vez ni interrupciones a mitad de frase.
 * - Voz en español preferida; si no hay ninguna, `available` es false y solo quedan subtítulos.
 */
export class BrowserTts implements TextToSpeech {
  private readonly synth: SpeechSynthesis
  private voice: SpeechSynthesisVoice | null = null
  private queue: QueueItem[] = []
  private current: QueueItem | null = null
  private listeners = new Set<(speaking: boolean) => void>()
  // Referencia al enunciado que suena: Safari puede descartarlo antes de tiempo y no avisar el final.
  protected utterance: SpeechSynthesisUtterance | null = null
  private unlocked = false
  private availabilityListeners = new Set<(available: boolean) => void>()

  constructor(synth: SpeechSynthesis = window.speechSynthesis) {
    this.synth = synth
    this.loadVoice()
    // Las voces llegan de forma asíncrona en Chrome y Android.
    synth.addEventListener('voiceschanged', () => {
      this.loadVoice()
    })
    // iOS entrega las voces tarde y sin evento: se reintenta unos segundos.
    if (!this.voice) this.pollVoices(VOICE_POLL_TRIES)
  }

  get available(): boolean {
    return this.voice !== null
  }

  speak(text: string, options: SpeakOptions = {}): Promise<void> {
    if (options.replacePending) this.dropPending()
    if (!this.voice) this.loadVoice()
    return new Promise((resolve) => {
      if (!this.voice || !text.trim()) {
        resolve()
        return
      }
      this.queue.push({ text, resolve })
      this.next()
    })
  }

  cancel(): void {
    this.dropPending()
    this.synth.cancel()
    this.finishCurrent()
  }

  unlock(): void {
    preferPlaybackAudio()
    if (!this.voice) this.loadVoice()
    if (this.synth.paused) this.synth.resume()
    if (this.unlocked) return
    this.unlocked = true
    // iOS solo deja hablar después de un toque: se dice algo inaudible dentro del gesto.
    // Un texto vacío no cuenta en algunas versiones de iOS, por eso es un punto con volumen 0.
    const silent = new SpeechSynthesisUtterance('.')
    silent.volume = 0
    silent.rate = 2
    this.synth.speak(silent)
    const url = silentWavUrl()
    if (url && typeof Audio !== 'undefined') {
      const audio = new Audio(url)
      audio.volume = 0
      const release = () => {
        URL.revokeObjectURL(url)
      }
      try {
        Promise.resolve(audio.play()).then(release, release)
      } catch {
        release()
      }
    }
  }

  onSpeakingChange(listener: (speaking: boolean) => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  onAvailabilityChange(listener: (available: boolean) => void): () => void {
    this.availabilityListeners.add(listener)
    return () => {
      this.availabilityListeners.delete(listener)
    }
  }

  private pollVoices(tries: number): void {
    if (tries <= 0 || this.voice) return
    window.setTimeout(() => {
      this.loadVoice()
      this.pollVoices(tries - 1)
    }, VOICE_POLL_MS)
  }

  private loadVoice(): void {
    const had = this.voice !== null
    this.voice = pickSpanishVoice(this.synth.getVoices())
    if (had && this.voice) return
    for (const listener of this.availabilityListeners) listener(this.voice !== null)
  }

  private dropPending(): void {
    for (const item of this.queue) item.resolve()
    this.queue = []
  }

  private emit(speaking: boolean): void {
    for (const listener of this.listeners) listener(speaking)
  }

  private finishCurrent(): void {
    if (!this.current) return
    const done = this.current
    this.current = null
    this.utterance = null
    done.resolve()
    if (this.queue.length === 0) this.emit(false)
    this.next()
  }

  private next(): void {
    if (this.current || !this.voice) return
    const item = this.queue.shift()
    if (!item) return
    this.current = item

    const utterance = new SpeechSynthesisUtterance(item.text)
    utterance.voice = this.voice
    utterance.lang = this.voice.lang
    utterance.rate = 1.02
    utterance.pitch = 1.15
    const timer = window.setTimeout(() => {
      // Solo libera la cola si este mensaje sigue siendo el actual (pudo haberse cancelado).
      if (this.current === item) this.finishCurrent()
    }, maxDurationMs(item.text))
    const end = () => {
      window.clearTimeout(timer)
      if (this.current === item) this.finishCurrent()
    }
    utterance.onend = end
    utterance.onerror = end
    this.utterance = utterance

    preferPlaybackAudio()
    if (this.synth.paused) this.synth.resume()
    this.emit(true)
    this.synth.speak(utterance)
  }
}
