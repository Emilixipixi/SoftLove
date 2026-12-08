import { RotateCcw } from 'lucide-react'
import { useEffect } from 'react'

import { SoftBotStage } from '../../components/softbot/SoftBotStage'
import { SoftBotBubble } from '../../components/softbot/SoftBotBubble'
import { Button } from '../../components/ui/Button'
import { useVoice } from '../../context/voice'
import { useCountdown } from '../../hooks/useCountdown'
import { formatCountdown } from '../../lib/format'

interface CooldownViewProps {
  untilMs: number
  onRetry: () => void
}

export function CooldownView({ untilMs, onRetry }: CooldownViewProps) {
  const left = useCountdown(untilMs)
  const ready = left <= 0
  const { say } = useVoice()

  // En voz se dice una sola vez; la cuenta regresiva queda en pantalla.
  useEffect(() => {
    say('¡Tómate un respiro! En unos minutos puedes volver a conversar conmigo.', { replacePending: true })
  }, [say])

  return (
    <main className="flex flex-1 flex-col gap-6">
      <SoftBotBubble
        withAvatar={false}
        message={
          ready
            ? '¡Listo! Ya puedes volver a conversar conmigo.'
            : `¡Tómate un respiro! Vuelve en ${formatCountdown(left)}`
        }
      />
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <SoftBotStage state={ready ? 'excited' : 'happy'} size={150} />
        <p className="font-display text-6xl font-extrabold tabular-nums" aria-live="polite">
          {formatCountdown(left)}
        </p>
        <p className="max-w-xs text-sl-muted">Llegaste al límite de conversaciones por ahora.</p>
      </div>
      <Button onClick={onRetry} disabled={!ready} icon={<RotateCcw aria-hidden="true" className="size-5" />}>
        Volver a jugar
      </Button>
    </main>
  )
}
