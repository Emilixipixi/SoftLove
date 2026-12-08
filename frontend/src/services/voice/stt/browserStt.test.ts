import { describe, expect, it } from 'vitest'

import { createBrowserStt, type Recognition } from './browserStt'
import { SttError } from './types'

/** Reconocimiento falso: los eventos se disparan a mano desde la prueba. */
class FakeRecognition implements Recognition {
  static last: FakeRecognition | null = null
  lang = ''
  continuous = false
  interimResults = true
  maxAlternatives = 3
  onstart: (() => void) | null = null
  onresult: Recognition['onresult'] = null
  onerror: Recognition['onerror'] = null
  onend: (() => void) | null = null
  aborted = false

  constructor() {
    FakeRecognition.last = this
  }
  start() {
    queueMicrotask(() => this.onstart?.())
  }
  stop() {
    queueMicrotask(() => this.onend?.())
  }
  abort() {
    this.aborted = true
    this.onend?.()
  }
  say(text: string) {
    this.onresult?.({ results: { length: 1, 0: { isFinal: true, 0: { transcript: text } } } })
  }
}

function current(): FakeRecognition {
  if (!FakeRecognition.last) throw new Error('sin reconocimiento')
  return FakeRecognition.last
}

describe('createBrowserStt', () => {
  it('escucha en español de Ecuador y entrega el texto al terminar', async () => {
    const stt = createBrowserStt(FakeRecognition)
    await stt.start()
    expect(current().lang).toBe('es-EC')
    current().say('me encanta el rock')
    await expect(stt.stop()).resolves.toEqual({ kind: 'text', text: 'me encanta el rock' })
  })

  it('sin voz entrega texto vacío (el backend repregunta)', async () => {
    const stt = createBrowserStt(FakeRecognition)
    await stt.start()
    current().onerror?.({ error: 'no-speech' })
    await expect(stt.stop()).resolves.toEqual({ kind: 'text', text: '' })
  })

  it('traduce el permiso denegado a un error claro', async () => {
    class Denied extends FakeRecognition {
      override start() {
        queueMicrotask(() => {
          this.onerror?.({ error: 'not-allowed' })
          this.onend?.()
        })
      }
    }
    const stt = createBrowserStt(Denied)
    const error = await stt.start().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(SttError)
    expect((error as SttError).code).toBe('permission-denied')
  })

  it('abort descarta lo escuchado', async () => {
    const stt = createBrowserStt(FakeRecognition)
    await stt.start()
    current().say('algo')
    stt.abort()
    expect(current().aborted).toBe(true)
    await expect(stt.stop()).resolves.toEqual({ kind: 'text', text: '' })
  })
})
