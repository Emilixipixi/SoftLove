import { CalendarClock, Hand } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { Button } from '../../components/ui/Button'
import { ErrorState, LoadingState, MessageState } from '../../components/ui/StateViews'
import { ParticipantLayout } from '../../layouts/ParticipantLayout'
import { ApiError } from '../../lib/api/client'
import { participantApi } from '../../lib/api/participant'
import type { PublicEvent } from '../../lib/api/types'
import { clearParticipantToken, readParticipantToken, saveParticipantToken } from '../../lib/participantSession'
import { ConsentView } from './ConsentView'
import { WelcomeView } from './WelcomeView'

type Step =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'consent' }
  | { kind: 'declined' }
  | { kind: 'welcome' }

function messageFor(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Algo salió mal. Inténtalo de nuevo.'
}

/** Carga el evento y decide si el dispositivo ya tiene una sesión válida. */
async function resolveEntry(code: string): Promise<{ event: PublicEvent; step: Step }> {
  const event = await participantApi.getEvent(code)
  const token = readParticipantToken(code)
  if (token) {
    try {
      await participantApi.getStatus(token)
      return { event, step: { kind: 'welcome' } }
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) throw error
      clearParticipantToken(code)
    }
  }
  return { event, step: { kind: 'consent' } }
}

export function EntryPage() {
  const { code = '' } = useParams()
  const navigate = useNavigate()
  const [event, setEvent] = useState<PublicEvent | null>(null)
  const [step, setStep] = useState<Step>({ kind: 'loading' })
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState<string | null>(null)

  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let ignore = false
    resolveEntry(code).then(
      (result) => {
        if (ignore) return
        setEvent(result.event)
        setStep(result.step)
      },
      (error: unknown) => {
        if (!ignore) setStep({ kind: 'error', message: messageFor(error) })
      },
    )
    return () => {
      ignore = true
    }
  }, [code, reloadKey])

  const retry = () => {
    setStep({ kind: 'loading' })
    setReloadKey((k) => k + 1)
  }

  const accept = async () => {
    setJoining(true)
    setJoinError(null)
    try {
      const { token } = await participantApi.join(code)
      saveParticipantToken(code, token)
      setStep({ kind: 'welcome' })
    } catch (error) {
      setJoinError(messageFor(error))
    } finally {
      setJoining(false)
    }
  }

  if (step.kind === 'loading') {
    return (
      <ParticipantLayout>
        <LoadingState />
      </ParticipantLayout>
    )
  }
  if (step.kind === 'error' || !event) {
    const message = step.kind === 'error' ? step.message : 'No encontramos ese evento.'
    return (
      <ParticipantLayout>
        <ErrorState message={message} onRetry={retry} />
      </ParticipantLayout>
    )
  }

  const demo = event.demo_mode
  if (event.status === 'draft' || event.status === 'finished') {
    return (
      <ParticipantLayout demo={demo}>
        <MessageState
          icon={<CalendarClock aria-hidden="true" className="size-12 text-sl-sky" />}
          title={event.status === 'draft' ? 'Este evento aún no empieza' : 'Este evento ya terminó'}
          message={
            event.status === 'draft'
              ? 'Vuelve a escanear el código cuando el evento comience.'
              : 'Gracias por participar. ¡Nos vemos en el próximo!'
          }
        />
      </ParticipantLayout>
    )
  }

  if (step.kind === 'consent') {
    return (
      <ParticipantLayout demo={demo}>
        <ConsentView
          school={event.school}
          eventName={event.name}
          retentionDays={event.retention_days}
          joining={joining}
          error={joinError}
          onAccept={() => void accept()}
          onDecline={() => {
            setStep({ kind: 'declined' })
          }}
        />
      </ParticipantLayout>
    )
  }

  if (step.kind === 'declined') {
    return (
      <ParticipantLayout demo={demo}>
        <MessageState
          icon={<Hand aria-hidden="true" className="size-12 text-sl-sky" />}
          title="No pasa nada"
          message="No guardamos nada. Si cambias de opinión, puedes volver cuando quieras."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setStep({ kind: 'consent' })
              }}
            >
              Volver
            </Button>
          }
        />
      </ParticipantLayout>
    )
  }

  return (
    <ParticipantLayout demo={demo} voice>
      <WelcomeView
        event={event}
        onStart={() => {
          void navigate(`/e/${code}/chat`)
        }}
      />
    </ParticipantLayout>
  )
}
