import type { CSSProperties } from 'react'

import type { SoftBotState } from '../../components/softbot/states'
import type { DuoMode } from '../../lib/api/screenDuo'
import type { DuoPalette } from './modes'
import type { Phase } from './types'

/** Colores de la pantalla como variables CSS: cambian con transición al elegir un modo. */
export function paletteVars(p: DuoPalette): CSSProperties {
  return {
    '--d-bg': p.bg,
    '--d-text': p.text,
    '--d-muted': p.muted,
    '--d-a1': p.accent,
    '--d-a2': p.accent2,
    '--d-a3': p.accent3,
    '--d-on': p.onAccent,
    color: p.text,
    transition: 'background-color 0.7s ease, color 0.7s ease',
  } as CSSProperties
}

export function botState(phase: Phase, speaking: boolean): SoftBotState {
  if (speaking) return 'talking'
  if (phase.kind === 'turn' && phase.listening) return 'listening'
  if ((phase.kind === 'turn' && phase.thinking) || phase.kind === 'loading') return 'thinking'
  if (phase.kind === 'result') return 'excited'
  if (phase.kind === 'setup') return 'waving'
  return 'idle'
}

// En celular el robot es más chico para que la pregunta y el botón quepan sin bajar.
export function robotWidth(phase: Phase, mode: DuoMode | null): string {
  if (phase.kind === 'result') return 'w-[min(60vw,260px)] sm:w-[min(80vw,440px)]'
  if (phase.kind === 'setup' && !mode) return 'w-[min(62vw,300px)] sm:w-[min(70vw,440px)]'
  return 'w-[min(44vw,190px)] sm:w-[min(70vw,380px)]'
}
