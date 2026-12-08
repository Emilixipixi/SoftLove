import * as THREE from 'three'

import { type BotMaterials, sphere } from './parts'

/** Cabeza: pantalla con ojos LED, boca, mejillas, audífonos, antena con corazón y ondas. */
export function buildHead(mat: BotMaterials, heart: THREE.BufferGeometry, kawaii: boolean) {
  const head = new THREE.Group()
  head.position.y = 1.15

  const skull = sphere(1.35, mat.body)
  skull.scale.set(1.18, 0.95, 1)
  head.add(skull)
  const face = sphere(1, mat.face)
  face.scale.set(1.15, 0.78, 0.55)
  face.position.z = 0.82
  head.add(face)

  // Ojos redondos (con brillo) y ojos en arco (feliz); se alternan según el estado.
  const eyesRound = new THREE.Group()
  head.add(eyesRound)
  const roundEyes = [-0.42, 0.42].map((x) => {
    const g = new THREE.Group()
    g.position.set(x, 0.08, 1.31)
    const e = sphere(0.22, mat.eye)
    e.scale.set(0.85, 1.15, 0.35)
    g.add(e)
    const shine = sphere(0.06, mat.white)
    shine.position.set(-0.07, 0.1, 0.08)
    g.add(shine)
    if (kawaii) {
      // Ojos de anime: más grandes y con un segundo brillo abajo.
      e.scale.set(1.05, 1.35, 0.35)
      shine.scale.setScalar(1.5)
      const shine2 = sphere(0.035, mat.white)
      shine2.position.set(0.07, -0.1, 0.08)
      g.add(shine2)
    }
    eyesRound.add(g)
    return g
  })
  const eyesArc = new THREE.Group()
  head.add(eyesArc)
  for (const x of [-0.42, 0.42]) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 12, 32, Math.PI), mat.eye)
    arc.position.set(x, 0.02, 1.32)
    eyesArc.add(arc)
  }

  const mouths = {
    smile: new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 12, 32, Math.PI), mat.eye),
    flat: new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 12), mat.eye),
    o: new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 12, 32), mat.eye),
    talk: sphere(0.13, mat.eye),
  }
  mouths.smile.rotation.z = Math.PI
  mouths.smile.position.set(0, -0.25, 1.33)
  mouths.flat.rotation.z = Math.PI / 2
  mouths.flat.position.set(0, -0.32, 1.31)
  mouths.o.position.set(0, -0.32, 1.31)
  mouths.talk.scale.set(1, 0.7, 0.3)
  mouths.talk.position.set(0, -0.32, 1.28)
  Object.values(mouths).forEach((m) => head.add(m))

  for (const x of [-0.78, 0.78]) {
    const b = new THREE.Mesh(new THREE.CircleGeometry(kawaii ? 0.19 : 0.13, 24), mat.blush)
    b.scale.set(1, 0.55, 1)
    b.position.set(x, -0.2, 1.33)
    b.rotation.y = x > 0 ? 0.45 : -0.45
    head.add(b)
  }
  for (const x of [-1.6, 1.6]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 40), mat.accent)
    cup.rotation.z = Math.PI / 2
    cup.position.x = x
    head.add(cup)
  }
  head.add(new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.08, 16, 64, Math.PI), mat.accent))
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 12), mat.accent)
  antenna.position.y = 1.45
  head.add(antenna)
  const antennaHeart = new THREE.Mesh(heart, mat.glow)
  antennaHeart.scale.setScalar(0.6)
  antennaHeart.position.y = 1.78
  head.add(antennaHeart)

  // Ondas de "escuchando" a los lados de los audífonos.
  const waves = new THREE.Group()
  head.add(waves)
  const waveArcs = [1, 2].flatMap((i) =>
    [-1, 1].map((side) => {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.35 + i * 0.25, 0.035, 8, 32, Math.PI * 0.6), mat.eye)
      arc.position.x = side * 1.75
      arc.rotation.z = side > 0 ? -Math.PI * 0.3 : Math.PI * 0.7
      waves.add(arc)
      return arc
    }),
  )

  if (kawaii) {
    // Chibi: cabeza grande y orejitas sobre la diadema.
    head.scale.setScalar(1.14)
    head.position.y = 1.3
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.55, 28), mat.accent)
      ear.position.set(side * 1.02, 1.22, 0)
      ear.rotation.z = side * -0.42
      head.add(ear)
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.32, 24), mat.blush)
      inner.position.set(side * 1.04, 1.18, 0.2)
      inner.rotation.z = side * -0.42
      head.add(inner)
    }
  }

  return { head, eyesRound, roundEyes, eyesArc, mouths, waves, waveArcs, antennaHeart }
}
