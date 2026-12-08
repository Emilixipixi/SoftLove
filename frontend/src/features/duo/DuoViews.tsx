import { motion } from 'framer-motion'
import { Check, Clock, Hourglass, KeyRound, Lightbulb, Sparkles, UserPlus, X } from 'lucide-react'
import { type SyntheticEvent, useEffect, useState } from 'react'

import { Button } from '../../components/ui/Button'
import { OptionIcon } from '../../components/ui/OptionIcon'
import type { Duo, DuoResult } from '../../lib/api/types'

const card = 'toy flex flex-col gap-4 rounded-[1.75rem] bg-paper p-5 text-ink'

/** Segundos que faltan para una fecha (se actualiza cada segundo). */
function useRemaining(until: string): number {
  const target = new Date(until).getTime()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)
    return () => {
      window.clearInterval(timer)
    }
  }, [])
  return Math.max(0, Math.round((target - now) / 1000))
}

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m)}:${String(s).padStart(2, '0')}`
}

interface StartProps {
  busy: boolean
  onCreate: () => void
  onJoin: (code: string) => void
}

export function DuoStart({ busy, onCreate, onJoin }: StartProps) {
  const [code, setCode] = useState('')
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const submit = (event: SyntheticEvent) => {
    event.preventDefault()
    if (clean.length === 6) onJoin(clean)
  }
  return (
    <div className="flex flex-col gap-4">
      <section className={card}>
        <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
          <UserPlus aria-hidden="true" className="size-6 text-sl-sky" />
          Invita a un amigo
        </h2>
        <p className="text-sl-muted">
          Genera un código y muéstraselo a tu amigo, que está a tu lado. Sirve una sola vez y vence en 10 minutos.
        </p>
        <Button onClick={onCreate} loading={busy}>
          Generar mi código
        </Button>
      </section>

      <form onSubmit={submit} className={card}>
        <label htmlFor="duo-code" className="flex items-center gap-2 font-display text-xl font-extrabold">
          <KeyRound aria-hidden="true" className="size-6 text-sl-pink-text" />
          Tengo un código
        </label>
        <input
          id="duo-code"
          value={clean}
          onChange={(e) => {
            setCode(e.target.value)
          }}
          maxLength={6}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          inputMode="text"
          placeholder="ABC234"
          className="min-h-14 rounded-2xl border-2 border-chicle bg-lila text-center font-display text-3xl font-extrabold tracking-[0.3em] text-ink uppercase outline-none focus:border-chicle"
        />
        <Button type="submit" variant="secondary" disabled={clean.length !== 6 || busy}>
          Unirme
        </Button>
      </form>
    </div>
  )
}

export function DuoWaiting({ duo, busy, onCancel }: { duo: Duo; busy: boolean; onCancel: () => void }) {
  const remaining = useRemaining(duo.expires_at)
  return (
    <section className={`${card} items-center text-center`} aria-live="polite">
      <p className="font-bold text-sl-muted">Muéstrale este código a tu amigo</p>
      <p
        className="toy rounded-2xl bg-limon px-4 py-3 font-display text-4xl font-extrabold tracking-[0.2em] text-ink"
        aria-label={`Código ${(duo.code ?? '').split('').join(' ')}`}
      >
        {duo.code}
      </p>
      <p className="flex items-center gap-2 text-sm font-bold text-sl-muted">
        <Clock aria-hidden="true" className="size-4" />
        Vence en {formatClock(remaining)}
      </p>
      <p className="flex items-center gap-2 font-bold">
        <Hourglass aria-hidden="true" className="size-5 animate-pulse text-sl-sky" />
        Esperando a tu amigo…
      </p>
      <Button variant="ghost" onClick={onCancel} disabled={busy} icon={<X aria-hidden="true" className="size-5" />}>
        Cancelar
      </Button>
    </section>
  )
}

export function DuoConfirm({
  duo,
  busy,
  onConfirm,
  onCancel,
}: {
  duo: Duo
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <section className={`${card} text-center`} aria-live="polite">
      <h2 className="font-display text-2xl font-extrabold">¿Quieren compararse?</h2>
      <p className="text-sl-muted">
        Solo ustedes dos verán el resultado: lo que tienen en común y una actividad para hacer juntos. Nadie más lo ve.
      </p>
      <ul className="flex flex-col gap-2 text-left font-bold">
        <li className="flex items-center gap-2">
          {duo.me_confirmed ? (
            <Check aria-hidden="true" className="size-5 text-sl-sky" />
          ) : (
            <Hourglass aria-hidden="true" className="size-5 text-sl-muted" />
          )}
          {duo.me_confirmed ? 'Tú aceptaste' : 'Falta que aceptes'}
        </li>
        <li className="flex items-center gap-2">
          {duo.partner_confirmed ? (
            <Check aria-hidden="true" className="size-5 text-sl-sky" />
          ) : (
            <Hourglass aria-hidden="true" className="size-5 animate-pulse text-sl-muted" />
          )}
          {duo.partner_confirmed ? 'Tu amigo aceptó' : 'Esperando a tu amigo'}
        </li>
      </ul>
      {duo.me_confirmed ? null : (
        <Button onClick={onConfirm} loading={busy} icon={<Check aria-hidden="true" className="size-5" />}>
          Sí, queremos compararnos
        </Button>
      )}
      <Button variant="ghost" onClick={onCancel} disabled={busy} icon={<X aria-hidden="true" className="size-5" />}>
        No, cancelar
      </Button>
    </section>
  )
}

function AffinityRing({ value }: { value: number }) {
  const radius = 54
  const length = 2 * Math.PI * radius
  return (
    <div className="relative size-40" role="img" aria-label={`Afinidad de amistad: ${String(value)} por ciento`}>
      <svg viewBox="0 0 128 128" className="size-full -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id="duo-ring" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--color-sl-sky)" />
            <stop offset="55%" stopColor="var(--color-sl-violet)" />
            <stop offset="100%" stopColor="var(--color-sl-pink)" />
          </linearGradient>
        </defs>
        <circle cx="64" cy="64" r={radius} fill="none" stroke="#E3D9FF" strokeWidth="12" />
        <motion.circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="url(#duo-ring)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={length}
          initial={{ strokeDashoffset: length }}
          animate={{ strokeDashoffset: length * (1 - value / 100) }}
          transition={{ duration: 1.4, ease: 'easeOut' }}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-4xl font-extrabold tabular-nums">{value}%</span>
        <span className="text-xs font-bold text-sl-muted">de afinidad</span>
      </span>
    </div>
  )
}

export function DuoResultView({ result }: { result: DuoResult }) {
  return (
    <div className="flex flex-col gap-4">
      <section className={`${card} items-center text-center`}>
        <span className="text-sm font-extrabold text-sl-violet-text">Afinidad de amistad</span>
        <AffinityRing value={result.affinity} />
      </section>

      {result.common.length > 0 ? (
        <section className={card}>
          <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
            <Sparkles aria-hidden="true" className="size-5 text-sl-sky" />
            Tienen en común
          </h2>
          <ul className="grid grid-cols-2 gap-2">
            {result.common.map((item) => (
              <li key={`${item.category_label}-${item.label}`} className="toy flex items-center gap-2 rounded-2xl bg-rosa p-3 text-ink">
                <OptionIcon name={item.icon} className="size-5 shrink-0 text-sl-sky" />
                <span className="min-w-0">
                  <span className="block text-xs text-sl-muted">{item.category_label}</span>
                  <span className="block font-bold leading-tight">{item.label}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {result.differences.length > 0 ? (
        <section className={card}>
          <h2 className="font-display text-xl font-extrabold">Lo distinto también suma</h2>
          <ul className="flex flex-col gap-2 text-sl-muted">
            {result.differences.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className={`${card} border-sl-sky/40`}>
        <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
          <Lightbulb aria-hidden="true" className="size-5 text-sl-pink-text" />
          Para hacer juntos
        </h2>
        <p className="font-bold">{result.suggestion}</p>
      </section>
    </div>
  )
}
