import { motion } from 'framer-motion'

import type { SoftBotTheme } from '../themes'
import { LOOP, type Pose } from './shared'

// Los colores de los destellos salen del tema: este es el lugar (0, 1 o 2) de cada color original.
const SPARKLE_SLOT: Record<string, 0 | 1 | 2> = { '#EC4899': 0, '#38BDF8': 1, '#A855F7': 2 }
const SPARKLES = [
  { d: 'M26 32 L29 41 L38 44 L29 47 L26 56 L23 47 L14 44 L23 41 Z', fill: '#EC4899', t: 0 },
  { d: 'M214 30 L216 37 L223 39 L216 41 L214 48 L212 41 L205 39 L212 37 Z', fill: '#38BDF8', t: 0.3 },
  { d: 'M30 168 L32 175 L39 177 L32 179 L30 186 L28 179 L21 177 L28 175 Z', fill: '#A855F7', t: 0.5 },
  { d: 'M210 160 L213 169 L222 172 L213 175 L210 184 L207 175 L198 172 L207 169 Z', fill: '#EC4899', t: 0.2 },
]

/** Ondas al escuchar, destellos al emocionarse y puntitos al pensar. */
export function SoftBotEffects({ pose, theme: t }: { pose: Pose; theme: SoftBotTheme }) {
  return (
    <>
      {pose.waves ? (
        <g fill="none" stroke={t.eye} strokeWidth="4" strokeLinecap="round" data-part="waves">
          {[
            'M22 80 Q10 100 22 120',
            'M10 70 Q-4 100 10 130',
            'M218 80 Q230 100 218 120',
            'M230 70 Q244 100 230 130',
          ].map((d, i) => (
            <motion.path
              key={d}
              d={d}
              animate={{ opacity: i % 2 === 0 ? [1, 0.25, 1] : [0.25, 1, 0.25] }}
              transition={{ ...LOOP, duration: 1 }}
            />
          ))}
        </g>
      ) : null}

      {pose.sparkles ? (
        <g data-part="sparkles">
          {SPARKLES.map((s) => (
            <motion.path
              key={s.d}
              d={s.d}
              fill={t.sparkles[SPARKLE_SLOT[s.fill] ?? 0]}
              animate={{ opacity: [1, 0.3, 1], scale: [1, 0.8, 1] }}
              transition={{ ...LOOP, duration: 0.8, delay: s.t }}
            />
          ))}
        </g>
      ) : null}

      {pose.dots ? (
        <g fill={t.dots} data-part="dots">
          {[
            { cx: 186, cy: 34, r: 5 },
            { cx: 201, cy: 22, r: 6 },
            { cx: 218, cy: 12, r: 7 },
          ].map((c, i) => (
            <motion.circle
              key={c.cx}
              {...c}
              animate={{ opacity: [0.2, 1, 0.2] }}
              transition={{ ...LOOP, duration: 1.2, delay: i * 0.2 }}
            />
          ))}
        </g>
      ) : null}
    </>
  )
}
