import { describe, expect, it } from 'vitest'

import type { ScreenDuoQuestion } from '../../lib/api/screenDuo'
import { cleanName, questionSpeech } from './duoText'

const question: ScreenDuoQuestion = {
  index: 1,
  prompt: '¿Qué harías en un día sin clases?',
  topic: 'Tiempo libre',
  source: 'ia',
}

describe('Dúo en pantalla', () => {
  it('limpia los apodos: sin números, símbolos ni más de 20 letras', () => {
    expect(cleanName('  Ana 0987654321 @ana ')).toBe('Ana ana')
    expect(cleanName('Maximiliano Alejandro Torres')).toHaveLength(20)
  })

  it('pregunta primero a uno y luego al otro por su nombre, sin opciones', () => {
    expect(questionSpeech(question, 'Ana', true)).toBe('Ana, ¿qué harías en un día sin clases?')
    expect(questionSpeech(question, 'Leo', false)).toBe('Y tú, Leo, ¿qué dices? ¿Qué harías en un día sin clases?')
  })
})

describe('cuando no se detecta respuesta', () => {
  it('SoftBot lo dice hablando, no gasta IA y a la segunda ofrece escribir', async () => {
    const { act, renderHook } = await import('@testing-library/react')
    const { createElement } = await import('react')
    const { vi } = await import('vitest')
    const { VoiceContext } = await import('../../context/voice')
    const { screenDuoApi } = await import('../../lib/api/screenDuo')
    const { useScreenDuo } = await import('./useScreenDuo')
    const { NOT_DETECTED, OFFER_WRITING } = await import('./duoText')

    vi.spyOn(screenDuoApi, 'start').mockResolvedValue({
      session_id: 's',
      total_questions: 5,
      event_name: 'Demo',
      ai_enabled: true,
      mode: 'amistad',
    })
    vi.spyOn(screenDuoApi, 'modes').mockResolvedValue({ event_name: 'Demo', modes: ['amistad'] })
    vi.spyOn(screenDuoApi, 'question').mockResolvedValue(question)
    const answer = vi.spyOn(screenDuoApi, 'answer')
    const say = vi.fn()
    const stt = {
      mode: 'browser' as const,
      start: () => Promise.resolve(),
      stop: () => Promise.resolve({ kind: 'text' as const, text: '' }),
      abort: () => undefined,
    }
    const wrapper = ({ children }: { children: React.ReactNode }) =>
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
    const { result } = renderHook(() => useScreenDuo('SLTEST', stt), { wrapper })
    act(() => {
      result.current.chooseMode('amistad')
    })
    await act(async () => {
      await result.current.start({ A: 'Ana', B: 'Leo' })
    })
    for (let i = 0; i < 2; i += 1) {
      await act(async () => {
        await result.current.startListening()
      })
      await act(async () => {
        await result.current.stopListening()
      })
    }
    const spoken = say.mock.calls.map((c) => String(c[0]))
    expect(spoken).toContain(NOT_DETECTED('Ana'))
    expect(spoken).toContain(OFFER_WRITING('Ana'))
    expect(result.current.showText).toBe(true)
    expect(answer).not.toHaveBeenCalled()
    vi.restoreAllMocks()
  })
})

describe('modos', () => {
  it('pide los modos del evento y empieza la partida con el modo elegido', async () => {
    const { act, renderHook, waitFor } = await import('@testing-library/react')
    const { createElement } = await import('react')
    const { vi } = await import('vitest')
    const { VoiceContext } = await import('../../context/voice')
    const { screenDuoApi } = await import('../../lib/api/screenDuo')
    const { useScreenDuo } = await import('./useScreenDuo')

    vi.spyOn(screenDuoApi, 'modes').mockResolvedValue({ event_name: 'Demo', modes: ['amistad', 'crush', 'pareja'] })
    const start = vi.spyOn(screenDuoApi, 'start').mockResolvedValue({
      session_id: 's',
      total_questions: 5,
      event_name: 'Demo',
      ai_enabled: false,
      mode: 'pareja',
    })
    vi.spyOn(screenDuoApi, 'question').mockResolvedValue(question)
    const say = vi.fn()
    const wrapper = ({ children }: { children: React.ReactNode }) =>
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
    const { result } = renderHook(() => useScreenDuo('SLTEST', null), { wrapper })
    await waitFor(() => {
      expect(result.current.modes).toEqual(['amistad', 'crush', 'pareja'])
    })
    act(() => {
      result.current.chooseMode('pareja')
    })
    expect(result.current.mode).toBe('pareja')
    await act(async () => {
      await result.current.start({ A: 'Ana', B: 'Leo' })
    })
    expect(start).toHaveBeenCalledWith('SLTEST', 'pareja')
    expect(say.mock.calls.map((c) => String(c[0])).join(' ')).toContain('compatibilidad de pareja')
    act(() => {
      result.current.reset()
    })
    expect(result.current.mode).toBeNull()
    vi.restoreAllMocks()
  })
})
