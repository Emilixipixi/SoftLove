import { BarChart3, CheckCircle2, HeartHandshake, Smartphone } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'

import { DemoBadge } from '../../components/ui/DemoBadge'
import { QuestionStatsCard } from '../../components/ui/QuestionStatsCard'
import { adminApi, type AdminStats } from '../../lib/api/admin'
import { Panel } from './AdminLayout'

const REFRESH_MS = 5000

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: number }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-4">
      {icon}
      <div>
        <p className="font-display text-3xl font-extrabold tabular-nums">{value}</p>
        <p className="text-sm text-sl-muted">{label}</p>
      </div>
    </div>
  )
}

/** Solo agregados con el umbral aplicado. Nunca respuestas individuales ni resultados de dúos. */
export function StatsPanel({ eventId, version }: { eventId: string; version: number }) {
  const [stats, setStats] = useState<AdminStats | null>(null)

  useEffect(() => {
    let ignore = false
    const load = () => {
      adminApi.stats(eventId).then(
        (next) => {
          if (!ignore) setStats(next)
        },
        () => undefined,
      )
    }
    load()
    const timer = window.setInterval(load, REFRESH_MS)
    return () => {
      ignore = true
      window.clearInterval(timer)
    }
  }, [eventId, version])

  return (
    <Panel
      title="Estadísticas del grupo"
      icon={<BarChart3 aria-hidden="true" className="size-5 text-sl-sky" />}
      actions={stats?.demo_mode ? <DemoBadge /> : null}
    >
      {stats ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Metric
              icon={<Smartphone aria-hidden="true" className="size-7 text-sl-sky" />}
              label={stats.demo_mode ? 'Dispositivos (demo)' : 'Dispositivos'}
              value={stats.participants}
            />
            <Metric
              icon={<CheckCircle2 aria-hidden="true" className="size-7 text-sl-violet-text" />}
              label="Conversaciones completadas"
              value={stats.completed_attempts}
            />
            <Metric
              icon={<HeartHandshake aria-hidden="true" className="size-7 text-sl-pink-text" />}
              label="Dúos completados (solo el número)"
              value={stats.duos_completed}
            />
          </div>
          {stats.demo_mode ? (
            <p className="text-sm text-sl-muted">
              Mostrando datos simulados. Participantes reales: {stats.real_participants}.
            </p>
          ) : null}
          <p className="text-sm text-sl-muted">
            Cada pregunta se muestra al llegar a {stats.threshold} respuestas (última conversación de cada dispositivo).
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {stats.questions.map((q) => (
              <QuestionStatsCard key={q.question_id} stats={q} />
            ))}
          </div>
        </>
      ) : (
        <p className="text-sl-muted">Cargando estadísticas…</p>
      )}
    </Panel>
  )
}
