import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { VoiceContext, type VoiceContextValue } from '../../context/voice'
import type { PublicEvent } from '../../lib/api/types'
import { buildFaq } from './faq'
import { WELCOME_MESSAGE, WelcomeView } from './WelcomeView'

const EVENT: PublicEvent = {
  name: 'Día de la Amistad',
  school: 'Unidad Educativa Demo',
  description: '',
  status: 'active',
  duo_enabled: true,
  voice_ai_enabled: true,
  demo_mode: false,
  max_attempts: 5,
  cooldown_minutes: 15,
  retention_days: 30,
}

function voiceMock(): VoiceContextValue {
  return {
    enabled: true,
    available: true,
    speaking: false,
    subtitle: null,
    setEnabled: vi.fn(),
    say: vi.fn(),
    repeat: vi.fn(),
    stop: vi.fn(),
    unlock: vi.fn(),
  }
}

describe('buildFaq', () => {
  it('usa la configuración real del evento', () => {
    const faq = buildFaq({ maxAttempts: 3, cooldownMinutes: 10, retentionDays: 7, duoEnabled: false })
    const text = faq.map((f) => f.answer).join(' ')
    expect(text).toContain('Hasta 3 conversaciones')
    expect(text).toContain('10 minutos')
    expect(text).toContain('7 días')
    expect(faq.some((f) => f.id === 'duo')).toBe(false)
  })
})

describe('WelcomeView', () => {
  it('SoftBot responde la pregunta frecuente en voz y en texto', async () => {
    const voice = voiceMock()
    render(
      <VoiceContext.Provider value={voice}>
        <WelcomeView event={EVENT} onStart={vi.fn()} />
      </VoiceContext.Provider>,
    )
    expect(screen.getByText(WELCOME_MESSAGE)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '¿Se graba mi voz?' }))
    expect(screen.getByText(/tu audio no se guarda/)).toBeInTheDocument()
    expect(voice.unlock).toHaveBeenCalled()
    expect(voice.say).toHaveBeenCalledWith(expect.stringContaining('tu audio no se guarda'), {
      replacePending: true,
    })
  })

  it('"Comenzar" desbloquea la voz (iOS) y empieza', async () => {
    const voice = voiceMock()
    const onStart = vi.fn()
    render(
      <VoiceContext.Provider value={voice}>
        <WelcomeView event={EVENT} onStart={onStart} />
      </VoiceContext.Provider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Comenzar' }))
    expect(voice.unlock).toHaveBeenCalledOnce()
    expect(onStart).toHaveBeenCalledOnce()
  })

  it('SoftBot habla mientras suena la voz', () => {
    render(
      <VoiceContext.Provider value={{ ...voiceMock(), speaking: true }}>
        <WelcomeView event={EVENT} onStart={vi.fn()} />
      </VoiceContext.Provider>,
    )
    expect(screen.getByRole('img', { name: 'SoftBot hablando' })).toBeInTheDocument()
  })
})
