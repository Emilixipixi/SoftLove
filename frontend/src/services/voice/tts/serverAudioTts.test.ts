import { afterEach, describe, expect, it, vi } from 'vitest'

import { ServerAudioTts } from './serverAudioTts'
import type { TextToSpeech } from './types'

/** <audio> falso: la prueba decide cuándo empieza, termina o falla. */
class FakeAudio extends EventTarget {
  src = ''
  preload = ''
  played: string[] = []
  rejectNext = false
  play() {
    this.played.push(this.src)
    if (this.rejectNext) {
      this.rejectNext = false
      return Promise.reject(new DOMException('bloqueado', 'NotAllowedError'))
    }
    return Promise.resolve()
  }
  pause() {
    // Nada.
  }
  fire(type: 'playing' | 'ended' | 'error') {
    this.dispatchEvent(new Event(type))
  }
}

function fakeBrowser(available = true): TextToSpeech & { spoken: string[]; unlocks: number } {
  const spoken: string[] = []
  const fake = {
    spoken,
    unlocks: 0,
    available,
    speak: (text: string) => {
      spoken.push(text)
      return Promise.resolve()
    },
    cancel: vi.fn(),
    unlock: () => {
      fake.unlocks += 1
    },
    onSpeakingChange: () => () => undefined,
    onAvailabilityChange: () => () => undefined,
  }
  return fake
}

async function setup(serverReady: boolean, browser = fakeBrowser()) {
  const audio = new FakeAudio()
  const tts = new ServerAudioTts(browser, {
    createAudio: () => audio as unknown as HTMLAudioElement,
    fetchStatus: () => Promise.resolve(serverReady),
  })
  await Promise.resolve()
  await Promise.resolve()
  return { tts, audio, browser }
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

afterEach(() => {
  vi.useRealTimers()
})

describe('ServerAudioTts', () => {
  it('reproduce el audio del servidor en cola', async () => {
    const { tts, audio } = await setup(true)
    expect(tts.available).toBe(true)
    void tts.speak('Hola')
    void tts.speak('¿Qué tal?')
    expect(audio.played).toEqual(['/api/v1/voice/speech?text=Hola'])
    audio.fire('playing')
    audio.fire('ended')
    expect(audio.played[1]).toBe(`/api/v1/voice/speech?text=${encodeURIComponent('¿Qué tal?')}`)
  })

  it('avisa cuando empieza y termina de hablar (boca de SoftBot)', async () => {
    const { tts, audio } = await setup(true)
    const states: boolean[] = []
    tts.onSpeakingChange((s) => states.push(s))
    void tts.speak('Hola')
    audio.fire('playing')
    audio.fire('ended')
    expect(states).toEqual([true, false])
  })

  it('si el audio falla, ese mensaje lo dice la voz del navegador', async () => {
    const { tts, audio, browser } = await setup(true)
    void tts.speak('Hola')
    audio.fire('error')
    expect(browser.spoken).toEqual(['Hola'])
  })

  it('sin voz en el servidor usa la del navegador', async () => {
    const { tts, audio, browser } = await setup(false)
    void tts.speak('Hola')
    expect(audio.played).toEqual([])
    expect(browser.spoken).toEqual(['Hola'])
  })

  it('el desbloqueo reproduce un audio silencioso dentro del toque', async () => {
    const { tts, audio, browser } = await setup(true)
    vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:silencio', revokeObjectURL: vi.fn() })
    tts.unlock()
    tts.unlock()
    expect(audio.played).toEqual(['blob:silencio'])
    expect(browser.unlocks).toBe(2)
    vi.unstubAllGlobals()
  })

  it('un bloqueo antes del primer toque no desactiva la voz del servidor', async () => {
    const { tts, audio, browser } = await setup(true)
    for (const text of ['Uno', 'Dos', 'Tres']) {
      audio.rejectNext = true
      void tts.speak(text)
      await flush()
    }
    expect(browser.spoken).toEqual(['Uno', 'Dos', 'Tres'])
    expect(tts.available).toBe(true)
    void tts.speak('Cuatro')
    expect(audio.played.at(-1)).toContain('Cuatro')
  })
})
