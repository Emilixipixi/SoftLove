import type { ReactNode } from 'react'

import { KawaiiSky } from '../components/kawaii/KawaiiSky'
import { DemoBadge } from '../components/ui/DemoBadge'
import { Logo } from '../components/ui/Logo'
import { VoiceControls } from '../components/voice/VoiceControls'

interface ParticipantLayoutProps {
  children: ReactNode
  demo?: boolean
  /** Muestra los controles de voz de SoftBot (activar y repetir). */
  voice?: boolean
}

/** Contenedor Mobile First de la experiencia del estudiante. */
export function ParticipantLayout({ children, demo = false, voice = false }: ParticipantLayoutProps) {
  return (
    // Celular: cielo pastel quieto (sin 3D, para no gastar batería durante el evento).
    <div className="scene-light relative isolate min-h-dvh">
      <KawaiiSky />
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-5 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <header className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <Logo size="sm" />
            {voice ? <VoiceControls /> : null}
          </div>
          {/* La insignia de demo va en su propia línea para que nada se salga de la pantalla. */}
          {demo ? (
            <div className="flex justify-center">
              <DemoBadge />
            </div>
          ) : null}
        </header>
        {children}
      </div>
    </div>
  )
}
