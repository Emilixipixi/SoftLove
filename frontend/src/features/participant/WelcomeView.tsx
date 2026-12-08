import { Play } from 'lucide-react'
import { useMemo, useState } from 'react'

import { SoftBotStage } from '../../components/softbot/SoftBotStage'
import { SoftBotBubble } from '../../components/softbot/SoftBotBubble'
import { Button } from '../../components/ui/Button'
import { useVoice } from '../../context/voice'
import type { PublicEvent } from '../../lib/api/types'
import { buildFaq, type FaqItem } from './faq'
import { FaqChips } from './FaqChips'

export const WELCOME_MESSAGE =
  '¡Holaaa! Soy SoftBot. ¡Qué alegría tenerte aquí! ¿Listo para descubrir tus afinidades?'

interface WelcomeViewProps {
  event: PublicEvent
  onStart: () => void
}

/** Bienvenida: SoftBot saluda, responde dudas frecuentes y "Comenzar" desbloquea la voz (iOS). */
export function WelcomeView({ event, onStart }: WelcomeViewProps) {
  const voice = useVoice()
  const [active, setActive] = useState<FaqItem | null>(null)
  const faq = useMemo(
    () =>
      buildFaq({
        maxAttempts: event.max_attempts,
        cooldownMinutes: event.cooldown_minutes,
        retentionDays: event.retention_days,
        duoEnabled: event.duo_enabled,
      }),
    [event],
  )

  const ask = (item: FaqItem) => {
    voice.unlock()
    setActive(item)
    voice.say(item.answer, { replacePending: true })
  }

  const start = () => {
    // El toque en "Comenzar" es el gesto que iOS exige para que SoftBot pueda hablar.
    voice.unlock()
    onStart()
  }

  return (
    <main className="flex flex-1 flex-col gap-5">
      <div className="flex flex-col items-center gap-3 text-center">
        <SoftBotBubble withAvatar={false} message={active ? active.answer : WELCOME_MESSAGE} />
        <SoftBotStage state={voice.speaking ? 'talking' : 'waving'} size={170} />
        <h1 className="font-display text-3xl font-bold">{event.name}</h1>
        <p className="-mt-2 text-sl-muted">{event.school}</p>
        {event.status === 'paused' ? (
          <p className="toy rounded-2xl bg-vainilla px-4 py-2 font-bold text-ink">El evento está en pausa por un momento.</p>
        ) : null}
      </div>

      <FaqChips items={faq} activeId={active?.id ?? null} onAsk={ask} />

      <Button
        className="mt-auto"
        onClick={start}
        disabled={event.status !== 'active'}
        icon={<Play aria-hidden="true" className="size-5" />}
      >
        Comenzar
      </Button>
    </main>
  )
}
