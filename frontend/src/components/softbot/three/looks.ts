import type { SoftBotState } from '../states'

/** Cómo se ve y se mueve el robot en cada estado. */
export interface Look {
  eyes: 'round' | 'arc'
  eyeScale: number
  lookX: number
  lookY: number
  mouth: 'smile' | 'flat' | 'o' | 'talk'
  bob: number
  jump: number
  tilt: number
  waves: boolean
  dots: boolean
  sparkles: boolean
  wave: boolean
  heartBeat: number
}

const BASE: Look = {
  eyes: 'round',
  eyeScale: 1,
  lookX: 0,
  lookY: 0,
  mouth: 'smile',
  bob: 1.6,
  jump: 0,
  tilt: 0,
  waves: false,
  dots: false,
  sparkles: false,
  wave: false,
  heartBeat: 4,
}

export const LOOKS: Record<SoftBotState, Look> = {
  idle: BASE,
  listening: { ...BASE, lookY: -0.04, tilt: 0.12, waves: true },
  thinking: { ...BASE, lookX: 0.1, lookY: 0.1, mouth: 'flat', dots: true },
  talking: { ...BASE, mouth: 'talk' },
  happy: { ...BASE, eyes: 'arc', jump: 0.15, heartBeat: 6 },
  excited: { ...BASE, eyes: 'arc', jump: 0.28, bob: 3, sparkles: true, heartBeat: 8 },
  surprised: { ...BASE, eyeScale: 1.3, mouth: 'o' },
  waving: { ...BASE, wave: true },
}
