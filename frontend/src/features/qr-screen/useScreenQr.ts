import { useEffect, useState } from 'react'

import { useLiveQr } from '../live/useLiveQr'

/** Cada cuánto se vuelve a pedir el QR: si el túnel cambia de dirección, el proyector se entera solo. */
export const QR_REFRESH_MS = 15_000

/**
 * QR del proyector que se renueva solo. El backend arma el QR con la dirección pública del
 * momento, así que basta con volver a pedirlo cada cierto tiempo.
 */
export function useScreenQr(eventId: string, token: string | null, code: string | undefined) {
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => {
      setTick((t) => t + 1)
    }, QR_REFRESH_MS)
    return () => {
      window.clearInterval(id)
    }
  }, [])

  // useLiveQr vuelve a descargar el QR cuando cambia su tercer parámetro.
  return useLiveQr(eventId, token, code ? `${code}:${String(tick)}` : undefined)
}
