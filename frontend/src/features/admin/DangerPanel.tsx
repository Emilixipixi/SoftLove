import { Trash2, TriangleAlert } from 'lucide-react'
import { type SyntheticEvent, useState } from 'react'

import { Button } from '../../components/ui/Button'
import { adminApi, type EventDetail } from '../../lib/api/admin'
import { ApiError } from '../../lib/api/client'
import { Panel } from './AdminLayout'
import { fieldClass } from './styles'

/** Borra todos los datos del evento. Hay que escribir el código para confirmar. */
export function DangerPanel({ event, onDeleted }: { event: EventDetail; onDeleted: () => void }) {
  const [confirmCode, setConfirmCode] = useState('')
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const matches = confirmCode.trim().toUpperCase() === event.code

  const submit = async (e: SyntheticEvent) => {
    e.preventDefault()
    if (!matches) return
    setBusy(true)
    setMessage(null)
    try {
      const result = await adminApi.deleteData(event.id, confirmCode)
      setConfirmCode('')
      setMessage({ ok: true, text: `Listo: se borraron ${String(result.participants_deleted)} dispositivos y todos sus datos.` })
      onDeleted()
    } catch (error) {
      setMessage({ ok: false, text: error instanceof ApiError ? error.message : 'No se pudo borrar.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel
      title="Eliminar datos del evento"
      icon={<TriangleAlert aria-hidden="true" className="size-5 text-sl-pink-text" />}
      className="border-sl-pink/40"
    >
      <p className="text-sl-muted">
        Borra participantes, conversaciones, respuestas, dúos y estadísticas de este evento (reales y de
        demostración). No se puede deshacer. El evento y su configuración se conservan.
      </p>
      <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1.5 text-sm font-bold">
          Escribe el código {event.code} para confirmar
          <input
            className={fieldClass}
            value={confirmCode}
            autoComplete="off"
            onChange={(e) => {
              setConfirmCode(e.target.value)
            }}
          />
        </label>
        <Button
          type="submit"
          disabled={!matches}
          loading={busy}
          className="bg-none! bg-sl-pink"
          icon={<Trash2 aria-hidden="true" className="size-5" />}
        >
          Eliminar todos los datos
        </Button>
      </form>
      {message ? (
        <p role={message.ok ? 'status' : 'alert'} className={`font-bold ${message.ok ? 'text-sl-sky' : 'text-sl-pink-text'}`}>
          {message.text}
        </p>
      ) : null}
    </Panel>
  )
}
