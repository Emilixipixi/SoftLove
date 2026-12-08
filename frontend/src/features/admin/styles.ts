// Clases compartidas de los formularios del panel admin.
export const fieldClass =
  'min-h-12 w-full rounded-2xl border-2 border-ink bg-paper px-4 text-base text-ink outline-none focus:border-chicle'

export const labelClass = 'flex flex-col gap-1.5 text-sm font-bold'

export const STATUS_LABEL: Record<string, string> = {
  draft: 'Borrador',
  active: 'Activo',
  paused: 'En pausa',
  finished: 'Finalizado',
}

export const STATUS_STYLE: Record<string, string> = {
  draft: 'bg-lavanda text-ink',
  active: 'bg-menta text-emerald-900',
  paused: 'bg-vainilla text-amber-900',
  finished: 'bg-rosa text-sl-pink-text',
}
