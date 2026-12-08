import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { OptionCard } from './OptionCard'

describe('OptionCard', () => {
  it('es un botón accesible que indica si está elegido', async () => {
    const onSelect = vi.fn()
    render(<OptionCard label="Pop" icon="music" selected={false} onSelect={onSelect} />)
    const button = screen.getByRole('button', { name: 'Pop' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(button)
    expect(onSelect).toHaveBeenCalledOnce()
  })

  it('usa un icono de respaldo si el nombre no existe', () => {
    render(<OptionCard label="Otra" icon="no-existe" selected onSelect={() => undefined} />)
    expect(screen.getByRole('button', { name: 'Otra' })).toHaveAttribute('aria-pressed', 'true')
  })
})
