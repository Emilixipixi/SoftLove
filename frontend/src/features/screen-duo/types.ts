import type { Player, ScreenDuoResult } from '../../lib/api/screenDuo'

export interface Names {
  A: string
  B: string
}

export type Phase =
  | { kind: 'setup' }
  | { kind: 'loading' }
  | { kind: 'turn'; listening: boolean; thinking: boolean }
  | { kind: 'result'; result: ScreenDuoResult }
  | { kind: 'error'; message: string }

/** Lo que dijo cada uno, por pregunta. Solo vive en este navegador; se borra con "Nueva partida". */
export type SpokenAnswers = Record<number, Partial<Record<Player, string>>>
