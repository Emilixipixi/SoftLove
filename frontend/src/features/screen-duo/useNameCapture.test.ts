import { act, renderHook } from '@testing-library/react'
import { createElement, type ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { VoiceContext } from '../../context/voice'
import { ASK_NAME, nameFromSpeech, useNameCapture } from './useNameCapture'

describe('nombre dicho en voz alta', () => {
  it('se queda solo con el nombre, sin la frase de entrada', () => {
    expect(nameFromSpeech('me llamo ana')).toBe('Ana')
    expect(nameFromSpeech('Hola, soy Leo')).toBe('Leo')
    expect(nameFromSpeech('mi nombre es ana maría')).toBe('Ana María')
    expect(nameFromSpeech('Valentina')).toBe('Valentina')
  })

  it('quita números y símbolos y usa como máximo dos palabras', () => {
    expect(nameFromSpeech('soy Juan Pablo Ortiz Vega')).toBe('Juan Pablo')
    expect(nameFromSpeech('me llamo 0987654321')).toBe('')
  })
})

describe('SoftBot pregunta los nombres por turnos', () => {
  function setup(heard: string[]) {
    const say = vi.fn()
    const stt = {
      mode: 'browser' as const,
      start: () => Promise.resolve(),
      stop: () => Promise.resolve({ kind: 'text' as const, text: heard.shift() ?? '' }),
      abort: () => undefined,
    }
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(
        VoiceContext.Provider,
        {
          value: {
            enabled: true,
            available: true,
            speaking: false,
            subtitle: null,
            setEnabled: vi.fn(),
            say,
            repeat: vi.fn(),
            stop: vi.fn(),
            unlock: vi.fn(),
          },
        },
        children,
      )
    const onDone = vi.fn()
    const view = renderHook(() => useNameCapture(stt, onDone), { wrapper })
    return { view, say, onDone }
  }

  async function speak(view: ReturnType<typeof setup>['view']) {
    await act(async () => {
      await view.result.current.startListening()
    })
    await act(async () => {
      await view.result.current.stopListening()
    })
  }

  it('primero al jugador 1, luego al 2, y entrega los dos nombres', async () => {
    const { view, say, onDone } = setup(['me llamo ana', 'soy leo'])
    act(() => {
      view.result.current.begin()
    })
    expect(say).toHaveBeenLastCalledWith(ASK_NAME.A)
    await speak(view)
    expect(view.result.current.step).toBe('B')
    expect(say).toHaveBeenLastCalledWith(`¡Hola, Ana! ${ASK_NAME.B}`)
    await speak(view)
    expect(view.result.current.step).toBe('done')
    expect(onDone).toHaveBeenCalledWith({ A: 'Ana', B: 'Leo' })
  })

  it('si no entiende dos veces, ofrece escribir el nombre', async () => {
    const { view } = setup(['', '1234'])
    act(() => {
      view.result.current.begin()
    })
    await speak(view)
    expect(view.result.current.offerWriting).toBe(false)
    await speak(view)
    expect(view.result.current.offerWriting).toBe(true)
    act(() => {
      view.result.current.accept('Mia')
    })
    expect(view.result.current.names.A).toBe('Mia')
    expect(view.result.current.step).toBe('B')
  })
})
