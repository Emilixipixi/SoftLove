import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { participantApi } from '../../lib/api/participant'
import type { Turn } from '../../lib/api/types'
import { CONFIRM_DELAY_MS, useVoiceTurn } from './useVoiceTurn'

function turn(partial: Partial<Turn>): Turn {
  return {
    action: 'reprompt',
    option_id: null,
    option_label: null,
    softbot_reply: 'Mmm, no te entendí bien.',
    safety_flag: 'none',
    ...partial,
  }
}

function setup(questionId = 'q1') {
  const onConfirmed = vi.fn()
  const hook = renderHook(
    ({ q }: { q: string }) =>
      useVoiceTurn({ token: 't', attemptId: 'a', questionId: q, enabled: true, stt: null, onConfirmed }),
    { initialProps: { q: questionId } },
  )
  return { ...hook, onConfirmed }
}

async function flush() {
  await act(async () => {
    await Promise.resolve()
  })
}

describe('useVoiceTurn', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('confirma y guarda solo después de 2 segundos', async () => {
    vi.spyOn(participantApi, 'turn').mockResolvedValue(
      turn({ action: 'confirm', option_id: 'rock', option_label: 'Rock', softbot_reply: 'Rock, buena' }),
    )
    const { result, onConfirmed } = setup()
    act(() => {
      result.current.submitText('me gusta el rock')
    })
    await flush()
    expect(result.current.phase).toEqual({ kind: 'confirm', optionId: 'rock', label: 'Rock' })
    expect(result.current.highlightedOptionId).toBe('rock')
    expect(result.current.botState).toBe('happy')
    expect(onConfirmed).not.toHaveBeenCalled()
    act(() => {
      vi.advanceTimersByTime(CONFIRM_DELAY_MS)
    })
    expect(onConfirmed).toHaveBeenCalledWith('rock')
  })

  it('"Cambiar" cancela el guardado automático', async () => {
    vi.spyOn(participantApi, 'turn').mockResolvedValue(
      turn({ action: 'confirm', option_id: 'rock', option_label: 'Rock' }),
    )
    const { result, onConfirmed } = setup()
    act(() => {
      result.current.submitText('rock')
    })
    await flush()
    act(() => {
      result.current.cancelConfirm()
      vi.advanceTimersByTime(CONFIRM_DELAY_MS * 2)
    })
    expect(onConfirmed).not.toHaveBeenCalled()
    expect(result.current.phase.kind).toBe('idle')
  })

  it('repregunta una vez y el segundo turno va marcado como reintento', async () => {
    const spy = vi
      .spyOn(participantApi, 'turn')
      .mockResolvedValueOnce(turn({ action: 'reprompt' }))
      .mockResolvedValueOnce(turn({ action: 'fallback', softbot_reply: 'Elige una opción.' }))
    const { result } = setup()
    act(() => {
      result.current.submitText('no sé')
    })
    await flush()
    expect(result.current.retry).toBe(true)
    expect(result.current.botState).toBe('surprised')
    act(() => {
      result.current.submitText('eh')
    })
    await flush()
    expect(spy.mock.calls[1]?.[2]).toMatchObject({ retry: true })
    expect(result.current.useCards).toBe(true)
  })

  it('al cambiar de pregunta se olvida el turno anterior', async () => {
    vi.spyOn(participantApi, 'turn').mockResolvedValue(
      turn({ action: 'confirm', option_id: 'rock', option_label: 'Rock' }),
    )
    const { result, rerender, onConfirmed } = setup()
    act(() => {
      result.current.submitText('rock')
    })
    await flush()
    rerender({ q: 'q2' })
    expect(result.current.phase.kind).toBe('idle')
    act(() => {
      vi.advanceTimersByTime(CONFIRM_DELAY_MS)
    })
    expect(onConfirmed).not.toHaveBeenCalled()
  })

  it('si el backend falla, pide usar las tarjetas', async () => {
    vi.spyOn(participantApi, 'turn').mockRejectedValue(new Error('red'))
    const { result } = setup()
    act(() => {
      result.current.submitText('rock')
    })
    await flush()
    expect(result.current.phase.kind).toBe('error')
    expect(result.current.useCards).toBe(true)
  })
})
