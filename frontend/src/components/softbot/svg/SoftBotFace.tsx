import { motion } from 'framer-motion'

import type { SoftBotTheme } from '../themes'
import { LOOP, type Pose } from './shared'

const TALK_BARS = [
  { x: 106, h: 8, d: 0.35 },
  { x: 113, h: 14, d: 0.28 },
  { x: 120, h: 18, d: 0.4 },
  { x: 127, h: 14, d: 0.31 },
  { x: 134, h: 8, d: 0.37 },
]

export function SoftBotEyes({ pose, theme }: { pose: Pose; theme: SoftBotTheme }) {
  if (pose.eyes === 'arc') {
    return (
      <g fill="none" stroke={theme.eye} strokeWidth="6" strokeLinecap="round" data-part="eyes-arc">
        <path d="M80 100 Q94 80 108 100" />
        <path d="M132 100 Q146 80 160 100" />
      </g>
    )
  }
  return (
    <motion.g
      fill={theme.eye}
      initial={false}
      animate={{ x: pose.look.x, y: pose.look.y }}
      transition={{ duration: 0.3 }}
      data-part="eyes-round"
    >
      {[94, 146].map((cx) => (
        <motion.g
          key={cx}
          // Parpadeo: se cierra un instante cada 4 segundos.
          animate={{ scaleY: [1, 1, 0.12, 1] }}
          transition={{ repeat: Infinity, duration: 4, times: [0, 0.92, 0.96, 1] }}
          style={{ originY: 0.5 }}
        >
          <ellipse cx={cx} cy="96" rx={pose.eyeRx} ry={pose.eyeRy} />
          <ellipse cx={cx} cy="99" rx={pose.eyeRx * 0.6} ry={pose.eyeRy * 0.62} fill={theme.face} opacity="0.85" />
          <circle cx={cx - pose.eyeRx * 0.38} cy={96 - pose.eyeRy * 0.4} r={pose.eyeRx * 0.34} fill="#FFFFFF" />
          <circle cx={cx + pose.eyeRx * 0.38} cy={96 + pose.eyeRy * 0.5} r={pose.eyeRx * 0.16} fill="#FFFFFF" />
        </motion.g>
      ))}
    </motion.g>
  )
}

/** Cejas LED: suben con la sorpresa y la emoción; al pensar, una sube y la otra no. */
export function SoftBotBrows({ pose, theme }: { pose: Pose; theme: SoftBotTheme }) {
  const surprised = pose.eyeRx > 15
  const left = surprised ? 64 : pose.eyes === 'arc' ? 68 : 72
  const right = pose.dots ? 64 : left
  return (
    <g fill="none" stroke={theme.eye} strokeWidth="4" strokeLinecap="round" opacity="0.9" data-part="brows">
      <path d={`M82 ${String(left + 2)} Q94 ${String(left - 3)} 106 ${String(left)}`} />
      <path d={`M134 ${String(right)} Q146 ${String(right - 3)} 158 ${String(right + 2)}`} />
    </g>
  )
}

export function SoftBotMouth({ mouth, theme }: { mouth: 'smile' | 'flat' | 'o' | 'talk'; theme: SoftBotTheme }) {
  const stroke = { fill: 'none', stroke: theme.eye, strokeLinecap: 'round' as const }
  switch (mouth) {
    case 'smile':
      return <path d="M108 124 Q120 135 132 124" strokeWidth="5" {...stroke} data-part="mouth-smile" />
    case 'flat':
      return <path d="M110 127 L130 127" strokeWidth="5" {...stroke} data-part="mouth-flat" />
    case 'o':
      return <circle cx="120" cy="128" r="7" strokeWidth="4" {...stroke} data-part="mouth-o" />
    case 'talk':
      return (
        <g fill={theme.eye} data-part="mouth-talk">
          {TALK_BARS.map((bar) => (
            <motion.rect
              key={bar.x}
              x={bar.x - 2}
              y={127 - bar.h / 2}
              width="4"
              height={bar.h}
              rx="2"
              animate={{ scaleY: [0.4, 1, 0.55, 0.4] }}
              transition={{ ...LOOP, duration: bar.d }}
              style={{ originY: 0.5 }}
            />
          ))}
        </g>
      )
  }
}
