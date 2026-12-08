import { Heart } from 'lucide-react'

interface LogoProps {
  size?: 'sm' | 'md' | 'lg'
  showWordmark?: boolean
  /** Color de fondo del ícono (por defecto uva). El Dúo en pantalla usa el color del modo. */
  boxClassName?: string
}

const SIZES = {
  sm: { box: 'size-9 rounded-xl', icon: 'size-5', text: 'text-xl' },
  md: { box: 'size-11 rounded-2xl', icon: 'size-6', text: 'text-2xl' },
  lg: { box: 'size-14 rounded-2xl', icon: 'size-8', text: 'text-4xl' },
} as const

/** Logotipo SoftLove: corazón como símbolo de amistad y wordmark en Fredoka (letra redondeada del diseño kawaii). */
export function Logo({ size = 'md', showWordmark = true, boxClassName = 'bg-uva text-paper' }: LogoProps) {
  const s = SIZES[size]
  return (
    <span className="inline-flex items-center gap-3">
      <span
        className={`toy flex shrink-0 items-center justify-center ${boxClassName} ${s.box}`}
      >
        <Heart aria-hidden="true" className={s.icon} />
      </span>
      {showWordmark ? <span className={`font-display font-extrabold ${s.text}`}>SoftLove</span> : null}
    </span>
  )
}
