import { motion } from 'framer-motion'

import type { SoftBotTheme } from '../themes'
import { FADE, type Line, LOOP, type Pose } from './shared'

/** Brazos: el derecho saluda en el estado "waving". */
export function SoftBotArms({
  pose,
  theme: t,
  line,
  pearl,
}: {
  pose: Pose
  theme: SoftBotTheme
  line: Line
  pearl: string
}) {
  return (
    <>
      <rect
        x="46"
        y="176"
        width="20"
        height="58"
        rx="10"
        fill={`url(#${pearl})`}
        {...line}
        transform="rotate(14 56 180)"
      />
      <rect
        x="46"
        y="222"
        width="20"
        height="12"
        rx="6"
        style={{ ...FADE, fill: t.cap }}
        transform="rotate(14 56 180)"
      />
      <g transform="translate(184 180)">
        <motion.g
          initial={false}
          animate={pose.wave ? { rotate: [-150, -115, -150] } : { rotate: -14 }}
          transition={pose.wave ? { ...LOOP, duration: 1 } : { duration: 0.3 }}
          // Gira desde el hombro: (0, 0) del grupo, arriba al centro del brazo.
          style={{ originX: 0.5, originY: 0.07 }}
          data-part="right-arm"
        >
          <rect x="-10" y="-4" width="20" height="58" rx="10" fill={`url(#${pearl})`} {...line} />
          <rect x="-10" y="42" width="20" height="12" rx="6" style={{ ...FADE, fill: t.cap }} />
        </motion.g>
      </g>
    </>
  )
}
