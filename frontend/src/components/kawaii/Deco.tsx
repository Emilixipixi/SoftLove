/** Adornos kawaii en SVG (sin emojis): carita, nube y destello. Todos decorativos. */

interface FaceProps {
  className?: string
  /** Color de los cachetes. */
  blush?: string
}

export function KawaiiFace({ className = '', blush = '#ff8fbf' }: FaceProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 60 30" className={className}>
      <ellipse cx="15" cy="12" rx="4" ry="5" fill="currentColor" />
      <ellipse cx="45" cy="12" rx="4" ry="5" fill="currentColor" />
      <circle cx="16.5" cy="10" r="1.4" fill="#fff" />
      <circle cx="46.5" cy="10" r="1.4" fill="#fff" />
      <ellipse cx="8" cy="21" rx="5" ry="3" fill={blush} opacity="0.8" />
      <ellipse cx="52" cy="21" rx="5" ry="3" fill={blush} opacity="0.8" />
      <path d="M25 18 q5 5 10 0" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

export function Cloud({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 60" className={className}>
      <path d="M28 52h66a20 20 0 0 0 2-40 26 26 0 0 0-48-4A18 18 0 0 0 28 52z" fill="currentColor" />
    </svg>
  )
}

export function Sparkle({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
      <path
        d="M12 0c1 6.5 5.5 11 12 12-6.5 1-11 5.5-12 12-1-6.5-5.5-11-12-12 6.5-1 11-5.5 12-12z"
        fill="currentColor"
      />
    </svg>
  )
}

/** Borde ondulado para pasar de una franja de color a otra. */
export function WavyEdge({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 40"
      preserveAspectRatio="none"
      className={`block h-6 w-full sm:h-10 ${className}`}
    >
      <path
        d="M0 40V20c60 0 60-20 120-20s60 20 120 20 60-20 120-20 60 20 120 20 60-20 120-20 60 20 120 20 60-20 120-20 60 20 120 20 60-20 120-20 60 20 120 20 60-20 120-20 60 20 120 20v20z"
        fill="currentColor"
      />
    </svg>
  )
}

/** Corazón con contorno, como los del mundo 3D pero plano. */
export function HeartDeco({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 30" className={className}>
      <path
        d="M16 28 C6 21 2 15 2 9.5 A7 7 0 0 1 16 6.5 A7 7 0 0 1 30 9.5 C30 15 26 21 16 28 Z"
        fill="currentColor"
        stroke="#4b2a5c"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Estrella de cinco puntas redondeada, con contorno. */
export function StarDeco({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={className}>
      <path
        d="M16 2.5 L20 11.6 L29.6 12.3 L22.3 18.6 L24.6 28 L16 23 L7.4 28 L9.7 18.6 L2.4 12.3 L12 11.6 Z"
        fill="currentColor"
        stroke="#4b2a5c"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}
