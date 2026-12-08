import { Save, Settings2 } from 'lucide-react'
import { type SyntheticEvent, useState } from 'react'

import { Button } from '../../components/ui/Button'
import { adminApi, type EventDetail } from '../../lib/api/admin'
import { ApiError } from '../../lib/api/client'
import { Panel } from './AdminLayout'
import { fieldClass, labelClass } from './styles'

interface Props {
  event: EventDetail
  onChange: (event: EventDetail) => void
}

type NumberField = 'max_attempts' | 'cooldown_minutes' | 'stats_threshold' | 'max_duos_per_device' | 'retention_days'

const NUMBERS: { key: NumberField; label: string; min: number; max: number; hint: string }[] = [
  { key: 'max_attempts', label: 'Intentos por dispositivo', min: 1, max: 20, hint: 'Conversaciones antes de esperar' },
  { key: 'cooldown_minutes', label: 'Tiempo de espera (min)', min: 0, max: 240, hint: 'Al llegar al límite' },
  { key: 'stats_threshold', label: 'Umbral de estadísticas', min: 5, max: 100, hint: 'Nunca menor a 5' },
  { key: 'max_duos_per_device', label: 'Dúos por dispositivo', min: 0, max: 20, hint: 'Comparaciones completadas' },
  { key: 'retention_days', label: 'Borrado automático (días)', min: 1, max: 365, hint: 'Después del evento' },
]

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/4 px-4 font-bold">
      {label}
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => {
          onChange(e.target.checked)
        }}
        className="size-5 accent-sl-violet"
      />
    </label>
  )
}

export function ConfigPanel({ event, onChange }: Props) {
  const [form, setForm] = useState<
    Record<NumberField, number> & { duo_enabled: boolean; voice_ai_enabled: boolean; romantic_modes_enabled: boolean }
  >({
    max_attempts: event.max_attempts,
    cooldown_minutes: event.cooldown_minutes,
    stats_threshold: event.stats_threshold,
    max_duos_per_device: event.max_duos_per_device,
    retention_days: event.retention_days,
    duo_enabled: event.duo_enabled,
    voice_ai_enabled: event.voice_ai_enabled,
    romantic_modes_enabled: event.romantic_modes_enabled,
  })
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: SyntheticEvent) => {
    e.preventDefault()
    setBusy(true)
    setMessage(null)
    try {
      onChange(await adminApi.updateEvent(event.id, form))
      setMessage({ ok: true, text: 'Configuración guardada.' })
    } catch (error) {
      setMessage({ ok: false, text: error instanceof ApiError ? error.message : 'Revisa los valores.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel title="Configuración" icon={<Settings2 aria-hidden="true" className="size-5 text-sl-sky" />}>
      <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {NUMBERS.map(({ key, label, min, max, hint }) => (
            <label key={key} className={labelClass}>
              {label}
              <input
                type="number"
                className={fieldClass}
                min={min}
                max={max}
                required
                value={form[key]}
                onChange={(e) => {
                  setForm((f) => ({ ...f, [key]: Number(e.target.value) }))
                }}
              />
              <span className="font-normal text-sl-muted">{hint}</span>
            </label>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Toggle
            label="Modo Dúo"
            checked={form.duo_enabled}
            onChange={(v) => {
              setForm((f) => ({ ...f, duo_enabled: v }))
            }}
          />
          <Toggle
            label="Responder hablando (voz con IA)"
            checked={form.voice_ai_enabled}
            onChange={(v) => {
              setForm((f) => ({ ...f, voice_ai_enabled: v }))
            }}
          />
          <Toggle
            label="Modos Crush y Pareja en el Dúo en pantalla (solo mayores de edad)"
            checked={form.romantic_modes_enabled}
            onChange={(v) => {
              setForm((f) => ({ ...f, romantic_modes_enabled: v }))
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={busy} icon={<Save aria-hidden="true" className="size-5" />}>
            Guardar
          </Button>
          {message ? (
            <p role={message.ok ? 'status' : 'alert'} className={`font-bold ${message.ok ? 'text-sl-sky' : 'text-sl-pink-text'}`}>
              {message.text}
            </p>
          ) : null}
        </div>
      </form>
    </Panel>
  )
}
