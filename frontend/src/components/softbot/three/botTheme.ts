import * as THREE from 'three'

import { SOFTBOT_THEMES, type SoftBotThemeName } from '../themes'
import type { BotMaterials } from './parts'

/** Colores del robot: se interpolan hacia el tema elegido (transición suave al cambiar de modo). */
export function createBotTheme(mat: BotMaterials, rims: [THREE.Light, THREE.Light], kawaii: boolean) {
  const target = {
    body: new THREE.Color(),
    accent: new THREE.Color(),
    accent2: new THREE.Color(),
    heart: new THREE.Color(),
    face: new THREE.Color(),
    eye: new THREE.Color(),
    blush: new THREE.Color(),
    dots: new THREE.Color(),
    sparkle: new THREE.Color(),
    ink: new THREE.Color(0x4b2a5c),
  }
  const applyTheme = (name: SoftBotThemeName) => {
    const t = SOFTBOT_THEMES[name]
    target.body.set(t.bodyFrom)
    target.accent.set(t.brandFrom)
    target.accent2.set(t.brandTo)
    target.heart.set(t.heartGlow)
    target.face.set(t.face)
    target.eye.set(t.eye)
    target.blush.set(t.blush)
    target.dots.set(t.dots)
    target.sparkle.set(t.sparkles[0])
    target.ink.set(t.vivid ? 0x111111 : 0x4b2a5c)
    if (kawaii && !t.vivid) {
      // Versión pastel del mismo tema: acentos más claros y pantalla ciruela en vez de negra.
      const milk = new THREE.Color(0xffffff)
      target.accent.lerp(milk, 0.3)
      target.accent2.lerp(milk, 0.3)
      target.heart.lerp(milk, 0.1)
      target.face.lerp(new THREE.Color(0x3a2350), 0.65)
      target.body.set(0xfffafc)
    }
  }
  const tint = (k: number) => {
    mat.body.color.lerp(target.body, k)
    mat.accent.color.lerp(target.accent, k)
    // Corazones (antena y pecho) con su propio color.
    mat.glow.color.lerp(target.heart, k)
    mat.glow.emissive.lerp(target.heart, k)
    mat.face.color.lerp(target.face, k)
    mat.eye.color.lerp(target.eye, k)
    mat.blush.color.lerp(target.blush, k)
    mat.dots.color.lerp(target.dots, k)
    mat.sparkle.color.lerp(target.sparkle, k)
    rims[0].color.lerp(target.accent, k)
    rims[1].color.lerp(target.accent2, k)
  }
  return { target, applyTheme, tint }
}
