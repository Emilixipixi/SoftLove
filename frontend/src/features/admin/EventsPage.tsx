import { CalendarDays, ChevronRight, Plus, School as SchoolIcon, Users } from 'lucide-react'
import { type SyntheticEvent, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { Button } from '../../components/ui/Button'
import { DemoBadge } from '../../components/ui/DemoBadge'
import { ErrorState, LoadingState, MessageState } from '../../components/ui/StateViews'
import { adminApi, type EventSummary, type School } from '../../lib/api/admin'
import { ApiError } from '../../lib/api/client'
import { AdminLayout, Panel } from './AdminLayout'
import { fieldClass, labelClass, STATUS_LABEL, STATUS_STYLE } from './styles'

const NEW_SCHOOL = '__nuevo__'

function today(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${String(d.getFullYear())}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function CreateEventForm({ schools, onCreated }: { schools: School[]; onCreated: (id: string, liveUrl: string) => void }) {
  const [schoolId, setSchoolId] = useState(schools[0]?.id ?? NEW_SCHOOL)
  const [schoolName, setSchoolName] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(today)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      let school = schoolId
      if (school === NEW_SCHOOL) school = (await adminApi.createSchool(schoolName, null)).id
      const created = await adminApi.createEvent({
        school_id: school,
        name,
        description,
        event_date: date,
      })
      onCreated(created.id, created.live_url)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo crear el evento.')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="grid gap-4 sm:grid-cols-2">
      <label className={labelClass}>
        Institución
        <select
          className={fieldClass}
          value={schoolId}
          onChange={(e) => {
            setSchoolId(e.target.value)
          }}
        >
          {schools.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
              {s.is_demo ? ' (demo)' : ''}
            </option>
          ))}
          <option value={NEW_SCHOOL}>Otra institución…</option>
        </select>
      </label>
      {schoolId === NEW_SCHOOL ? (
        <label className={labelClass}>
          Nombre de la institución
          <input
            className={fieldClass}
            required
            minLength={2}
            maxLength={120}
            value={schoolName}
            onChange={(e) => {
              setSchoolName(e.target.value)
            }}
          />
        </label>
      ) : null}
      <label className={labelClass}>
        Nombre del evento
        <input
          className={fieldClass}
          required
          minLength={2}
          maxLength={120}
          placeholder="Día de la Amistad"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
          }}
        />
      </label>
      <label className={labelClass}>
        Fecha
        <input
          className={fieldClass}
          type="date"
          required
          value={date}
          onChange={(e) => {
            setDate(e.target.value)
          }}
        />
      </label>
      <label className={`${labelClass} sm:col-span-2`}>
        Descripción (opcional)
        <input
          className={fieldClass}
          maxLength={500}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value)
          }}
        />
      </label>
      {error ? (
        <p role="alert" className="font-bold text-sl-pink-text sm:col-span-2">
          {error}
        </p>
      ) : null}
      <div className="sm:col-span-2">
        <Button type="submit" loading={busy} icon={<Plus aria-hidden="true" className="size-5" />}>
          Crear evento
        </Button>
      </div>
    </form>
  )
}

function EventRow({ event }: { event: EventSummary }) {
  return (
    <Link
      to={`/admin/eventos/${event.id}`}
      className="toy toy-press flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-paper p-4 text-ink"
    >
      <div className="min-w-0 flex-1">
        <p className="font-display text-lg font-extrabold">{event.name}</p>
        <p className="flex items-center gap-1.5 text-sm text-sl-muted">
          <SchoolIcon aria-hidden="true" className="size-4" />
          {event.school}
        </p>
      </div>
      <span className="flex items-center gap-1.5 text-sm text-sl-muted">
        <CalendarDays aria-hidden="true" className="size-4" />
        {event.event_date}
      </span>
      <span className="flex items-center gap-1.5 text-sm font-bold">
        <Users aria-hidden="true" className="size-4 text-sl-sky" />
        {event.participants}
      </span>
      <span className="font-mono text-sm text-sl-sky">{event.code}</span>
      {event.demo_mode ? <DemoBadge /> : null}
      <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${STATUS_STYLE[event.status] ?? ''}`}>
        {STATUS_LABEL[event.status] ?? event.status}
      </span>
      <ChevronRight aria-hidden="true" className="size-5 text-sl-muted" />
    </Link>
  )
}

export function EventsPage() {
  const navigate = useNavigate()
  const [events, setEvents] = useState<EventSummary[] | null>(null)
  const [schools, setSchools] = useState<School[]>([])
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    let ignore = false
    Promise.all([adminApi.events(), adminApi.schools()]).then(
      ([list, schoolList]) => {
        if (ignore) return
        setEvents(list)
        setSchools(schoolList)
        setError(null)
      },
      (e: unknown) => {
        if (!ignore) setError(e instanceof ApiError ? e.message : 'No se pudieron cargar los eventos.')
      },
    )
    return () => {
      ignore = true
    }
  }, [reloadKey])

  return (
    <AdminLayout>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold">Eventos</h1>
        <Button
          variant={creating ? 'secondary' : 'primary'}
          onClick={() => {
            setCreating((v) => !v)
          }}
          icon={<Plus aria-hidden="true" className="size-5" />}
        >
          {creating ? 'Cerrar' : 'Nuevo evento'}
        </Button>
      </div>

      {creating ? (
        <Panel title="Nuevo evento">
          <CreateEventForm
            schools={schools}
            onCreated={(id, liveUrl) => {
              void navigate(`/admin/eventos/${id}`, { state: { liveUrl } })
            }}
          />
          <p className="text-sm text-sl-muted">
            El evento empieza en borrador. Podrás ajustar intentos, umbral, Modo Dúo y voz en su página.
          </p>
        </Panel>
      ) : null}

      {error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            setReloadKey((k) => k + 1)
          }}
        />
      ) : null}
      {!error && events === null ? <LoadingState /> : null}
      {events?.length === 0 ? (
        <MessageState
          icon={<CalendarDays aria-hidden="true" className="size-12 text-sl-sky" />}
          title="Todavía no hay eventos"
          message="Crea el primero o carga los datos de demostración con python -m app.seed."
        />
      ) : null}
      <div className="flex flex-col gap-3">
        {events?.map((event) => (
          <EventRow key={event.id} event={event} />
        ))}
      </div>
    </AdminLayout>
  )
}
