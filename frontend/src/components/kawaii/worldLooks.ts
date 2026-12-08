import type { WorldLook } from './world/types'

/** Noche roja, negra y blanca: corazones y estrellas solo en los márgenes (landing y login). */
export const NIGHT_WORLD: WorldLook = {
  kinds: ['heart', 'star', 'heart', 'gem', 'planet'],
  colors: [0xe11d2e, 0xffffff, 0xff4d5e, 0xf2f2f2],
  sky: ['#1c0b0e', '#0e0e10', '#24080d'],
  ink: 0x000000,
  density: 0.6,
  edges: true,
}

/** Inicio del Dúo (y login): noche llena de corazones y estrellas rojos y blancos, contorno negro. */
export const DUO_START_WORLD: WorldLook = {
  depth: 16,
  kinds: ['heart', 'star', 'heart', 'gem', 'planet'],
  colors: [0xe11d2e, 0xffffff, 0xff4d5e, 0xf2f2f2],
  sky: ['#1c0b0e', '#0e0e10', '#24080d'],
  ink: 0x000000,
}
