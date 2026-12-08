import { KeyRound } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'

import { SoftBotStage } from '../../components/softbot/SoftBotStage'
import { WorldBackdrop } from '../../components/kawaii/WorldBackdrop'
import type { WorldLook } from '../../components/kawaii/world/createKawaiiWorld'
import { QuestionStatsCard } from '../../components/ui/QuestionStatsCard'
import { LoadingState, MessageState } from '../../components/ui/StateViews'
import {
  LiveHeader,
  NoticePill,
  ParticipantsCounter,
  PausedBanner,
  QrPanel,
  SpeechBubble,
  SummaryGrid,
} from './LiveParts'
import { STEPS } from './steps'
import { takeLiveToken } from './liveToken'
import { useLiveQr } from './useLiveQr'
import { useLiveSocket } from './useLiveSocket'

const ROTATE_MS = 10_000
const NOTICE_MS = 4_000
const MILESTONE_MS = 5_000

/** Frase de SoftBot según la participación (textos fijos, sin datos individuales). */
function softBotLine(participants: number): string {
  if (participants === 0) return '¡Escanea el código y conversa conmigo!'
  if (participants < 10) return '¡Ya empezamos! ¿Quién sigue?'
  return `¡Ya somos ${participants}! Esto se pone bueno.`
}

/** Pantalla gigante. Composición sin scroll pensada para 1366x768 a 2560x1440. */
/** Mundo 3D de la pantalla Live: pocos objetos y cielo de noche, para no competir con los datos. */
const NIGHT_WORLD: WorldLook = {
  depth: 16,
  count: 18,
  ambient: true,
  kinds: ['star', 'heart', 'coin', 'planet', 'gem'],
  colors: [0xffb8d6, 0xffe27a, 0xa9dbff, 0xc6f1dc, 0xd9c3ff],
  sky: ['#2a1442', '#36194d', '#4b2a5c'],
}

