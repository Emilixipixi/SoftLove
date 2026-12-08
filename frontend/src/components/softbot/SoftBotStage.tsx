import { Component, lazy, type ReactNode, Suspense, useState } from 'react'

import { SoftBot, type SoftBotProps } from './SoftBot'

const SoftBot3D = lazy(() => import('./three/SoftBot3D'))

let webgl: boolean | null = null
/** Comprueba una vez si el navegador puede dibujar en 3D. */
function supportsWebGL(): boolean {
  if (webgl === null) {
    try {
      const canvas = document.createElement('canvas')
      webgl = Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
    } catch {
      webgl = false
    }
  }
  return webgl
}

// SoftBot siempre en 3D, en cualquier pantalla (pedido de Emilio, 4 de diciembre de 2026).
// El SVG queda solo de respaldo: sin WebGL, si el 3D falla o con VITE_SOFTBOT_3D=off.
function use3D(): boolean {
  return import.meta.env.VITE_SOFTBOT_3D !== 'off' && supportsWebGL()
}

class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/**
 * SoftBot en 3D en todas las pantallas.
 * Si el 3D no carga o WebGL falla, queda el SVG sin romper la pantalla.
 */
export function SoftBotStage(props: SoftBotProps) {
  const can3d = use3D()
  const [failed, setFailed] = useState(false)
  const svg = <SoftBot {...props} />
  if (!can3d || failed) return svg
  return (
    <Fallback fallback={svg}>
      <Suspense fallback={svg}>
        <SoftBot3D
          {...props}
          onError={() => {
            setFailed(true)
          }}
        />
      </Suspense>
    </Fallback>
  )
}
