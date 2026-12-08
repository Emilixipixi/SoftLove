import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { ConsentView } from './ConsentView'

function setup(overrides: Partial<Parameters<typeof ConsentView>[0]> = {}) {
  const props = {
    school: 'Unidad Educativa Demo',
    eventName: 'Día de la Amistad',
    retentionDays: 30,
    joining: false,
    error: null,
    onAccept: vi.fn(),
    onDecline: vi.fn(),
    ...overrides,
  }
  render(<ConsentView {...props} />)
  return props
}

describe('ConsentView', () => {
  it('explica que es voluntario y que el audio no se guarda', () => {
    setup()
    expect(screen.getByText(/voluntaria/)).toBeInTheDocument()
    expect(screen.getByText(/No guardamos tu audio/)).toBeInTheDocument()
    expect(screen.getByText(/30 días/)).toBeInTheDocument()
  })

  it('solo participa si acepta', async () => {
    const props = setup()
    await userEvent.click(screen.getByRole('button', { name: 'No, gracias' }))
    expect(props.onDecline).toHaveBeenCalledOnce()
    expect(props.onAccept).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Acepto y quiero participar' }))
    expect(props.onAccept).toHaveBeenCalledOnce()
  })

  it('muestra el error del ingreso', () => {
    setup({ error: 'Este evento no está abierto.' })
    expect(screen.getByRole('alert')).toHaveTextContent('Este evento no está abierto.')
  })
})