export function LivePage() {
  const { eventId = '' } = useParams()
  const [token] = useState(() => takeLiveToken(eventId))
  const { snapshot, connection, notice, milestone } = useLiveSocket(eventId, token)
  const qr = useLiveQr(eventId, token, snapshot?.join_url)
  const [current, setCurrent] = useState(0)
  // Id del último aviso que ya se ocultó; el aviso se ve 4 s y luego se esconde.
  const [hiddenNoticeId, setHiddenNoticeId] = useState<number | null>(null)
  const visibleNotice = notice && notice.id !== hiddenNoticeId ? notice.message : null
  const [hiddenMilestoneId, setHiddenMilestoneId] = useState<number | null>(null)
  const celebrating = milestone && milestone.id !== hiddenMilestoneId ? milestone.participants : null

  useEffect(() => {
    if (!milestone) return
    const id = window.setTimeout(() => {
      setHiddenMilestoneId(milestone.id)
    }, MILESTONE_MS)
    return () => {
      window.clearTimeout(id)
    }
  }, [milestone])

  const questionCount = snapshot?.stats.length ?? 0
  useEffect(() => {
    if (questionCount === 0) return
    const id = window.setInterval(() => {
      setCurrent((i) => (i + 1) % questionCount)
    }, ROTATE_MS)
    return () => {
      window.clearInterval(id)
    }
  }, [questionCount])

  useEffect(() => {
    if (!notice) return
    const id = window.setTimeout(() => {
      setHiddenNoticeId(notice.id)
    }, NOTICE_MS)
    return () => {
      window.clearTimeout(id)
    }
  }, [notice])

  if (connection === 'unauthorized') {
    return (
      <div className="flex h-dvh items-center justify-center">
        <MessageState
          icon={<KeyRound aria-hidden="true" className="size-14 text-sl-pink-text" />}
          title="Enlace de pantalla no válido"
          message="Abre el enlace completo de SoftLove Live que generó el administrador."
        />
      </div>
    )
  }
  if (!snapshot) {
    return (
      <div className="flex h-dvh items-center justify-center">
        <LoadingState label="Conectando con SoftLove Live…" />
      </div>
    )
  }

  const { event } = snapshot
  const rotating = snapshot.stats[current % Math.max(questionCount, 1)]
  const activeStats = snapshot.stats.find((q) => q.question_id === event.active_question_id) ?? null
  const screen = event.live_screen
  const botLine = celebrating !== null ? `¡Llegamos a ${String(celebrating)}! ¡Increíble!` : softBotLine(snapshot.participants)
  const botState = celebrating !== null ? 'excited' : visibleNotice ? 'happy' : 'idle'
  const qrProps = { src: qr.src, failed: qr.failed, joinUrl: snapshot.join_url, code: event.code }

  let body: ReactNode
  if (event.status === 'finished') {
    body = (
      <div className="flex min-h-0 flex-1 flex-col gap-[3vh]">
        <div className="flex items-center justify-center gap-[3vw]">
          <SoftBotStage state="happy" size={220} decorative className="h-auto w-[10vw]" />
          <div>
            <p className="font-display text-[4vw] leading-none font-extrabold">¡Gracias por participar!</p>
            <p className="mt-[1vh] text-[1.6vw] font-bold text-sl-muted">
              {snapshot.participants} participantes descubrieron sus afinidades hoy.
            </p>
          </div>
        </div>
        <SummaryGrid stats={snapshot.stats} />
      </div>
    )
  } else if (event.status === 'draft') {
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-[3vh] text-center">
        <SoftBotStage state="waving" size={300} decorative className="h-auto w-[16vw]" />
        <p className="font-display text-[4.5vw] leading-none font-extrabold">¡Muy pronto empezamos!</p>
        <p className="text-[1.8vw] font-bold text-sl-muted">Prepárate para conversar con SoftBot.</p>
      </div>
    )
  } else if (screen === 'welcome') {
    body = (
      <div className="grid min-h-0 flex-1 grid-cols-[34vw_minmax(0,1fr)] items-center gap-[4vw]">
        <QrPanel {...qrProps} width="27vw" showSteps={false} />
        <div className="flex flex-col items-start gap-[3vh]">
          <div className="flex items-end gap-[1vw]">
            <SoftBotStage state="waving" size={300} decorative className="h-auto w-[14vw]" />
            <SpeechBubble text="¡Holaaa! Soy SoftBot. ¡Escanea el código y conversa conmigo!" />
          </div>
          <p className="font-display text-[4vw] leading-[1.05] font-extrabold">¿Listo para descubrir tus conexiones?</p>
          <ol className="flex flex-col gap-[1.6vh] text-[1.8vw] font-bold">
            {STEPS.map((step, i) => (
              <li key={step} className="flex items-center gap-[1vw]">
                <span className="flex size-[3vw] shrink-0 items-center justify-center rounded-full bg-chicle font-display font-extrabold text-ink">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <p className="text-[1.4vw] font-bold text-sl-muted">{snapshot.participants} participantes conectados</p>
        </div>
      </div>
    )
  } else if (screen === 'summary') {
    body = (
      <div className="flex min-h-0 flex-1 flex-col gap-[2vh]">
        <div className="flex items-center justify-between">
          <p className="font-display text-[2.6vw] font-extrabold">Así es nuestro grupo</p>
          <ParticipantsCounter value={snapshot.participants} size="md" />
        </div>
        <SummaryGrid stats={snapshot.stats} />
      </div>
    )
  } else {
    const focused = screen === 'question_results' && activeStats !== null
    const shown = focused ? activeStats : rotating
    body = (
      <div className={`grid min-h-0 flex-1 gap-[2vw] ${focused ? 'grid-cols-[20vw_minmax(0,1fr)]' : 'grid-cols-[24vw_minmax(0,1fr)_40vw]'}`}>
        <QrPanel {...qrProps} width={focused ? '15vw' : '19vw'} showSteps={!focused} />
        {focused ? null : (
          <section className="flex min-h-0 flex-col items-center justify-center gap-[1.6vh] text-center">
            <SpeechBubble text={botLine} />
            <SoftBotStage state={botState} size={260} decorative className="h-auto w-[12vw]" />
            <ParticipantsCounter value={snapshot.participants} />
            <NoticePill message={visibleNotice} />
          </section>
        )}
        <section className="flex min-h-0 flex-col justify-center gap-[2vh]">
          <div className="flex items-center justify-between">
            <p className="text-[1.05vw] font-extrabold text-limon">
              {focused
                ? 'PREGUNTA DEL MOMENTO'
                : `AFINIDADES DEL GRUPO · ${questionCount > 0 ? `${String((current % questionCount) + 1)} de ${String(questionCount)}` : ''}`}
            </p>
            {focused ? (
              <div className="flex items-center gap-[1vw]">
                <SoftBotStage state={botState} size={120} decorative className="h-auto w-[5vw]" />
                <ParticipantsCounter value={snapshot.participants} size="md" />
              </div>
            ) : null}
          </div>
          {shown ? <QuestionStatsCard stats={shown} size="xl" /> : null}
          {focused ? <NoticePill message={visibleNotice} /> : null}
        </section>
      </div>
    )
  }

  return (
    // Noche kawaii (proyector): ciruela oscuro con objetos pastel; el texto se lee de lejos.
    <div className="scene-stage relative isolate flex h-dvh flex-col gap-[3vh] overflow-hidden bg-sl-bg px-[3.4vw] py-[4vh] text-white">
      <WorldBackdrop night look={NIGHT_WORLD} />
      <LiveHeader event={event} connection={connection} />
      {event.status === 'paused' ? <PausedBanner /> : null}
      {body}
    </div>
  )
}
