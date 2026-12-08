import { KeyRound } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useParams } from 'react-router-dom'

import { WorldBackdrop } from '../../components/kawaii/WorldBackdrop'
import { DUO_START_WORLD } from '../../components/kawaii/worldLooks'
import { SoftBotStage } from '../../components/softbot/SoftBotStage'
import type { SoftBotState } from '../../components/softbot/states'
import { Logo } from '../../components/ui/Logo'
import { LoadingState, MessageState } from '../../components/ui/StateViews'
import { takeLiveToken } from '../live/liveToken'
import { useLiveSocket } from '../live/useLiveSocket'
import { DuoSteps, FullscreenButton, QrCard, SpeechBubble } from './QrScreenParts'
import { useScreenQr } from './useScreenQr'

interface StatusLook {
  bot: SoftBotState
  line: string
  title: string
  note: string
}

// Solo con el evento activo el QR lleva a jugar; en los demás estados se explica qué pasa.
const STATUS: Record<string, StatusLook> = {
  draft: {
    bot: 'waving',
    line: '¡Ya casi! Estoy calentando motores.',
    title: 'Muy pronto empezamos',
    note: 'El código aparecerá aquí en cuanto arranque el evento.',
  },
  paused: {
    bot: 'thinking',
    line: 'Pausa cortita, ¡no se vayan!',
    title: 'Volvemos en un momento',
    note: 'El juego está en pausa.',
  },
  finished: {
    bot: 'happy',
    line: '¡Gracias por jugar conmigo!',
    title: '¡Gracias por jugar!',
    note: 'El evento terminó.',
  },
}

function Shell({ children }: { children: ReactNode }) {
  return (
    // Proyector: composición sin scroll, medidas en vw/vh para 1366x768 hasta 2560x1440.
    <div className="scene-light landing-rojo relative isolate flex h-dvh flex-col gap-[3vh] overflow-hidden bg-[#0e0e10] px-[3.4vw] py-[4vh] text-paper">
      <WorldBackdrop look={DUO_START_WORLD} night />
      <header className="flex items-center justify-between">
        <span className="clay rounded-full bg-paper py-1.5 pr-5 pl-1.5 text-[#0B0B0B] [--clay-edge:#E11D2E]">
          <Logo boxClassName="bg-[#E11D2E] text-paper" />
        </span>
        <FullscreenButton />
      </header>
      {children}
    </div>
  )
}

/** Pantalla para proyectar: QR gigante que abre el Dúo y SoftBot invitando a jugar. */
export function QrScreenPage() {
  const { eventId = '' } = useParams()
  const [token] = useState(() => takeLiveToken(eventId))
  const { snapshot, connection } = useLiveSocket(eventId, token)
  const qr = useScreenQr(eventId, token, snapshot?.event.code)

  if (!token || connection === 'unauthorized') {
    return (
      <Shell>
        <MessageState
          icon={<KeyRound aria-hidden="true" className="size-14 text-[#FF6B78]" />}
          title="Enlace de pantalla no válido"
          message="Ábrela desde el panel del administrador con el botón Abrir pantalla QR."
        />
      </Shell>
    )
  }
  if (!snapshot) {
    return (
      <Shell>
        <LoadingState label="Conectando con el evento…" />
      </Shell>
    )
  }

  const { event } = snapshot
  const waiting = STATUS[event.status]

  return (
    <Shell>
      {waiting ? (
        <main className="flex flex-1 flex-col items-center justify-center gap-[3vh] text-center">
          <SpeechBubble text={waiting.line} />
          <SoftBotStage state={waiting.bot} theme="inicio" finish="kawaii" size={340} decorative className="h-auto w-[18vw]" />
          <div className="clay flex flex-col gap-[1.6vh] rounded-[2.4vw] bg-[#141414] px-[3vw] py-[3vh] [--clay-edge:#E11D2E] [--clay-hi:rgb(255_255_255/0.1)]">
            <p className="font-display text-[4.5vw] leading-none font-extrabold">{waiting.title}</p>
            <p className="text-[1.8vw] font-bold text-[#C7C7C7]">{waiting.note}</p>
          </div>
        </main>
      ) : (
        <main className="grid min-h-0 flex-1 grid-cols-[auto_minmax(0,1fr)] items-center gap-[4vw]">
          <QrCard src={qr.src} failed={qr.failed} code={event.code} />
          <section className="flex flex-col items-start gap-[2vh]">
            <div className="flex items-end gap-[1vw]">
              <SoftBotStage state="waving" theme="inicio" finish="kawaii" size={340} decorative className="h-auto w-[15vw]" />
              <SpeechBubble text="¡Escaneen el código y jueguen en dúo conmigo!" />
            </div>
            {/* Panel oscuro como el inicio del Dúo: los objetos del fondo nunca tapan el texto. */}
            <div className="clay flex flex-col gap-[3vh] rounded-[2.4vw] bg-[#141414] px-[2.4vw] py-[3.4vh] [--clay-edge:#E11D2E] [--clay-hi:rgb(255_255_255/0.1)]">
              <h1 className="font-display text-[3.8vw] leading-[1.05] font-extrabold text-balance">
                ¿Qué tan conectados están?
              </h1>
              <DuoSteps />
            </div>
          </section>
        </main>
      )}
      <p className="mx-auto w-fit rounded-full bg-[#141414]/90 px-[1.4vw] py-[0.8vh] text-[1.1vw] text-[#C7C7C7]">
        Sus respuestas y su resultado solo quedan en su celular: aquí no se muestra nada.
      </p>
    </Shell>
  )
}
