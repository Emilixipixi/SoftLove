import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { readAdminSession } from '../../lib/adminSession'
import { adminApi, type EventDetail } from '../../lib/api/admin'
import { ApiError } from '../../lib/api/client'
import { AdminLoginPage } from './AdminLoginPage'
import { DangerPanel } from './DangerPanel'
import { EventsPage } from './EventsPage'
import { liveUrlForThisBrowser } from './liveUrl'

const event = { id: 'e1', code: 'SLABC1234' } as EventDetail

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin/eventos" element={<EventsPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Panel admin', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sin sesión, el panel manda al login', () => {
    renderAt('/admin/eventos')
    expect(screen.getByRole('heading', { name: 'Panel del administrador' })).toBeInTheDocument()
  })

  it('muestra el error de credenciales y no guarda sesión', async () => {
    vi.spyOn(adminApi, 'login').mockRejectedValue(
      new ApiError(401, 'INVALID_CREDENTIALS', 'Usuario o contraseña incorrectos.'),
    )
    renderAt('/admin/login')
    await userEvent.type(screen.getByLabelText('Usuario'), 'admin')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'mala')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('incorrectos')
    expect(screen.getByText(/esos datos no coinciden/)).toBeInTheDocument()
    expect(readAdminSession()).toBeNull()
  })

  it('con login correcto guarda la sesión y abre los eventos', async () => {
    vi.spyOn(adminApi, 'login').mockResolvedValue({
      access_token: 'jwt',
      token_type: 'bearer',
      expires_in: 1800,
      username: 'admin',
    })
    vi.spyOn(adminApi, 'events').mockResolvedValue([])
    vi.spyOn(adminApi, 'schools').mockResolvedValue([])
    renderAt('/admin/login')
    await userEvent.type(screen.getByLabelText('Usuario'), 'admin')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'buena')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByText('Todavía no hay eventos')).toBeInTheDocument()
    expect(readAdminSession()?.token).toBe('jwt')
  })

  it('borrar datos exige escribir el código exacto', async () => {
    const remove = vi.spyOn(adminApi, 'deleteData').mockResolvedValue({ participants_deleted: 3 })
    const onDeleted = vi.fn()
    render(<DangerPanel event={event} onDeleted={onDeleted} />)
    const button = screen.getByRole('button', { name: /Eliminar todos los datos/ })
    expect(button).toBeDisabled()
    await userEvent.type(screen.getByLabelText(/Escribe el código/), 'slabc1234')
    expect(button).toBeEnabled()
    await userEvent.click(button)
    expect(remove).toHaveBeenCalledWith('e1', 'slabc1234')
    expect(await screen.findByRole('status')).toHaveTextContent('3 dispositivos')
    expect(onDeleted).toHaveBeenCalled()
  })
})

describe('Enlace de Live', () => {
  it('usa la dirección actual aunque PUBLIC_BASE_URL sea un túnel viejo', () => {
    const url = liveUrlForThisBrowser('https://viejo.trycloudflare.com/live/abc#k=token123')
    expect(url).toBe(`${window.location.origin}/live/abc#k=token123`)
  })
})
