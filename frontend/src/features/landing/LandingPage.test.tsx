import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeAll, describe, expect, it } from 'vitest'

import { LandingPage } from './LandingPage'

beforeAll(() => {
  // jsdom no implementa IntersectionObserver (lo usa la aparición al hacer scroll).
  class Observer {
    observe() {
      return undefined
    }
    unobserve() {
      return undefined
    }
    disconnect() {
      return undefined
    }
  }
  Object.defineProperty(window, 'IntersectionObserver', { value: Observer, writable: true })
})

describe('LandingPage', () => {
  it('tiene todas las secciones del documento rector', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    )
    for (const name of [
      /Lo que tu grupo tiene en común/,
      '¿Cómo funciona?',
      'Conoce a SoftBot',
      'Compárate con un amigo, solo si los dos quieren',
      'Privacidad y seguridad para colegios',
    ]) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument()
    }
  })

  it('cada enlace interno apunta a una sección que existe (sin botones decorativos)', () => {
    const { container } = render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    )
    const anchors = Array.from(container.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'))
    expect(anchors.length).toBeGreaterThan(0)
    for (const anchor of anchors) {
      const id = anchor.getAttribute('href')?.slice(1) ?? ''
      expect(container.querySelector(`#${id}`), `falta la sección #${id}`).not.toBeNull()
    }
  })

  it('usa lenguaje de amistad, nunca de pareja', () => {
    const { container } = render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    )
    const text = container.textContent.toLowerCase()
    // Palabras completas: "no empareja" es correcto y no debe contar como "pareja".
    for (const word of ['pareja', 'parejas', 'citas', 'romántico', 'romántica', 'química', 'match']) {
      expect(text, word).not.toMatch(new RegExp(`(^|[^a-záéíóúñ])${word}([^a-záéíóúñ]|$)`))
    }
  })
})
