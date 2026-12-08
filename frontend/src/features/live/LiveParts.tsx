import { CirclePause, Heart, Hourglass, Sparkles, WifiOff } from 'lucide-react'

import { DemoBadge } from '../../components/ui/DemoBadge'
import { OptionIcon } from '../../components/ui/OptionIcon'
import type { QuestionStats } from '../../lib/api/types'
import { STEPS } from './steps'
import type { ConnectionState, LiveEventInfo } from './useLiveSocket'

export function LiveHeader({ event, connection }: { event: LiveEventInfo; connection: ConnectionState }) {
  return (
    <header className="flex items-center justify-between">
      <div className="flex items-center gap-[1vw]">
        <div className="toy flex size-[3.6vw] items-center justify-center rounded-[1vw] bg-chicle">
          <Heart aria-hidden="true" className="size-[2vw] text-ink" />
        </div>
        <div>
          <p className="font-display text-[2.5vw] leading-none font-extrabold">SoftLove Live</p>
          <p className="text-[1.25vw] font-bold text-sl-muted">
            {event.school} · {event.name}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-[1vw]">
        {connection === 'reconnecting' ? (
          <span className="flex items-center gap-2 text-[1vw] font-bold text-sl-pink-text">
            <WifiOff aria-hidden="true" className="size-[1.4vw]" />
            Reconectando…
          </span>
        ) : null}
        {event.demo_mode ? <DemoBadge size="lg" /> : null}
      </div>
    </header>
  )
}

interface QrProps {
  src: string | null
  failed: boolean
  joinUrl: string
  code: string
  /** Tamaño de la tarjeta del QR (ancho máximo). */
  width?: string
  showSteps?: boolean
}

export function QrPanel({ src, failed, joinUrl, code, width = '19vw', showSteps = true }: QrProps) {
  return (
    <section className="flex h-fit flex-col items-center gap-[2vh] self-center toy rounded-[2vw] bg-sl-surface p-[1.6vw]">
      <p className="font-display text-[1.8vw] font-bold">Únete ahora</p>
      <div
        className="flex aspect-square w-full items-center justify-center rounded-[1.4vw] bg-white p-[0.6vw]"
        style={{ maxWidth: width }}
      >
        {src ? (
          <img src={src} alt={`Código QR para unirse: ${joinUrl}`} className="size-full" />
        ) : (
          <span className="text-center text-[1vw] font-bold text-sl-bg">
            {failed ? 'No se pudo cargar el QR' : 'Generando QR…'}
          </span>
        )}
      </div>
      <p className="font-display text-[1.6vw] font-bold tracking-[0.1em] text-sl-sky">{code}</p>
      {showSteps ? (
        <ol className="flex w-full flex-col gap-[1.2vh] text-[1.15vw] font-bold">
          {STEPS.map((step, i) => (
            <li key={step} className="flex items-center gap-[0.7vw]">
              <span className="flex size-[2.1vw] shrink-0 items-center justify-center rounded-full bg-white/12 font-display font-extrabold">
                {i + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  )
}

export function ParticipantsCounter({ value, size = 'lg' }: { value: number; size?: 'lg' | 'md' }) {
  return (
    <div className="flex flex-col items-center">
      <p
        className={`font-display leading-none font-extrabold text-limon tabular-nums ${
          size === 'lg' ? 'text-[6.5vw]' : 'text-[4vw]'
        }`}
        aria-live="polite"
      >
        {value}
      </p>
      <p className="font-display text-[1.5vw] font-bold text-sl-muted">participantes</p>
    </div>
  )
}

export function NoticePill({ message }: { message: string | null }) {
  return (
    <div className="h-[6vh]">
      {message ? (
        <p className="flex items-center gap-[0.7vw] rounded-full bg-white/10 px-[1.4vw] py-[1vh] text-[1.2vw] font-bold">
          <Sparkles aria-hidden="true" className="size-[1.4vw] text-sl-pink-text" />
          {message}
        </p>
      ) : null}
    </div>
  )
}

export function SpeechBubble({ text }: { text: string }) {
  return (
    <p className="max-w-[26vw] rounded-[1.4vw] rounded-bl-[0.4vw] bg-white px-[1.4vw] py-[1.2vh] text-[1.25vw] font-extrabold text-sl-bg">
      {text}
    </p>
  )
}

/** Tarjeta compacta para el resumen: las tres opciones más elegidas. */
function MiniStats({ stats }: { stats: QuestionStats }) {
  const top = [...stats.options].sort((a, b) => b.percent - a.percent).slice(0, 3)
  return (
    <section className="flex min-h-0 flex-col gap-[1vh] toy rounded-[1.4vw] bg-sl-surface p-[1vw]">
      <h3 className="font-display text-[1.15vw] leading-tight font-bold">{stats.label}</h3>
      {stats.ready ? (
        <ul className="flex flex-col gap-[0.8vh]">
          {top.map((option) => (
            <li key={option.option_id} className="flex flex-col gap-[0.3vh]">
              <span className="flex items-center justify-between text-[0.95vw] font-extrabold tabular-nums">
                <span className="flex min-w-0 items-center gap-[0.4vw]">
                  <OptionIcon name={option.icon} className="size-[1vw] shrink-0" />
                  <span className="truncate">{option.label}</span>
                </span>
                {option.percent} %
              </span>
              <span className="h-[0.8vh] rounded-full bg-white/10">
                <span
                  className="block h-full rounded-full bg-limon transition-[width] duration-700"
                  style={{ width: `${String(option.percent)}%` }}
                />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-[0.5vw] text-[0.95vw] text-sl-muted">
          <Hourglass aria-hidden="true" className="size-[1.1vw] shrink-0 text-sl-sky" />
          Faltan {stats.needed} respuestas
        </p>
      )}
    </section>
  )
}

export function SummaryGrid({ stats }: { stats: QuestionStats[] }) {
  return (
    <div className="grid min-h-0 flex-1 grid-cols-5 content-center gap-[1vw]">
      {stats.map((s) => (
        <MiniStats key={s.question_id} stats={s} />
      ))}
    </div>
  )
}

export function PausedBanner() {
  return (
    <div className="flex items-center justify-center gap-[0.8vw] rounded-full bg-amber-300/15 px-[1.6vw] py-[1vh] text-[1.3vw] font-extrabold text-amber-100">
      <CirclePause aria-hidden="true" className="size-[1.6vw]" />
      Evento en pausa: en un momento seguimos
    </div>
  )
}
