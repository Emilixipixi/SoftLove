/** Los 8 estados de SoftBot (documento rector, sección 4.3). */
export const SOFTBOT_STATES = [
  'idle',
  'listening',
  'thinking',
  'talking',
  'happy',
  'excited',
  'surprised',
  'waving',
] as const

export type SoftBotState = (typeof SOFTBOT_STATES)[number]

export const STATE_LABEL: Record<SoftBotState, string> = {
  idle: 'en reposo',
  listening: 'escuchando',
  thinking: 'pensando',
  talking: 'hablando',
  happy: 'feliz',
  excited: 'emocionado',
  surprised: 'sorprendido',
  waving: 'saludando',
}

type Mouth = 'smile' | 'flat' | 'o' | 'talk'

export interface Pose {
  /** Ojos redondos (LED) o en arco (sonrisa con los ojos). */
  eyes: 'round' | 'arc'
  eyeRx: number
  eyeRy: number
  /** Desplazamiento de la mirada en unidades del viewBox. */
  look: { x: number; y: number }
  mouth: Mouth
  /** Segundos de un ciclo de respiración (flotar arriba y abajo). */
  bob: number
  heartBeat: number
  waves: boolean
  dots: boolean
  sparkles: boolean
  wave: boolean
}

const BASE: Pose = {
  eyes: 'round',
  eyeRx: 15,
  eyeRy: 19,
  look: { x: 0, y: 0 },
  mouth: 'smile',
  bob: 3.2,
  heartBeat: 1.6,
  waves: false,
  dots: false,
  sparkles: false,
  wave: false,
}

export const POSES: Record<SoftBotState, Pose> = {
  idle: BASE,
  listening: { ...BASE, look: { x: 0, y: 2 }, waves: true },
  thinking: { ...BASE, look: { x: 5, y: -6 }, mouth: 'flat', dots: true },
  talking: { ...BASE, mouth: 'talk' },
  happy: { ...BASE, eyes: 'arc', heartBeat: 1.1 },
  excited: { ...BASE, eyes: 'arc', bob: 0.7, heartBeat: 0.6, sparkles: true },
  surprised: { ...BASE, eyeRx: 17, eyeRy: 22, mouth: 'o' },
  waving: { ...BASE, wave: true },
}
