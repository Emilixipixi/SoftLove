import { RotateCcw, Sparkles } from 'lucide-react'

import type { ScreenDuoResult } from '../../lib/api/screenDuo'
import { AccentButton } from './DuoControls'
import { DUO_MODES } from './modes'
import type { Names, SpokenAnswers } from './types'

interface ResultViewProps {
  result: ScreenDuoResult
  names: Names
  spoken: SpokenAnswers
  onRestart: () => void
}

function QuestionDetails({ result, names, spoken }: Omit<ResultViewProps, 'onRestart'>) {
  return (
    <section className="flex w-full flex-col gap-3 text-left" aria-label="Detalle por pregunta">
      <h2 className="font-round text-3xl font-bold">Pregunta por pregunta</h2>
      {result.details.map((d) => (
        <article
          key={d.index}
          className="flex flex-col gap-3 rounded-3xl bg-[var(--d-bg)] p-4 shadow-[0_5px_0_var(--d-a2)]"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-extrabold text-[var(--d-a3)]">
                {d.index}. {d.topic}
              </p>
              <p className="font-round text-xl font-semibold">{d.prompt}</p>
            </div>
            <p className="shrink-0 text-right">
              <span className="block font-round text-3xl font-bold text-[var(--d-a3)] tabular-nums">
                {d.similarity}%
              </span>
              <span className="text-xs text-[var(--d-muted)]">compatibilidad</span>
            </p>
          </div>
          <div className="h-3 rounded-full bg-paper">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--d-a3)] via-[var(--d-a2)] to-[var(--d-a1)]"
              style={{ width: `${String(d.similarity)}%` }}
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {(['A', 'B'] as const).map((p) => (
              <p key={p} className="rounded-2xl bg-paper p-3">
                <span className="block text-sm font-extrabold text-[var(--d-a3)]">{names[p]} dijo:</span>
                <span className="text-base">{spoken[d.index]?.[p] ?? 'Sin respuesta guardada'}</span>
              </p>
            ))}
          </div>
          {d.common ? (
            <p className="text-sm">
              <span className="font-bold text-[var(--d-a3)]">En común:</span> {d.common}
            </p>
          ) : null}
          {d.comment ? <p className="text-sm text-[var(--d-muted)]">SoftBot: {d.comment}</p> : null}
        </article>
      ))}
    </section>
  )
}

/** Resultado: porcentaje grande, lo que tienen en común y el detalle de cada pregunta. */
export function ResultView({ result, names, spoken, onRestart }: ResultViewProps) {
  const measure = DUO_MODES[result.mode].measure
  return (
    <div className="flex w-full max-w-3xl flex-col items-center gap-6 text-center">
      <p className="font-round text-2xl font-semibold text-[var(--d-muted)]">
        {names.A} y {names.B}
      </p>
      <p
        className="game-title font-round text-7xl font-bold text-[var(--d-a3)] tabular-nums sm:text-9xl"
        aria-label={`${String(result.affinity)} por ciento de ${measure}`}
      >
        {result.affinity}%
      </p>
      <p className="text-xl font-bold">de {measure}</p>
      <p className="text-lg">{result.softbot_message}</p>
      {result.common.length > 0 ? (
        <ul className="flex flex-wrap justify-center gap-2">
          {result.common.map((c, i) => (
            <li
              // Puede repetirse el mismo tema y respuesta: el índice evita claves duplicadas.
              key={`${String(i)}-${c.topic}-${c.label}`}
              className="rounded-full bg-[var(--d-bg)] px-4 py-2 font-bold shadow-[0_4px_0_var(--d-a2)]"
            >
              <span className="text-[var(--d-muted)]">{c.topic}:</span> {c.label}
            </li>
          ))}
        </ul>
      ) : null}
      {result.differences.map((d) => (
        <p key={d} className="text-[var(--d-muted)]">
          {d}
        </p>
      ))}
      <p className="flex items-center gap-2 rounded-2xl bg-[var(--d-bg)] p-4 font-bold">
        <Sparkles aria-hidden="true" className="size-5 text-[var(--d-a3)]" />
        {result.suggestion}
      </p>
      <QuestionDetails result={result} names={names} spoken={spoken} />
      <AccentButton onClick={onRestart} icon={<RotateCcw aria-hidden="true" className="size-5" />}>
        Nueva partida
      </AccentButton>
    </div>
  )
}
