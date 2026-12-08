import { MotionConfig, motion } from 'framer-motion'
import { useId } from 'react'

import { POSES, STATE_LABEL, type SoftBotState } from './states'
import { SoftBotArms } from './svg/SoftBotArms'
import { SoftBotEffects } from './svg/SoftBotEffects'
import { SoftBotBrows, SoftBotEyes, SoftBotMouth } from './svg/SoftBotFace'
import { FADE, LOOP } from './svg/shared'
import { KAWAII_INK, kawaiiTheme, SOFTBOT_THEMES, type SoftBotThemeName } from './themes'

export interface SoftBotProps {
  state?: SoftBotState
  /** Ancho en píxeles. El alto se calcula para mantener la proporción. */
  size?: number
  className?: string
  /** Texto para lectores de pantalla. Por defecto: "SoftBot" más su estado. */
  label?: string
  decorative?: boolean
  /** Paleta de colores. Por defecto, la del rediseño ("softlove"). */
  theme?: SoftBotThemeName
  /** Solo en 3D: acabado brillante, caricatura o kawaii (por defecto). El SVG siempre es kawaii. */
  finish?: 'glossy' | 'toon' | 'kawaii'
}

/**
 * SoftBot, el personaje de SoftLove, con sus 8 estados.
 * SVG por capas + Framer Motion (decisión de la Fase 1). Con "reducir movimiento" activo,
 * MotionConfig (App) desactiva los movimientos y queda la pose de cada estado.
 */
export function SoftBot({
  state = 'idle',
  size = 240,
  className = '',
  label,
  decorative = false,
  theme = 'softlove',
}: SoftBotProps) {
  // Diseño kawaii aprobado (3 de diciembre de 2026): colores pastel y contorno de tinta.
  const t = kawaiiTheme(SOFTBOT_THEMES[theme])
  const line = { stroke: t.vivid ? '#111111' : KAWAII_INK, strokeWidth: 3 }
  const uid = useId().replace(/:/g, '')
  const pearl = `sl-pearl-${uid}`
  const brand = `sl-brand-${uid}`
  const glow = `sl-glow-${uid}`
  const pose = POSES[state]
  const height = Math.round((size * 280) / 240)

  return (
    // El propio componente respeta "reducir movimiento", aunque se use fuera de App.
    <MotionConfig reducedMotion="user">
      <svg
        viewBox="0 0 240 280"
        width={size}
        height={height}
        className={className}
        role={decorative ? undefined : 'img'}
        aria-label={decorative ? undefined : (label ?? `SoftBot ${STATE_LABEL[state]}`)}
        aria-hidden={decorative ? true : undefined}
        data-state={state}
        data-theme={theme}
      >
        <defs>
          <linearGradient id={pearl} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ ...FADE, stopColor: t.bodyFrom }} />
            <stop offset="1" style={{ ...FADE, stopColor: t.bodyTo }} />
          </linearGradient>
          <linearGradient id={brand} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ ...FADE, stopColor: t.brandFrom }} />
            <stop offset="1" style={{ ...FADE, stopColor: t.brandTo }} />
          </linearGradient>
          <radialGradient id={glow} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopOpacity="0.4" style={{ ...FADE, stopColor: t.glow }} />
            <stop offset="1" stopOpacity="0" style={{ ...FADE, stopColor: t.glow }} />
          </radialGradient>
        </defs>

        <ellipse cx="120" cy="270" rx="58" ry="8" fill={KAWAII_INK} opacity="0.22" />

        <motion.g animate={{ y: [0, -6, 0] }} transition={{ ...LOOP, duration: pose.bob }}>
          <SoftBotEffects pose={pose} theme={t} />

          <SoftBotArms pose={pose} theme={t} line={line} pearl={pearl} />

          <g {...line}>
            <ellipse cx="97" cy="252" rx="17" ry="10" style={{ ...FADE, fill: t.cap }} />
            <ellipse cx="143" cy="252" rx="17" ry="10" style={{ ...FADE, fill: t.cap }} />
          </g>

          <rect x="106" y="156" width="28" height="16" rx="6" style={{ ...FADE, fill: t.neck }} {...line} />
          <rect x="68" y="166" width="104" height="86" rx="36" fill={`url(#${pearl})`} {...line} />
          <motion.circle
            cx="120"
            cy="206"
            fill={t.heartGlow}
            opacity="0.18"
            animate={{ r: [20, 27, 20] }}
            transition={{ ...LOOP, duration: pose.heartBeat }}
          />
          <motion.path
            d="M120 222 C99 209 101 190 111 190 C116 190 120 194 120 198 C120 194 124 190 129 190 C139 190 141 209 120 222 Z"
            fill={`url(#${brand})`}
            animate={{ opacity: [1, 0.75, 1] }}
            transition={{ ...LOOP, duration: pose.heartBeat }}
          />

          <path d="M120 40 L120 22" stroke={t.brandFrom} strokeWidth="4" strokeLinecap="round" data-part="antenna" />
          <motion.path
            d="M120 24 C108 16 110 4 116 4 C118 4 120 6 120 8 C120 6 122 4 124 4 C130 4 132 16 120 24 Z"
            style={{ ...FADE, fill: t.heartGlow, originX: 0.5, originY: 1 }}
            animate={{ rotate: [-12, 12, -12] }}
            transition={{ ...LOOP, duration: 1.4 }}
          />

          {[false, true].map((mirror) => (
            <g key={String(mirror)} transform={mirror ? 'matrix(-1 0 0 1 240 0)' : undefined} data-part="ear">
              <path d="M54 54 Q50 20 64 10 Q82 20 98 42 Z" fill={`url(#${brand})`} {...line} strokeLinejoin="round" />
              <path d="M62 44 Q61 26 67 21 Q76 27 85 40 Z" fill={t.blush} opacity="0.8" />
            </g>
          ))}
          <path d="M36 82 Q120 -8 204 82" fill="none" stroke={line.stroke} strokeWidth="15" strokeLinecap="round" />
          <path d="M36 82 Q120 -8 204 82" fill="none" stroke={`url(#${brand})`} strokeWidth="9" strokeLinecap="round" />
          <rect x="40" y="34" width="160" height="128" rx="54" fill={`url(#${pearl})`} {...line} />
          <ellipse cx="88" cy="48" rx="26" ry="7" fill="#FFFFFF" opacity="0.9" />
          <rect x="22" y="72" width="26" height="54" rx="13" fill={`url(#${brand})`} {...line} />
          <rect x="192" y="72" width="26" height="54" rx="13" fill={`url(#${brand})`} {...line} />

          <rect
            x="58"
            y="54"
            width="124"
            height="88"
            rx="38"
            strokeWidth="2"
            style={{ ...FADE, fill: t.face, stroke: t.faceStroke }}
          />
          <ellipse cx="120" cy="98" rx="58" ry="40" fill={`url(#${glow})`} />

          <g fill={t.blush} opacity="0.75" data-part="blush">
            <ellipse cx="73" cy="122" rx="11" ry="6" />
            <ellipse cx="167" cy="122" rx="11" ry="6" />
          </g>

          <SoftBotBrows pose={pose} theme={t} />
          <SoftBotEyes pose={pose} theme={t} />
          <SoftBotMouth mouth={pose.mouth} theme={t} />
        </motion.g>
      </svg>
    </MotionConfig>
  )
}
