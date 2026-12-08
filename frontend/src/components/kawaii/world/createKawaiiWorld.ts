import * as THREE from 'three'

import { placeItems } from './layout'
import { createMakers } from './makers'
import { skyTexture } from './shapes'
import type { KawaiiWorld, WorldOptions } from './types'

export type { KawaiiWorld, WorldKind, WorldLook } from './types'

/**
 * Mundo 3D kawaii de fondo para la landing: corazones, estrellas, nubes, monedas, donas y planetas
 * de juguete flotando en un cielo pastel. La cámara baja con el scroll (como avanzar por un nivel)
 * y se inclina un poco con el mouse. Todo es decorativo.
 */

export function createKawaiiWorld(canvas: HTMLCanvasElement, options: WorldOptions): KawaiiWorld {
  const { lite, still } = options
  const sky = options.sky ?? ['#e6dcff', '#ffeaf4', '#fff4dc']
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(lite ? 1.25 : 1.75, window.devicePixelRatio || 1))
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  scene.background = skyTexture(sky)
  // Con "ambient" (Live) la niebla empieza antes: los objetos quedan suaves detrás de los datos.
  scene.fog = new THREE.Fog(new THREE.Color(sky[1]), options.ambient ? 20 : 26, options.ambient ? 46 : 60)

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
  camera.position.set(0, 0, 24)

  scene.add(new THREE.HemisphereLight(0xffffff, 0xffd6ea, 1.6))
  const sun = new THREE.DirectionalLight(0xffffff, 2.2)
  sun.position.set(6, 10, 8)
  scene.add(sun)

  const disposables: { dispose: () => void }[] = []
  const makers = createMakers(options, disposables)
  const DEPTH = options.depth ?? 46
  const items = placeItems(scene, makers, options, DEPTH)

  const resize = () => {
    const w = window.innerWidth
    const h = window.innerHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)

  let scroll = 0
  const pointer = new THREE.Vector2()
  const clock = new THREE.Clock()
  let frame = 0

  // Al aparecer, cada objeto "brota" con un pequeño rebote (escala con sobrepaso).
  const backOut = (x: number) => {
    const c = 1.9
    return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2)
  }
  if (!still) for (const it of items) it.obj.scale.setScalar(0.0001)

  // Celebración: piezas que salen disparadas desde el centro y caen con gravedad.
  interface Bit {
    obj: THREE.Object3D
    vel: THREE.Vector3
    spin: number
    life: number
  }
  const bits: Bit[] = []
  const burstKinds = (['heart', 'star', 'coin'] as const).filter((k) => !options.kinds || options.kinds.includes(k))
  const burst = () => {
    if (still) return
    for (let i = 0; i < (lite ? 14 : 26); i++) {
      const kind = burstKinds[i % Math.max(1, burstKinds.length)] ?? 'star'
      const obj = makers[kind]()
      obj.scale.setScalar(0.45 + Math.random() * 0.25)
      obj.position.set(camera.position.x, camera.position.y - 1, 6)
      const a = Math.random() * Math.PI * 2
      const v = 7 + Math.random() * 6
      scene.add(obj)
      bits.push({
        obj,
        vel: new THREE.Vector3(Math.cos(a) * v, Math.abs(Math.sin(a)) * v + 6, (Math.random() - 0.5) * 4),
        spin: (Math.random() - 0.5) * 10,
        life: 2.4,
      })
    }
  }

  const draw = (dt: number, t: number) => {
    const targetY = -scroll * (DEPTH - 10)
    const ease = still ? 1 : Math.min(1, dt * 4)
    camera.position.y += (targetY - camera.position.y) * ease
    camera.position.x += (pointer.x * 1.4 - camera.position.x) * ease
    camera.lookAt(camera.position.x * 0.4, camera.position.y + pointer.y * 0.6, 0)
    if (!still) {
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i]
        if (!b) continue
        b.life -= dt
        b.vel.y -= 18 * dt
        b.obj.position.addScaledVector(b.vel, dt)
        b.obj.rotation.y += b.spin * dt
        if (b.life < 0.4) b.obj.scale.multiplyScalar(0.9)
        if (b.life <= 0) {
          scene.remove(b.obj)
          bits.splice(i, 1)
        }
      }
      for (const it of items) {
        const grow = Math.min(1, Math.max(0, (t - it.delay) / 0.55))
        if (grow < 1) it.obj.scale.setScalar(Math.max(0.0001, it.baseScale * backOut(grow)))
        it.obj.position.y = it.baseY + Math.sin(t * 0.9 + it.phase) * it.bob
        it.obj.rotation.y += it.spin.y * dt
        it.obj.rotation.z = Math.sin(t * 0.7 + it.phase) * 0.15 + it.spin.z
      }
    }
    renderer.render(scene, camera)
  }

  const loop = () => {
    frame = requestAnimationFrame(loop)
    const dt = Math.min(clock.getDelta(), 0.05)
    draw(dt, clock.elapsedTime)
  }
  if (still) draw(0, 0)
  else loop()

  return {
    setScroll(progress) {
      scroll = progress
      if (still) draw(0, 0)
    },
    setPointer(x, y) {
      pointer.set(x, y)
    },
    burst,
    dispose() {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      scene.background = null
      for (const d of disposables) d.dispose()
      renderer.dispose()
    },
  }
}
