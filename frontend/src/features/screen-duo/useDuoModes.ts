import { useEffect, useState } from 'react'

import { ApiError } from '../../lib/api/client'
import { type DuoMode, screenDuoApi } from '../../lib/api/screenDuo'

/** Modos que permite el evento: Amistad siempre; Crush y Pareja si el evento los activa. */
export function useDuoModes(eventCode: string, onError: (message: string) => void): DuoMode[] {
  const [modes, setModes] = useState<DuoMode[]>(['amistad'])
  useEffect(() => {
    let alive = true
    screenDuoApi
      .modes(eventCode)
      .then((r) => {
        if (alive) setModes(r.modes)
      })
      .catch((e: unknown) => {
        if (alive && e instanceof ApiError) onError(e.message)
      })
    return () => {
      alive = false
    }
  }, [eventCode, onError])
  return modes
}
