import { ArrowLeft, CalendarDays, School as SchoolIcon } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { DemoBadge } from '../../components/ui/DemoBadge'
import { ErrorState, LoadingState } from '../../components/ui/StateViews'
import { adminApi, type EventDetail } from '../../lib/api/admin'
import { ApiError } from '../../lib/api/client'
import { AdminLayout } from './AdminLayout'
import { ConfigPanel } from './ConfigPanel'
import { DangerPanel } from './DangerPanel'
import { LinksPanel } from './LinksPanel'
import { LiveControlPanel } from './LiveControlPanel'

export function EventPage() {
  const { eventId = '' } = useParams()
  const [event, setEvent] = useState<EventDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let ignore = false
    adminApi.event(eventId).then(
      (detail) => {
        if (ignore) return
        setEvent(detail)
        setError(null)
      },
      (e: unknown) => {
        if (!ignore) setError(e instanceof ApiError ? e.message : 'No se pudo cargar el evento.')
      },
    )
    return () => {
      ignore = true
    }
  }, [eventId, reloadKey])

  const update = useCallback((next: EventDetail) => {
    setEvent(next)
  }, [])
  const reload = useCallback(() => {
    setReloadKey((k) => k + 1)
  }, [])

  return (
    <AdminLayout>
      <Link to="/admin/eventos" className="flex min-h-11 items-center gap-2 self-start font-bold text-sl-muted">
        <ArrowLeft aria-hidden="true" className="size-5" />
        Eventos
      </Link>
      {error && !event ? <ErrorState message={error} onRetry={reload} /> : null}
      {!error && !event ? <LoadingState /> : null}
      {event ? (
        <>
          <header className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-3xl font-extrabold">{event.name}</h1>
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sl-muted">
                <span className="flex items-center gap-1.5">
                  <SchoolIcon aria-hidden="true" className="size-4" />
                  {event.school}
                </span>
                <span className="flex items-center gap-1.5">
                  <CalendarDays aria-hidden="true" className="size-4" />
                  {event.event_date}
                </span>
              </p>
            </div>
            {event.demo_mode ? <DemoBadge /> : null}
          </header>
          <LiveControlPanel event={event} onChange={update} />
          <div className="grid gap-6 lg:grid-cols-2">
            <LinksPanel key={event.id} event={event} onCodeChange={reload} />
            <ConfigPanel key={`${event.id}-${String(reloadKey)}`} event={event} onChange={update} />
          </div>
          <DangerPanel event={event} onDeleted={reload} />
        </>
      ) : null}
    </AdminLayout>
  )
}
