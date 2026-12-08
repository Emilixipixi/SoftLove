import { useEffect, useRef } from 'react'

import { createKawaiiWorld, type WorldLook } from './createKawaiiWorld'

interface Props {
  onError: () => void
  look?: WorldLook | undefined
  /** Cada vez que cambia este número, se lanza la celebración. */
  celebrate?: number | undefined
}

/** Lienzo fijo detrás de toda la landing con el mundo 3D kawaii. Se carga aparte (React.lazy). */
export default function KawaiiWorld({ onError, look, celebrate = 0 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const worldRef = useRef<ReturnType<typeof createKawaiiWorld> | null>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const lite = window.matchMedia('(max-width: 767px)').matches
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let world: ReturnType<typeof createKawaiiWorld>
    try {
      world = createKawaiiWorld(canvas, { ...look, lite, still })
    } catch {
      onError()
      return
    }
    worldRef.current = world
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      world.setScroll(max > 0 ? window.scrollY / max : 0)
    }
    const onPointer = (e: PointerEvent) => {
      world.setPointer((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pointermove', onPointer, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointermove', onPointer)
      world.dispose()
      worldRef.current = null
    }
    // El aspecto se fija al montar; para cambiarlo se vuelve a montar con otra key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onError])

  useEffect(() => {
    if (celebrate > 0) worldRef.current?.burst()
  }, [celebrate])

  return <canvas ref={ref} aria-hidden="true" className="fixed inset-0 -z-10 block size-full" />
}
