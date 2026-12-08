import { useCallback, useEffect, useState } from 'react'

import { ApiError } from '../../lib/api/client'
import { participantApi } from '../../lib/api/participant'
import type { Duo } from '../../lib/api/types'

/** Cada cuánto el teléfono pregunta si el amigo ya se unió o confirmó. */
export const DUO_POLL_MS = 2000

const storageKey = (code: string) => `softlove:duo:${code.toUpperCase()}`

function readDuoId(code: string): string | null {
  try {
    return sessionStorage.getItem(storageKey(code))
  } catch {
    return null
  }
}

function saveDuoId(code: string, id: string | null): void {
  try {
    if (id) sessionStorage.setItem(storageKey(code), id)
    else sessionStorage.removeItem(storageKey(code))
  } catch {
    // Sin almacenamiento: al recargar se empieza de nuevo.
  }
}

export function isOpen(duo: Duo | null): boolean {
  return duo?.status === 'waiting' || duo?.status === 'pending_confirmation'
}

function message(error: unknown): string {
  return error instanceof ApiError ? error.message : 'No pudimos conectar. Inténtalo de nuevo.'
}

/** Estado del Modo Dúo de este dispositivo, con consulta periódica mientras está abierto. */
export function useDuo(code: string, token: string | null) {
  const [duoId, setDuoId] = useState<string | null>(() => readDuoId(code))
  const [duo, setDuo] = useState<Duo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const apply = useCallback(
    (next: Duo) => {
      setDuo(next)
      setDuoId(next.id)
      saveDuoId(code, next.id)
      setError(null)
    },
    [code],
  )

  // Retoma el dúo guardado y consulta cada 2 s mientras espera al amigo o su confirmación.
  const open = isOpen(duo)
  useEffect(() => {
    if (!token || !duoId) return
    if (duo && !open) return
    let ignore = false
    const load = () => {
      participantApi.getDuo(token, duoId).then(
        (next) => {
          if (!ignore) setDuo(next)
        },
        () => {
          if (ignore) return
          // El dúo guardado ya no existe (por ejemplo, la universidad borró los datos).
          saveDuoId(code, null)
          setDuoId(null)
          setDuo(null)
        },
      )
    }
    if (!duo) load()
    const timer = window.setInterval(load, DUO_POLL_MS)
    return () => {
      ignore = true
      window.clearInterval(timer)
    }
  }, [token, duoId, duo, open, code])

  const run = useCallback(
    async (action: () => Promise<Duo>) => {
      setBusy(true)
      try {
        apply(await action())
        return true
      } catch (e) {
        setError(message(e))
        return false
      } finally {
        setBusy(false)
      }
    },
    [apply],
  )

  const create = useCallback(() => (token ? run(() => participantApi.createDuo(token)) : Promise.resolve(false)), [run, token])
  const join = useCallback(
    (duoCode: string) => (token ? run(() => participantApi.joinDuo(token, duoCode)) : Promise.resolve(false)),
    [run, token],
  )
  const confirm = useCallback(
    () => (token && duoId ? run(() => participantApi.confirmDuo(token, duoId)) : Promise.resolve(false)),
    [run, token, duoId],
  )
  const cancel = useCallback(
    () => (token && duoId ? run(() => participantApi.cancelDuo(token, duoId)) : Promise.resolve(false)),
    [run, token, duoId],
  )
  /** Volver al inicio del dúo (después de un resultado, cancelación o vencimiento). */
  const reset = useCallback(() => {
    saveDuoId(code, null)
    setDuoId(null)
    setDuo(null)
    setError(null)
  }, [code])

  return {
    duo,
    loading: duoId !== null && duo === null,
    error,
    busy,
    create,
    join,
    confirm,
    cancel,
    reset,
    clearError: () => {
      setError(null)
    },
  }
}
