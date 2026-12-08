import { CirclePause, CirclePlay, CircleStop } from 'lucide-react'
import { useState } from 'react'

import { Button } from '../../components/ui/Button'
import { type AdminEventStatus, adminApi, type EventDetail } from '../../lib/api/admin'
import { ApiError } from '../../lib/api/client'
import { Panel } from './AdminLayout'
import { STATUS_LABEL, STATUS_STYLE } from './styles'

interface Props {
  event: EventDetail
  onChange: (event: EventDetail) => void
}

/** Estado del evento: el Dúo solo se puede jugar mientras el evento está activo. */
export function LiveControlPanel({ event, onChange }: Props) {
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const run = async (key: string, action: () => Promise<EventDetail>) => {
    setBusy(key)
    setError(null)
    try {
      onChange(await action())
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo aplicar el cambio.')
    } finally {
      setBusy(null)
    }
  }
  const status = (value: AdminEventStatus) => run(`status-${value}`, () => adminApi.setStatus(event.id, value))

  return (
    <Panel
      title="Control del evento"
      icon={<CirclePlay aria-hidden="true" className="size-5 text-sl-sky" />}
      actions={
        <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${STATUS_STYLE[event.status] ?? ''}`}>
          {STATUS_LABEL[event.status] ?? event.status}
        </span>
      }
    >
      <div className="flex flex-wrap gap-2">
        {event.status === 'draft' || event.status === 'finished' ? (
          <Button
            onClick={() => void status('active')}
            loading={busy === 'status-active'}
            icon={<CirclePlay aria-hidden="true" className="size-5" />}
          >
            {event.status === 'draft' ? 'Iniciar evento' : 'Reabrir evento'}
          </Button>
        ) : null}
        {event.status === 'active' ? (
          <Button
            variant="secondary"
            onClick={() => void status('paused')}
            loading={busy === 'status-paused'}
            icon={<CirclePause aria-hidden="true" className="size-5" />}
          >
            Pausar
          </Button>
        ) : null}
        {event.status === 'paused' ? (
          <Button
            onClick={() => void status('active')}
            loading={busy === 'status-active'}
            icon={<CirclePlay aria-hidden="true" className="size-5" />}
          >
            Reanudar
          </Button>
        ) : null}
        {event.status === 'active' || event.status === 'paused' ? (
          <Button
            variant="ghost"
            onClick={() => void status('finished')}
            loading={busy === 'status-finished'}
            icon={<CircleStop aria-hidden="true" className="size-5" />}
          >
            Finalizar
          </Button>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="font-bold text-sl-pink-text">
          {error}
        </p>
      ) : null}
    </Panel>
  )
}
