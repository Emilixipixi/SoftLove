import { FlaskConical } from 'lucide-react'

interface DemoBadgeProps {
  size?: 'sm' | 'lg'
}

/** Insignia obligatoria cuando se muestran datos simulados. */
export function DemoBadge({ size = 'sm' }: DemoBadgeProps) {
  const big = size === 'lg'
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border-dashed border-sl-sky font-extrabold whitespace-nowrap ${
        big ? 'border-3 px-6 py-3 text-xl' : 'border-2 px-3 py-1 text-sm'
      }`}
    >
      <FlaskConical aria-hidden="true" className={`text-sl-sky ${big ? 'size-6' : 'size-4'}`} />
      Datos de demostración
    </span>
  )
}
