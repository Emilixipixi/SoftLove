import { act, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { participantApi } from '../../lib/api/participant'
import type { Duo } from '../../lib/api/types'
import { DuoResultView, DuoStart } from './DuoViews'
import { DUO_POLL_MS, useDuo } from './useDuo'

function duo(partial: Partial<Duo> = {}): Duo {
  return {
    id: 'd1',
    status: 'waiting',
    role: 'host',
    code: 'ABC234',
    expires_at: new Date(Date.now() + 600_000).toISOString(),
    partner_joined: false,
    me_confirmed: false,
    partner_confirmed: false,
    result: null,
    ...partial,
  }
}

describe('DuoStart', () => {
  it('normaliza el código y solo deja unirse con 6 caracteres', async () => {
    const onJoin = vi.fn()
    render(<DuoStart busy={false} onCreate={vi.fn()} onJoin={onJoin} />)
    const input = screen.getByLabelText('Tengo un código')
    const join = screen.getByRole('button', { name: 'Unirme' })
    await userEvent.type(input, 'ab-c2')
    expect(join).toBeDisabled()
    await userEvent.type(input, '34')
    expect(input).toHaveValue('ABC234')
    await userEvent.click(join)
    expect(onJoin).toHaveBeenCalledWith('ABC234')
  })
})

describe('DuoResultView', () => {
  it('muestra la afinidad, lo común y una actividad, con lenguaje de amistad', () => {
    render(
      <DuoResultView
        result={{
          affinity: 72,
          common: [{ category_label: 'Música', label: 'Rock', icon: 'guitar' }],
          differences: ['En música tienen gustos distintos: pueden recomendarse canciones.'],
          suggestion: 'Armar una playlist compartida.',
          softbot_message: '¡Tienen bastante en común!',
        }}
      />,
    )
    expect(screen.getByRole('img', { name: /72 por ciento/ })).toBeInTheDocument()
    expect(screen.getByText('Rock')).toBeInTheDocument()
    expect(screen.getByText('Armar una playlist compartida.')).toBeInTheDocument()
    expect(document.body.textContent.toLowerCase()).not.toMatch(/\b(pareja|química|match|romántic)/)
  })
})

describe('useDuo', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('crea el código y consulta cada 2 s hasta que el amigo confirma', async () => {
    vi.useFakeTimers()
    vi.spyOn(participantApi, 'createDuo').mockResolvedValue(duo())
    const poll = vi
      .spyOn(participantApi, 'getDuo')
      .mockResolvedValueOnce(duo({ status: 'pending_confirmation', code: null, partner_joined: true }))
      .mockResolvedValue(duo({ status: 'cancelled', code: null }))
    const { result } = renderHook(() => useDuo('SLTEST', 't'))
    await act(async () => {
      await result.current.create()
    })
    expect(result.current.duo?.code).toBe('ABC234')
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DUO_POLL_MS)
    })
    expect(poll).toHaveBeenCalledWith('t', 'd1')
    expect(result.current.duo?.status).toBe('pending_confirmation')
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DUO_POLL_MS)
    })
    expect(result.current.duo?.status).toBe('cancelled')
    const calls = poll.mock.calls.length
    // Cerrado: deja de consultar.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(DUO_POLL_MS * 3)
    })
    expect(poll.mock.calls.length).toBe(calls)
  })

  it('muestra el error del servidor (por ejemplo, código vencido)', async () => {
    const { ApiError } = await import('../../lib/api/client')
    vi.spyOn(participantApi, 'joinDuo').mockRejectedValue(
      new ApiError(404, 'DUO_NOT_FOUND', 'Ese código no existe o ya venció. Pide uno nuevo.'),
    )
    const { result } = renderHook(() => useDuo('SLTEST', 't'))
    await act(async () => {
      await result.current.join('ZZZ999')
    })
    expect(result.current.error).toMatch(/venció/)
  })
})
