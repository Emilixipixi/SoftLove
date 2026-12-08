import type { POSES, SoftBotState } from '../states'

export const LOOP = { repeat: Infinity, ease: 'easeInOut' } as const
// Cambio de colores suave al elegir un modo.
export const FADE = { transition: 'fill 0.7s ease, stroke 0.7s ease, stop-color 0.7s ease' }

export type Pose = (typeof POSES)[SoftBotState]
export interface Line {
  stroke: string
  strokeWidth: number
}
