import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { cleanEventCode, PlayDuoSection } from './PlayDuoSection'

describe('Invitación a jugar', () => {
  it('limpia el código del evento', () => {
    expect(cleanEventCode(' slbq-reyzy ')).toBe('SLBQREYZY')
  })

  it('lleva directo al Dúo del evento', () => {
    render(
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<PlayDuoSection />} />
          <Route path="/e/:code" element={<p>Juego abierto</p>} />
        </Routes>
      </MemoryRouter>,
    )
    fireEvent.change(screen.getByLabelText('Código del evento'), { target: { value: 'slbqreyzy' } })
    fireEvent.click(screen.getByRole('button', { name: 'Jugar ahora' }))
    expect(screen.getByText('Juego abierto')).toBeInTheDocument()
  })

  it('pide el código si está vacío', () => {
    render(
      <MemoryRouter>
        <PlayDuoSection />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Jugar ahora' }))
    expect(screen.getByRole('alert')).toHaveTextContent('código del evento')
  })
})
