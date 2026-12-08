import { lazy, Suspense, useCallback, useState } from 'react'

import { KawaiiSky } from './KawaiiSky'
import type { WorldLook } from './world/createKawaiiWorld'

const KawaiiWorld = lazy(() => import('./world/KawaiiWorld'))

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

/** Elige el mundo 3D si el navegador puede; si no (o si falla), un cielo plano. */
export function WorldBackdrop({
  look,
  celebrate,
  night = false,
}: {
  look?: WorldLook
  celebrate?: number
  /** Cielo de noche (pantalla Live): el respaldo sin 3D también es oscuro. */
  night?: boolean
}) {
  const sky = <KawaiiSky variant={night ? 'noche' : 'dia'} />
  const [failed, setFailed] = useState(() => !supportsWebGL() || import.meta.env.VITE_SOFTBOT_3D === 'off')
  const onError = useCallback(() => {
    setFailed(true)
  }, [])
  if (failed) return sky
  return (
    <Suspense fallback={sky}>
      <KawaiiWorld onError={onError} look={look} celebrate={celebrate} />
    </Suspense>
  )
}
