import { maxDurationMs, silentWavUrl } from './browserTts'
import type { SpeakOptions, TextToSpeech } from './types'

/** Si el audio no empieza en este tiempo, ese mensaje usa la voz del navegador. */
const START_TIMEOUT_MS = 10_000
/** Después de estos fallos seguidos se deja de pedir audio al servidor en esta visita. */
const MAX_FAILURES = 2

interface QueueItem {
  text: string
  resolve: () => void
}

interface ServerAudioOptions {
  statusUrl?: string
  speechUrl?: string
  /** Inyectables para pruebas. */
  createAudio?: () => HTMLAudioElement
  fetchStatus?: (url: string) => Promise<boolean>
}

async function defaultFetchStatus(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { headers: { Accept: 'application/json' } })
    if (!response.ok) return false
    const body: unknown = await response.json()
    return typeof body === 'object' && body !== null && 'available' in body && body.available === true
  } catch {
    return false
  }
}

/**
 * Voz de SoftBot como audio generado por el backend (GET /api/v1/voice/speech).
 * Un elemento <audio> normal suena en cualquier iPhone, también con el interruptor de silencio,
 * a diferencia de speechSynthesis. Si el servidor no tiene voz o falla, usa la voz del navegador.
 * - Un solo elemento <audio> reutilizado: iOS lo habilita con el primer toque (unlock).
 * - Cola: nunca dos mensajes a la vez.
 */
export class ServerAudioTts implements TextToSpeech {
  private readonly fallback: TextToSpeech
  private readonly speechUrl: string
  private readonly audio: HTMLAudioElement
  private serverReady = false
  private failures = 0
  private unlocked = false
  private queue: QueueItem[] = []
  private current: QueueItem | null = null
  private cleanup: (() => void) | null = null
  private listeners = new Set<(speaking: boolean) => void>()
  private availabilityListeners = new Set<(available: boolean) => void>()

  constructor(fallback: TextToSpeech, options: ServerAudioOptions = {}) {
    this.fallback = fallback
    this.speechUrl = options.speechUrl ?? '/api/v1/voice/speech'
    this.audio = options.createAudio ? options.createAudio() : new Audio()
    this.audio.preload = 'auto'
    fallback.onAvailabilityChange(() => {
      this.notifyAvailability()
    })
    void (options.fetchStatus ?? defaultFetchStatus)(options.statusUrl ?? '/api/v1/voice/status').then(
      (ready) => {
        this.serverReady = ready
        this.notifyAvailability()
      },
    )
  }

  get available(): boolean {
    return this.serverReady || this.fallback.available
  }

  speak(text: string, options: SpeakOptions = {}): Promise<void> {
    if (options.replacePending) this.dropPending()
    return new Promise((resolve) => {
      if (!this.available || !text.trim()) {
        resolve()
        return
      }
      this.queue.push({ text, resolve })
      this.next()
    })
  }

  cancel(): void {
    this.dropPending()
    this.audio.pause()
    this.fallback.cancel()
    this.finishCurrent()
  }

  unlock(): void {
    this.fallback.unlock()
    // iOS: el elemento <audio> queda habilitado si se reproduce dentro de un toque.
    if (this.unlocked || this.current) return
    this.unlocked = true
    const url = silentWavUrl()
    if (!url) return
    this.audio.src = url
    try {
      Promise.resolve(this.audio.play()).then(
        () => {
          URL.revokeObjectURL(url)
        },
        () => {
          URL.revokeObjectURL(url)
        },
      )
    } catch {
      URL.revokeObjectURL(url)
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

  private notifyAvailability(): void {
    for (const listener of this.availabilityListeners) listener(this.available)
  }

  private emit(speaking: boolean): void {
    for (const listener of this.listeners) listener(speaking)
  }

  private dropPending(): void {
    for (const item of this.queue) item.resolve()
    this.queue = []
  }

  private finishCurrent(): void {
    this.cleanup?.()
    this.cleanup = null
    if (!this.current) return
    const done = this.current
    this.current = null
    done.resolve()
    if (this.queue.length === 0) this.emit(false)
    this.next()
  }

  private next(): void {
    if (this.current) return
    const item = this.queue.shift()
    if (!item) return
    this.current = item
    if (this.serverReady) this.playFromServer(item)
    else this.playWithBrowser(item)
  }

  private playWithBrowser(item: QueueItem): void {
    this.emit(true)
    void this.fallback.speak(item.text).then(() => {
      if (this.current === item) this.finishCurrent()
    })
  }

  private playFromServer(item: QueueItem): void {
    const audio = this.audio
    let started = false
    const timers: number[] = []

    const fail = () => {
      if (this.current !== item) return
      this.cleanup?.()
      this.cleanup = null
      // Antes del primer toque iOS bloquea el audio: eso no cuenta como fallo del servidor.
      if (this.unlocked) this.failures += 1
      if (this.failures >= MAX_FAILURES) {
        this.serverReady = false
        this.notifyAvailability()
      }
      // Este mensaje no se pierde: lo dice la voz del navegador (si hay).
      this.playWithBrowser(item)
    }
    const onPlaying = () => {
      if (started) return
      started = true
      this.failures = 0
      this.emit(true)
      // Por si el navegador nunca avisa que terminó.
      timers.push(
        window.setTimeout(() => {
          if (this.current === item) this.finishCurrent()
        }, maxDurationMs(item.text) * 2),
      )
    }
    const onEnded = () => {
      if (this.current === item) this.finishCurrent()
    }
    const onError = () => {
      if (!started) fail()
      else onEnded()
    }

    audio.addEventListener('playing', onPlaying)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('error', onError)
    this.cleanup = () => {
      audio.removeEventListener('playing', onPlaying)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('error', onError)
      for (const timer of timers) window.clearTimeout(timer)
    }
    timers.push(
      window.setTimeout(() => {
        if (!started) {
          audio.pause()
          fail()
        }
      }, START_TIMEOUT_MS),
    )

    audio.src = `${this.speechUrl}?text=${encodeURIComponent(item.text)}`
    try {
      Promise.resolve(audio.play()).catch(() => {
        // Sin permiso para reproducir (todavía no hubo un toque): se intenta con el navegador.
        if (!started) fail()
      })
    } catch {
      fail()
    }
  }
}
