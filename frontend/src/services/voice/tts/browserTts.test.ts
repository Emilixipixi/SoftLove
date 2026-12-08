import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { BrowserTts, maxDurationMs } from './browserTts'
import { pickSpanishVoice } from './pickVoice'

function voice(lang: string, name = lang): SpeechSynthesisVoice {
  return { lang, name, default: false, localService: true, voiceURI: name }
}

/** speechSynthesis falso: registra lo que se dice y deja terminar cada frase a mano. */
class FakeSynth extends EventTarget {
  voices: SpeechSynthesisVoice[] = [voice('en-US'), voice('es-ES'), voice('es-MX')]
  spoken: SpeechSynthesisUtterance[] = []
  getVoices() {
    return this.voices
  }
  speak(u: SpeechSynthesisUtterance) {
    this.spoken.push(u)
  }
  cancel() {
    const last = this.spoken.at(-1)
    last?.onerror?.call(last, {} as SpeechSynthesisErrorEvent)
  }
  finishLast() {
    const last = this.spoken.at(-1)
    last?.onend?.call(last, {} as SpeechSynthesisEvent)
  }
  texts() {
    return this.spoken.map((u) => u.text).filter(Boolean)
  }
}

class FakeUtterance {
  text: string
  voice: SpeechSynthesisVoice | null = null
  lang = ''
  rate = 1
  pitch = 1
  volume = 1
  onend: ((this: FakeUtterance, ev: SpeechSynthesisEvent) => void) | null = null
  onerror: ((this: FakeUtterance, ev: SpeechSynthesisErrorEvent) => void) | null = null
  constructor(text: string) {
    this.text = text
  }
}

beforeEach(() => {
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('pickSpanishVoice', () => {
  it('prefiere es-EC, luego es-MX o es-US, luego es-ES', () => {
    expect(pickSpanishVoice([voice('es-ES'), voice('es-MX'), voice('es-EC')])?.lang).toBe('es-EC')
    expect(pickSpanishVoice([voice('es-ES'), voice('es_MX')])?.lang).toBe('es_MX')
    expect(pickSpanishVoice([voice('en-US'), voice('es-AR')])?.lang).toBe('es-AR')
  })

  it('devuelve null si no hay voz en español', () => {
    expect(pickSpanishVoice([voice('en-US'), voice('pt-BR')])).toBeNull()
  })
})

describe('BrowserTts', () => {
  it('habla en cola: nunca dos mensajes a la vez', async () => {
    const synth = new FakeSynth()
    const tts = new BrowserTts(synth as unknown as SpeechSynthesis)
    const first = tts.speak('Uno')
    const second = tts.speak('Dos')
    expect(synth.texts()).toEqual(['Uno'])
    synth.finishLast()
    await first
    expect(synth.texts()).toEqual(['Uno', 'Dos'])
    synth.finishLast()
    await second
  })

  it('usa la voz en español elegida', () => {
    const synth = new FakeSynth()
    const tts = new BrowserTts(synth as unknown as SpeechSynthesis)
    void tts.speak('Hola')
    expect(synth.spoken[0]?.voice?.lang).toBe('es-MX')
  })

  it('al pedir replacePending descarta lo pendiente, pero no corta lo que está sonando', async () => {
    const synth = new FakeSynth()
    const tts = new BrowserTts(synth as unknown as SpeechSynthesis)
    void tts.speak('Pregunta 1')
    const stale = tts.speak('Pendiente viejo')
    void tts.speak('Pregunta 2', { replacePending: true })
    await stale // se resuelve al descartarse
    expect(synth.texts()).toEqual(['Pregunta 1'])
    synth.finishLast()
    expect(synth.texts()).toEqual(['Pregunta 1', 'Pregunta 2'])
  })

  it('avisa cuando empieza y termina de hablar', () => {
    const synth = new FakeSynth()
    const tts = new BrowserTts(synth as unknown as SpeechSynthesis)
    const events: boolean[] = []
    tts.onSpeakingChange((s) => events.push(s))
    void tts.speak('Hola')
    synth.finishLast()
    expect(events).toEqual([true, false])
  })

  it('libera la cola si el navegador nunca avisa que terminó', async () => {
    vi.useFakeTimers()
    const synth = new FakeSynth()
    const tts = new BrowserTts(synth as unknown as SpeechSynthesis)
    const done = tts.speak('Hola')
    void tts.speak('Sigo')
    vi.advanceTimersByTime(maxDurationMs('Hola') + 1)
    await done
    expect(synth.texts()).toEqual(['Hola', 'Sigo'])
  })

  it('sin voz en español no habla y resuelve enseguida (quedan los subtítulos)', async () => {
    const synth = new FakeSynth()
    synth.voices = [voice('en-US')]
    const tts = new BrowserTts(synth as unknown as SpeechSynthesis)
    expect(tts.available).toBe(false)
    await tts.speak('Hola')
    expect(synth.texts()).toEqual([])
  })

  it('detecta las voces cuando el navegador las carga tarde', () => {
    const synth = new FakeSynth()
    synth.voices = []
    const tts = new BrowserTts(synth as unknown as SpeechSynthesis)
    const changes: boolean[] = []
    tts.onAvailabilityChange((a) => changes.push(a))
    synth.voices = [voice('es-EC')]
    synth.dispatchEvent(new Event('voiceschanged'))
    expect(tts.available).toBe(true)
    expect(changes).toEqual([true])
  })
})

describe('BrowserTts en iOS', () => {
  it('encuentra las voces aunque Safari no avise con voiceschanged', () => {
    vi.useFakeTimers()
    const synth = new FakeSynth()
    const loaded = synth.voices
    synth.voices = []
    const tts = new BrowserTts(synth as unknown as SpeechSynthesis)
    expect(tts.available).toBe(false)
    synth.voices = loaded
    vi.advanceTimersByTime(400)
    expect(tts.available).toBe(true)
    vi.useRealTimers()
  })

  it('el desbloqueo dice un texto inaudible (no vacío) una sola vez', () => {
    const synth = new FakeSynth()
    const tts = new BrowserTts(synth as unknown as SpeechSynthesis)
    tts.unlock()
    tts.unlock()
    expect(synth.spoken).toHaveLength(1)
    expect(synth.spoken[0]?.text).toBe('.')
    expect(synth.spoken[0]?.volume).toBe(0)
  })

  it('pide audio de reproducción para sonar con el iPhone en silencio', () => {
    const session = { type: 'auto' }
    Object.defineProperty(navigator, 'audioSession', { value: session, configurable: true })
    const tts = new BrowserTts(new FakeSynth() as unknown as SpeechSynthesis)
    tts.unlock()
    expect(session.type).toBe('playback')
    Reflect.deleteProperty(navigator, 'audioSession')
  })
})
