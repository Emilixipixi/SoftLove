import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiRequest } from './client'

function mockFetch(response: Response | Error) {
  const fn = vi.fn<typeof fetch>()
  if (response instanceof Error) fn.mockRejectedValue(response)
  else fn.mockResolvedValue(response)
  vi.stubGlobal('fetch', fn)
  return fn
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('apiRequest', () => {
  it('devuelve el JSON y envía el cuerpo como JSON', async () => {
    const fn = mockFetch(new Response(JSON.stringify({ ok: true }), { status: 200 }))
    await expect(apiRequest('/api/x', { method: 'POST', body: { a: 1 } })).resolves.toEqual({ ok: true })
    const init = fn.mock.calls[0]?.[1]
    expect(init?.body).toBe('{"a":1}')
  })

  it('convierte el formato de error del backend en ApiError', async () => {
    mockFetch(
      new Response(
        JSON.stringify({
          error: { code: 'COOLDOWN_ACTIVE', message: 'Tómate un respiro.', details: { retry_after_seconds: 90 } },
        }),
        { status: 409 },
      ),
    )
    const error = await apiRequest('/api/x').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, code: 'COOLDOWN_ACTIVE', details: { retry_after_seconds: 90 } })
  })

  it('informa un error de red legible', async () => {
    mockFetch(new TypeError('Failed to fetch'))
    await expect(apiRequest('/api/x')).rejects.toMatchObject({ code: 'NETWORK_ERROR', status: 0 })
  })

  it('acepta respuestas 204 sin cuerpo', async () => {
    mockFetch(new Response(null, { status: 204 }))
    await expect(apiRequest('/api/x', { method: 'PUT' })).resolves.toBeUndefined()
  })
})
