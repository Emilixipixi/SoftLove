import { HeartHandshake, Lock, RotateCcw, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'

import { SoftBotStage } from '../../components/softbot/SoftBotStage'
import { SoftBotBubble } from '../../components/softbot/SoftBotBubble'
import { ErrorState, LoadingState } from '../../components/ui/StateViews'
import { useVoice } from '../../context/voice'
import { ParticipantLayout } from '../../layouts/ParticipantLayout'
import { ApiError } from '../../lib/api/client'
import { participantApi } from '../../lib/api/participant'
import type { ParticipantStatus, Profile, PublicEvent } from '../../lib/api/types'
import { readParticipantToken } from '../../lib/participantSession'

// Pasteles con fuerza suficiente para verse sobre la pista lila.
const TRAIT_COLORS = ['bg-[#6fb6f2]', 'bg-[#b48cf5]', 'bg-chicle']

function profileFromState(state: unknown): Profile | null {
  if (typeof state === 'object' && state !== null && 'profile' in state) {
    return (state as { profile: Profile }).profile
  }
  return null
}

const linkBase =
  'inline-flex min-h-14 items-center justify-center gap-2.5 rounded-full px-6 text-lg font-extrabold'

export function ResultPage() {
  const { code = '' } = useParams()
  const location = useLocation()
  const token = readParticipantToken(code)
  const [profile, setProfile] = useState<Profile | null>(() => profileFromState(location.state))
  const [status, setStatus] = useState<ParticipantStatus | null>(null)
  // Para saber si la universidad activó el Modo Dúo.
  const [eventInfo, setEventInfo] = useState<PublicEvent | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [reloadKey, setReloadKey] = useState(0)
  const { say, speaking } = useVoice()
  const announced = useRef(false)

  // SoftBot anuncia el perfil una sola vez.
  useEffect(() => {
    if (!profile || announced.current) return
    announced.current = true
    say(
      `¡Lo conseguimos! Tu perfil de hoy es: ${profile.title}. ¿Quieres ver las afinidades del grupo o compararte con un amigo?`,
      { replacePending: true },
    )
  }, [profile, say])

  useEffect(() => {
    let ignore = false
    participantApi.getEvent(code).then(
      (info) => {
        if (!ignore) setEventInfo(info)
      },
      () => undefined,
    )
    return () => {
      ignore = true
    }
  }, [code])

  useEffect(() => {
    if (!token) return
    let ignore = false
    Promise.all([participantApi.getResult(token), participantApi.getStatus(token)]).then(
      ([result, current]) => {
        if (ignore) return
        setProfile(result)
        setStatus(current)
        setError(null)
      },
      (e: unknown) => {
        if (!ignore) setError(e instanceof ApiError ? e.message : 'Algo salió mal.')
      },
    )
    return () => {
      ignore = true
    }
  }, [token, reloadKey])

  if (!token) return <Navigate to={`/e/${code}`} replace />
  if (error && !profile) {
    return (
      <ParticipantLayout>
        <ErrorState message={error} onRetry={() => {
            setReloadKey((k) => k + 1)
          }} />
      </ParticipantLayout>
    )
  }
  if (!profile) {
    return (
      <ParticipantLayout>
        <LoadingState />
      </ParticipantLayout>
    )
  }

  const left = status?.attempts_left
  return (
    <ParticipantLayout voice>
      <main className="flex flex-1 flex-col gap-5">
        <p className="flex items-center justify-center gap-2 text-sm font-bold text-sl-muted">
          <Lock aria-hidden="true" className="size-4 text-sl-sky" />
          Solo tú ves este resultado
        </p>
        <div className="flex items-end gap-2">
          <SoftBotStage state={speaking ? 'talking' : 'excited'} size={96} decorative className="shrink-0" />
          <SoftBotBubble
            withAvatar={false}
            message="¡Lo conseguimos! Ya tengo tus resultados. ¿Quieres ver las afinidades del grupo o compararte con un amigo?"
          />
        </div>

        <section className="toy rounded-[1.75rem] bg-paper text-ink">
          <div className="flex flex-col gap-4 rounded-[1.65rem] p-5">
            <span className="text-sm font-extrabold text-sl-violet-text">Tu perfil de hoy</span>
            <h1 className="font-display text-2xl leading-tight font-extrabold sm:text-3xl">{profile.title}</h1>
            <ul className="flex flex-col gap-3">
              {profile.traits.map((trait, i) => (
                <li key={trait.key}>
                  <div className="flex justify-between text-sm font-bold">
                    <span>{trait.label}</span>
                    <span className="tabular-nums">{trait.percent} %</span>
                  </div>
                  <div className="mt-1 h-3 rounded-full bg-lila shadow-[inset_0_2px_3px_rgb(75_42_92/0.14)]">
                    <div
                      className={`h-full rounded-full ${TRAIT_COLORS[i] ?? 'bg-sl-sky'}`}
                      style={{ width: `${trait.percent}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="mt-auto flex flex-col gap-3">
          <Link
            to={`/e/${code}/grupo`}
            className={`${linkBase} toy toy-press bg-uva text-paper`}
          >
            <Users aria-hidden="true" className="size-5" />
            Ver afinidades del grupo
          </Link>
          {eventInfo?.duo_enabled ? (
            <Link
              to={`/e/${code}/duo`}
              className={`${linkBase} toy toy-press bg-paper text-ink`}
            >
              <HeartHandshake aria-hidden="true" className="size-5" />
              Compararme con un amigo
            </Link>
          ) : null}
          {left === 0 ? (
            <p className="text-center font-bold text-sl-muted">
              Ya usaste tus conversaciones. Podrás volver a jugar en unos minutos.
            </p>
          ) : (
            <Link to={`/e/${code}/chat`} className={`${linkBase} text-sl-muted`}>
              <RotateCcw aria-hidden="true" className="size-5" />
              Volver a jugar{left !== undefined ? ` · te quedan ${left}` : ''}
            </Link>
          )}
        </div>
      </main>
    </ParticipantLayout>
  )
}
