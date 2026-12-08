import { Hourglass } from 'lucide-react'

import type { QuestionStats } from '../../lib/api/types'
import { OptionIcon } from './OptionIcon'

const BAR_COLORS = ['bg-limon', 'bg-chicle', 'bg-sl-sky', 'bg-sl-violet', 'bg-menta']

interface QuestionStatsCardProps {
  stats: QuestionStats
  size?: 'md' | 'xl'
}

/** Resultado agregado de una pregunta. Si no hay suficientes respuestas no muestra datos. */
export function QuestionStatsCard({ stats, size = 'md' }: QuestionStatsCardProps) {
  const xl = size === 'xl'
  return (
    <section
      className={`toy flex flex-col rounded-[1.75rem] bg-sl-surface ${xl ? 'gap-[1.6vh] p-[2.2vw]' : 'gap-3 p-5'}`}
    >
      <h2 className={`font-display font-bold ${xl ? 'text-[2.2vw] leading-tight' : 'text-xl'}`}>{stats.label}</h2>
      {stats.ready ? (
        <ul className={`flex flex-col ${xl ? 'gap-[1.4vh]' : 'gap-2.5'}`}>
          {stats.options.map((option, i) => (
            <li key={option.option_id}>
              <div className={`flex items-center justify-between font-extrabold ${xl ? 'text-[1.5vw]' : 'text-sm'}`}>
                <span className="flex items-center gap-2">
                  <OptionIcon name={option.icon} className={xl ? 'size-[1.7vw]' : 'size-4'} />
                  {option.label}
                </span>
                <span className="tabular-nums">{option.percent} %</span>
              </div>
              <div className={`mt-1 rounded-full bg-white/15 ${xl ? 'h-[1.4vh]' : 'h-2'}`}>
                <div
                  className={`rounded-full transition-[width] duration-700 ${BAR_COLORS[i % BAR_COLORS.length] ?? ''} ${xl ? 'h-[1.4vh]' : 'h-2'}`}
                  style={{ width: `${option.percent}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className={`flex items-center gap-3 text-sl-muted ${xl ? 'text-[1.4vw]' : 'text-sm'}`}>
          <Hourglass aria-hidden="true" className={`shrink-0 text-sl-sky ${xl ? 'size-[2vw]' : 'size-5'}`} />
          Esperando más participantes… faltan {stats.needed} respuestas
        </p>
      )}
    </section>
  )
}
