import { useEffect, useState } from 'react'

/** Descarga el QR real (SVG generado por el backend) usando el token de Live. */
export function useLiveQr(eventId: string, token: string | null, joinUrl: string | undefined) {
  const [src, setSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!token || !joinUrl) return
    const controller = new AbortController()
    let objectUrl: string | null = null
    fetch(`/api/v1/live/${encodeURIComponent(eventId)}/qr.svg`, {
      headers: { 'X-Live-Token': token },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status))
        objectUrl = URL.createObjectURL(await response.blob())
        setSrc(objectUrl)
        setFailed(false)
      })
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === 'AbortError')) setFailed(true)
      })
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
    // joinUrl entra en las dependencias: si cambia la URL pública, se pide el QR nuevo.
  }, [eventId, token, joinUrl])

  return { src, failed }
}
