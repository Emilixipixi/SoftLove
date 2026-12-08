import { OptionIcon } from './OptionIcon'

interface OptionCardProps {
  label: string
  icon: string
  selected: boolean
  disabled?: boolean
  className?: string
  onSelect: () => void
}

// Cada opción tiene su color pastel (como fichas de juguete).
const CHIP_COLORS = ['bg-rosa', 'bg-vainilla', 'bg-menta', 'bg-lavanda', 'bg-cielo', 'bg-paper']

function chipColor(label: string): string {
  let hash = 0
  for (const ch of label) hash = (hash * 31 + ch.charCodeAt(0)) % 997
  return CHIP_COLORS[hash % CHIP_COLORS.length] ?? 'bg-paper'
}

export function OptionCard({
  label,
  icon,
  selected,
  disabled = false,
  className = '',
  onSelect,
}: OptionCardProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onSelect}
      className={`${className} toy toy-press flex min-h-24 flex-col justify-between gap-3 rounded-3xl p-4 text-left text-base font-extrabold text-ink disabled:opacity-60 ${
        selected ? 'bg-uva text-paper ring-4 ring-chicle' : chipColor(label)
      }`}
    >
      <OptionIcon name={icon} className={`size-7 ${selected ? 'text-paper' : 'text-uva'}`} />
      <span>{label}</span>
    </button>
  )
}
