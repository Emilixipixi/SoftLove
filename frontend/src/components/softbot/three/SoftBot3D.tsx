import { useEffect, useRef } from 'react'

import { STATE_LABEL, type SoftBotState } from '../states'
import type { SoftBotThemeName } from '../themes'
import { createSoftBotScene, type SoftBotFinish, type SoftBotScene } from './softbotScene'

export interface SoftBot3DProps {
  state?: SoftBotState
  /** Ancho en píxeles (el alto mantiene la proporción del SVG, 240 x 280). */
  size?: number
  className?: string
  label?: string
  decorative?: boolean
  theme?: SoftBotThemeName
  finish?: SoftBotFinish | undefined
  /** Si falla WebGL, el selector muestra el SVG. */
  onError?: () => void
}

/**
 * SoftBot en 3D (Three.js) en todas las pantallas, también en celulares (pedido de Emilio,
 * 4 de diciembre de 2026). Se carga aparte (import diferido) y deja de dibujar cuando no se ve.
 */
export default function SoftBot3D({
  state = 'idle',
  size = 240,
  className = '',
  label,
  decorative = false,
  theme = 'softlove',
  // Diseño kawaii aprobado: es el acabado por defecto en toda la app.
  finish = 'kawaii',
  onError,
}: SoftBot3DProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<SoftBotScene | null>(null)

  // La escena se crea una sola vez; estado y tema se actualizan sin recrearla.
  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    let scene: SoftBotScene
    try {
      scene = createSoftBotScene(canvas, wrap.clientWidth || size, wrap.clientHeight || (size * 280) / 240, finish)
    } catch {
      onError?.()
      return
    }
    sceneRef.current = scene

    const observer = new ResizeObserver(() => {
      scene.resize(wrap.clientWidth, wrap.clientHeight)
    })
    observer.observe(wrap)
    // Fuera de pantalla no se dibuja: importante ahora que el 3D también va en celulares.
    const visibility =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(([entry]) => {
            scene.setActive(Boolean(entry?.isIntersecting) && !document.hidden)
          })
        : null
    visibility?.observe(wrap)
    const onVisibility = () => {
      scene.setActive(!document.hidden)
    }
    document.addEventListener('visibilitychange', onVisibility)
    // La cabeza sigue al puntero en toda la pantalla.
    const onMove = (e: PointerEvent) => {
      const box = wrap.getBoundingClientRect()
      const x = (e.clientX - (box.left + box.width / 2)) / (window.innerWidth / 2)
      const y = (e.clientY - (box.top + box.height / 3)) / (window.innerHeight / 2)
      scene.setPointer(x, y)
    }
    const onLeave = () => {
      scene.setPointer(0, 0)
    }
    const onLost = (e: Event) => {
      e.preventDefault()
      onError?.()
    }
    window.addEventListener('pointermove', onMove)
    document.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('webglcontextlost', onLost)
    return () => {
      observer.disconnect()
      visibility?.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('webglcontextlost', onLost)
      scene.dispose()
      sceneRef.current = null
    }
    // Se crea una sola vez por montaje: tamaño, estado y tema llegan por otros caminos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Declarados después de crear la escena: también corren al montar y la dejan al día.
  useEffect(() => {
    sceneRef.current?.setState(state)
  }, [state])
  useEffect(() => {
    sceneRef.current?.setTheme(theme)
  }, [theme])

  return (
    <div
      ref={wrapRef}
      className={className}
      // Como el SVG: el ancho de la clase (w-...) manda; si no hay, se usa size.
      style={{ maxWidth: '100%', aspectRatio: '240 / 280', ...(/(^|\s)w-/.test(className) ? {} : { width: size }) }}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : (label ?? `SoftBot ${STATE_LABEL[state]}`)}
      aria-hidden={decorative ? true : undefined}
      data-state={state}
      data-theme={theme}
      data-render="3d"
    >
      <canvas ref={canvasRef} className="block size-full" />
    </div>
  )
}
