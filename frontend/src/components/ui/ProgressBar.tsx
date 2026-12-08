interface ProgressBarProps {
  current: number
  total: number
}

export function ProgressBar({ current, total }: ProgressBarProps) {
  const percent = total > 0 ? Math.round((current / total) * 100) : 0
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between text-sm font-bold">
        <span>
          Pregunta {current} de {total}
        </span>
        <span className="text-sl-sky tabular-nums">{percent} %</span>
      </div>
      <div
        className="h-3 rounded-full bg-paper shadow-[inset_0_2px_3px_rgb(75_42_92/0.14)]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={current}
        aria-label="Progreso de la conversación"
      >
        <div
          className="h-full rounded-full bg-uva transition-[width] duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
