import * as THREE from 'three'

import { type BotMaterials, sphere, V } from './parts'

/** Cuerpo: cuello, torso con corazón, brazos, patitas (kawaii) y efectos de pensar y celebrar. */
export function buildBody(bot: THREE.Group, mat: BotMaterials, heart: THREE.BufferGeometry, kawaii: boolean) {
  const dots = new THREE.Group()
  bot.add(dots)
  const dotMeshes = [V(1.7, 2.5, 0), V(2.05, 2.85, 0), V(2.45, 3.15, 0)].map((p, i) => {
    const d = sphere(0.09 + i * 0.03, mat.dots)
    d.position.copy(p)
    dots.add(d)
    return d
  })

  const sparkles = new THREE.Group()
  bot.add(sparkles)
  const sparkleMeshes = [V(-2.2, 2.3, 0), V(2.2, 2.1, 0), V(-2.3, -0.9, 0), V(2.25, -0.6, 0)].map((p) => {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), mat.sparkle)
    s.position.copy(p)
    s.scale.set(0.6, 1.4, 0.6)
    sparkles.add(s)
    return s
  })

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.3, 24), mat.body)
  bot.add(neck)
  const body = sphere(1, mat.body)
  body.scale.set(0.95, 0.85, 0.8)
  body.position.y = -0.95
  bot.add(body)
  const chest = new THREE.Mesh(heart, mat.glow)
  chest.position.set(0, -0.88, 0.8)
  bot.add(chest)

  const arm = (side: number) => {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.92, -0.55, 0)
    const a = sphere(0.2, mat.body)
    a.scale.set(1, 2.4, 1)
    a.position.y = -0.45
    pivot.add(a)
    const hand = sphere(0.19, mat.accent)
    hand.position.y = -0.95
    pivot.add(hand)
    bot.add(pivot)
    return pivot
  }
  const armL = arm(-1)
  const armR = arm(1)

  if (kawaii) {
    for (const side of [-1, 1]) {
      const foot = sphere(0.3, mat.accent)
      foot.scale.set(1.15, 0.6, 1.35)
      foot.position.set(side * 0.42, -1.78, 0.12)
      bot.add(foot)
    }
  }

  return { dots, dotMeshes, sparkles, sparkleMeshes, chest, armL, armR }
}
