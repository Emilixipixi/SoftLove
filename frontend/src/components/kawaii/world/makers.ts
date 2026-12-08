import * as THREE from 'three'

import { COLORS, heartGeometry, INK, starGeometry, toonRamp } from './shapes'
import type { WorldKind, WorldOptions } from './types'

export type Makers = Record<WorldKind, () => THREE.Object3D>

/** Fábricas de cada objeto de juguete (con contorno de tinta). Lo creado se anota en `disposables`. */
export function createMakers(options: WorldOptions, disposables: { dispose: () => void }[]): Makers {
  const ramp = toonRamp()
  disposables.push(ramp)
  const toon = (color: number) => {
    const m = new THREE.MeshToonMaterial({ color, gradientMap: ramp })
    disposables.push(m)
    return m
  }
  const outlineMat = new THREE.MeshBasicMaterial({ color: options.ink ?? INK, side: THREE.BackSide })
  disposables.push(outlineMat)

  const geo = {
    heart: heartGeometry(),
    star: starGeometry(),
    sphere: new THREE.SphereGeometry(1, 24, 16),
    coin: new THREE.CylinderGeometry(0.8, 0.8, 0.22, 28),
    donut: new THREE.TorusGeometry(0.62, 0.3, 14, 32),
    gem: new THREE.OctahedronGeometry(0.9, 0),
    ring: new THREE.TorusGeometry(1.5, 0.09, 8, 48),
    block: new THREE.BoxGeometry(1.4, 1.4, 1.4),
  }
  disposables.push(...Object.values(geo))

  /** Malla con contorno de tinta, como en los juegos de caricatura. */
  const withOutline = (g: THREE.BufferGeometry, color: number, outline = 0.06) => {
    const group = new THREE.Group()
    group.add(new THREE.Mesh(g, toon(color)))
    const edge = new THREE.Mesh(g, outlineMat)
    edge.scale.setScalar(1 + outline)
    group.add(edge)
    return group
  }

  // Con una paleta propia (Dúo en pantalla), cada objeto toma un color de ella.
  const custom = options.colors
  const pick = (fallback: number) =>
    custom ? (custom[Math.floor(Math.random() * custom.length)] ?? fallback) : fallback

  return {
    heart: () => withOutline(geo.heart, pick(Math.random() < 0.5 ? COLORS.pink : COLORS.berry), 0.07),
    star: () => withOutline(geo.star, pick(COLORS.butter), 0.07),
    coin: () => {
      const g = withOutline(geo.coin, COLORS.coin, 0.07)
      g.rotation.x = Math.PI / 2
      const wrap = new THREE.Group()
      wrap.add(g)
      wrap.userData.coin = true
      return wrap
    },
    donut: () => withOutline(geo.donut, pick(Math.random() < 0.5 ? COLORS.peach : COLORS.pink), 0.08),
    gem: () => withOutline(geo.gem, pick(Math.random() < 0.5 ? COLORS.mint : COLORS.sky), 0.06),
    planet: () => {
      const planet = withOutline(geo.sphere, pick(COLORS.lav), 0.05)
      const ring = withOutline(geo.ring, pick(COLORS.butter), 0.15)
      ring.rotation.x = Math.PI / 2.4
      planet.add(ring)
      return planet
    },
    block: () => withOutline(geo.block, pick(COLORS.butter), 0.05),
    cloud: () => {
      // Nube: varias esferas blancas juntas, sin contorno para que se vea suave.
      const cloud = new THREE.Group()
      const mat = toon(COLORS.white)
      for (const [x, y, s] of [
        [-1.1, 0, 0.85],
        [0, 0.35, 1.1],
        [1.1, 0, 0.8],
        [0.4, -0.25, 0.8],
      ] as const) {
        const m = new THREE.Mesh(geo.sphere, mat)
        m.position.set(x, y, 0)
        m.scale.setScalar(s)
        cloud.add(m)
      }
      cloud.userData.cloud = true
      return cloud
    },
  }
}
