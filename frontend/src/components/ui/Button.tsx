import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost'

// Estilo "juguete" del rediseño: borde de tinta y sombra sólida que se hunde al tocar.
const VARIANTS: Record<Variant, string> = {
  primary: 'toy toy-press bg-uva text-paper font-extrabold text-lg',
  secondary: 'toy toy-press bg-paper text-ink font-bold',
  ghost: 'bg-transparent text-sl-muted font-bold',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  icon?: ReactNode
  loading?: boolean
}

export function Button({
  variant = 'primary',
  icon,
  loading = false,
  className = '',
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled === true || loading}
      aria-busy={loading || undefined}
      className={`inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full px-6 transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {loading ? (
        <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
      ) : (
        icon
      )}
      {children}
    </button>
  )
}
