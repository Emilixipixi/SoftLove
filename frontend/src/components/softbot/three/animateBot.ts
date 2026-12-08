import type * as THREE from 'three'

import type { buildBody } from './buildBody'
import type { buildHead } from './buildHead'
import type { Look } from './looks'

export interface BotParts {
  bot: THREE.Group
  shadow: THREE.Mesh
  head: ReturnType<typeof buildHead>
  body: ReturnType<typeof buildBody>
}

/** Un cuadro de animación: rebote, mirada, parpadeo, boca y efectos según el estado. */
export function animateBot(parts: BotParts, look: Look, t: number, pointer: { x: number; y: number }, kawaii: boolean) {
  const { bot, shadow } = parts
  const { head, eyesRound, roundEyes, eyesArc, mouths, waves, waveArcs, antennaHeart } = parts.head
  const { dots, dotMeshes, sparkles, sparkleMeshes, chest, armL, armR } = parts.body
  bot.position.y = Math.sin(t * look.bob) * 0.08 + Math.abs(Math.sin(t * 5)) * look.jump
  if (kawaii) {
    // Estiramiento al subir y aplastado al bajar, como en los juegos de plataformas.
    const s = Math.sin(t * look.bob) * 0.025 + (look.jump > 0 ? Math.cos(t * 10) * look.jump * 0.12 : 0)
    bot.scale.set(1 - s * 0.6, 1 + s, 1 - s * 0.6)
  }
  bot.rotation.y = Math.sin(t * 0.5) * 0.12
  head.rotation.y += (pointer.x * 0.55 - head.rotation.y) * 0.08
  head.rotation.x += (pointer.y * 0.3 - head.rotation.x) * 0.08
  head.rotation.z += ((look.mouth === 'talk' ? Math.sin(t * 3) * 0.05 : look.tilt) - head.rotation.z) * 0.1

  const blink = t % 4 > 3.85 ? 0.1 : 1
  eyesRound.visible = look.eyes === 'round'
  eyesArc.visible = look.eyes === 'arc'
  roundEyes.forEach((e) => {
    e.scale.set(look.eyeScale, look.eyeScale * blink, 1)
  })
  eyesRound.position.set(look.lookX, look.lookY, 0)

  mouths.smile.visible = look.mouth === 'smile'
  mouths.flat.visible = look.mouth === 'flat'
  mouths.o.visible = look.mouth === 'o'
  mouths.talk.visible = look.mouth === 'talk'
  mouths.talk.scale.y = 0.25 + Math.abs(Math.sin(t * 14)) * 0.6

  waves.visible = look.waves
  waveArcs.forEach((w, i) => {
    w.visible = Math.sin(t * 6 - (i >> 1)) > -0.3
  })
  dots.visible = look.dots
  dotMeshes.forEach((d, i) => d.scale.setScalar(0.6 + Math.max(0, Math.sin(t * 4 - i)) * 0.6))
  sparkles.visible = look.sparkles
  sparkleMeshes.forEach((s, i) => {
    s.rotation.y = t * 3 + i
    s.scale.setScalar(0.6 + Math.abs(Math.sin(t * 4 + i)) * 0.6)
  })

  armR.rotation.z = look.wave ? 2.5 + Math.sin(t * 9) * 0.35 : 0.22 + Math.sin(t * 1.6) * 0.04
  armL.rotation.z = look.sparkles ? -0.7 : -0.22 - Math.sin(t * 1.6) * 0.04
  antennaHeart.rotation.z = Math.sin(t * 3) * 0.3
  chest.scale.setScalar(1.05 + Math.max(0, Math.sin(t * look.heartBeat)) * 0.12)
  shadow.scale.set(1 - bot.position.y * 0.15, 0.4, 1)
}
