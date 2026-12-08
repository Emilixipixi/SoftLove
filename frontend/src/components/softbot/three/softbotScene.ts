/**
 * Escena 3D de SoftBot (Three.js puro). Sin React: el componente SoftBot3D la crea y la destruye.
 * Mismo personaje que el SVG: cabeza perlada, pantalla oscura con ojos LED, audífonos, antena con
 * corazón y corazón en el pecho. Los 8 estados y los temas de color cambian sin recrear la escena.
 */
import * as THREE from 'three'

import type { SoftBotState } from '../states'
import type { SoftBotThemeName } from '../themes'
import { animateBot, type BotParts } from './animateBot'
import { createBotTheme } from './botTheme'
import { buildBody } from './buildBody'
import { buildHead } from './buildHead'
import { LOOKS } from './looks'
import { type BotMaterials, createMaterials, heartGeometry, type SoftBotFinish } from './parts'

export type { SoftBotFinish } from './parts'

export interface SoftBotScene {
  setState: (state: SoftBotState) => void
  setTheme: (theme: SoftBotThemeName) => void
  /** Posición del puntero de -1 a 1 respecto al centro del robot (la cabeza lo sigue). */
  setPointer: (x: number, y: number) => void
  resize: (width: number, height: number) => void
  /** Pausa el dibujo cuando el robot no se ve (ahorra batería en celulares). */
  setActive: (active: boolean) => void
  dispose: () => void
}

function addLights(scene: THREE.Scene, toon: boolean): [THREE.PointLight, THREE.PointLight] {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222233, 2.2))
  const key = new THREE.DirectionalLight(0xffffff, 2.2)
  key.position.set(3, 5, 6)
  scene.add(key)
  const rimA = new THREE.PointLight(0xffffff, toon ? 8 : 40, 25)
  rimA.position.set(-4, 2.5, -2)
  scene.add(rimA)
  const rimB = new THREE.PointLight(0xffffff, toon ? 6 : 26, 25)
  rimB.position.set(4, -1, -2)
  scene.add(rimB)
  return [rimA, rimB]
}

function buildBot(scene: THREE.Scene, mat: BotMaterials, kawaii: boolean): BotParts {
  const heart = heartGeometry()
  const bot = new THREE.Group()
  scene.add(bot)
  const head = buildHead(mat, heart, kawaii)
  bot.add(head.head)
  const body = buildBody(bot, mat, heart, kawaii)
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), mat.shadow)
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = -2.1
  shadow.scale.set(1, 0.4, 1)
  scene.add(shadow)
  return { bot, shadow, head, body }
}

/** Contorno de tinta en las piezas grandes (acabado caricatura), como los objetos del mundo kawaii. */
function addOutline(bot: THREE.Group, mat: BotMaterials): THREE.MeshBasicMaterial {
  const outline = new THREE.MeshBasicMaterial({ color: 0x4b2a5c, side: THREE.BackSide })
  const solids = new Set<THREE.Material>([mat.body, mat.accent, mat.face, mat.glow])
  const targets: THREE.Mesh[] = []
  bot.traverse((o) => {
    if (o instanceof THREE.Mesh && solids.has(o.material as THREE.Material)) targets.push(o as THREE.Mesh)
  })
  for (const m of targets) {
    const edge = new THREE.Mesh(m.geometry, outline)
    edge.scale.setScalar(m.material === mat.face ? 1.02 : 1.06)
    m.add(edge)
  }
  return outline
}

export function createSoftBotScene(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  finish: SoftBotFinish = 'glossy',
): SoftBotScene {
  const toon = finish !== 'glossy'
  const kawaii = finish === 'kawaii'
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  // Resolución limitada: fluido en PCs y proyectores modestos.
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
  renderer.setSize(width, height, false)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100)
  // Encuadre ajustado: el robot llena el lienzo sin cortar orejitas, antena ni patitas.
  if (kawaii) camera.position.set(0, 0.8, 11)
  else camera.position.set(0, 0.35, 9.6)

  const mat = createMaterials(finish)
  const theme = createBotTheme(mat, addLights(scene, toon), kawaii)
  const parts = buildBot(scene, mat, kawaii)
  const outline = toon ? addOutline(parts.bot, mat) : null
  theme.applyTheme('softlove')
  theme.tint(1)

  let look = LOOKS.idle
  const pointer = { x: 0, y: 0 }
  let frame = 0
  let active = true
  const clock = new THREE.Clock()

  const render = () => {
    theme.tint(0.06)
    animateBot(parts, look, clock.getElapsedTime(), pointer, kawaii)
    outline?.color.lerp(theme.target.ink, 0.06)
    renderer.render(scene, camera)
    frame = requestAnimationFrame(render)
  }
  frame = requestAnimationFrame(render)

  return {
    setActive: (next) => {
      if (next === active) return
      active = next
      cancelAnimationFrame(frame)
      if (active) frame = requestAnimationFrame(render)
    },
    setState: (state: SoftBotState) => {
      look = LOOKS[state]
    },
    setTheme: (name: SoftBotThemeName) => {
      theme.applyTheme(name)
    },
    setPointer: (x, y) => {
      pointer.x = Math.max(-1, Math.min(1, x))
      pointer.y = Math.max(-1, Math.min(1, y))
    },
    resize: (w, h) => {
      if (w <= 0 || h <= 0) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    },
    dispose: () => {
      cancelAnimationFrame(frame)
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) (obj.geometry as THREE.BufferGeometry).dispose()
      })
      Object.values(mat).forEach((m) => {
        m.dispose()
      })
      renderer.dispose()
    },
  }
}
