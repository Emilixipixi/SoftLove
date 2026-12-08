import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { SoftBot } from './SoftBot'
import { SOFTBOT_STATES, type SoftBotState } from './states'

function parts(state: SoftBotState): string[] {
  const { container } = render(<SoftBot state={state} />)
  return Array.from(container.querySelectorAll('[data-part]')).map((el) => el.getAttribute('data-part') ?? '')
}

describe('SoftBot', () => {
  it('es una imagen accesible que anuncia su estado', () => {
    render(<SoftBot state="thinking" />)
    expect(screen.getByRole('img', { name: 'SoftBot pensando' })).toBeInTheDocument()
  })

  it('se oculta a lectores de pantalla cuando es decorativo', () => {
    render(<SoftBot decorative />)
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('mantiene la proporción y no repite ids de gradientes', () => {
    const { container } = render(
      <>
        <SoftBot size={120} />
        <SoftBot size={120} />
      </>,
    )
    expect(container.querySelector('svg')).toHaveAttribute('height', '140')
    const ids = Array.from(container.querySelectorAll('[id]')).map((el) => el.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('renderiza los 8 estados', () => {
    for (const state of SOFTBOT_STATES) {
      const { container, unmount } = render(<SoftBot state={state} />)
      expect(container.querySelector('svg')).toHaveAttribute('data-state', state)
      unmount()
    }
  })

  it('cada estado muestra sus detalles propios', () => {
    expect(parts('talking')).toContain('mouth-talk')
    expect(parts('listening')).toContain('waves')
    expect(parts('thinking')).toEqual(expect.arrayContaining(['dots', 'mouth-flat']))
    expect(parts('excited')).toEqual(expect.arrayContaining(['sparkles', 'eyes-arc']))
    expect(parts('surprised')).toContain('mouth-o')
    expect(parts('idle')).toEqual(expect.arrayContaining(['eyes-round', 'mouth-smile']))
    expect(parts('idle')).not.toContain('waves')
  })
})

describe('SoftBot anime y selector 3D', () => {
  it('tiene cejas, rubor y antena con corazón', () => {
    expect(parts('idle')).toEqual(expect.arrayContaining(['brows', 'blush', 'antenna']))
  })

  it('sin pantalla grande o sin WebGL muestra el SVG (los tests no tienen WebGL)', async () => {
    const { SoftBotStage } = await import('./SoftBotStage')
    // jsdom no trae matchMedia: se simula una pantalla grande.
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn((query: string) => ({
        matches: true,
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      })),
    })
    const { container } = render(<SoftBotStage state="waving" theme="pareja" />)
    expect(container.querySelector('svg')).toHaveAttribute('data-theme', 'pareja')
    expect(container.querySelector('[data-render="3d"]')).toBeNull()
    Reflect.deleteProperty(window, 'matchMedia')
  })
})
