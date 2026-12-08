import { ArrowLeft, Lock, RotateCcw } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'

import { SoftBotStage } from '../../components/softbot/SoftBotStage'
import type { SoftBotState } from '../../components/softbot/states'
import { SoftBotBubble } from '../../components/softbot/SoftBotBubble'
import { Button } from '../../components/ui/Button'
import { LoadingState } from '../../components/ui/StateViews'
import { useVoice } from '../../context/voice'
import { ParticipantLayout } from '../../layouts/ParticipantLayout'
import type { Duo } from '../../lib/api/types'
import { readParticipantToken } from '../../lib/participantSession'
import { DuoConfirm, DuoResultView, DuoStart, DuoWaiting } from './DuoViews'
import { useDuo } from './useDuo'

function botFor(duo: Duo | null): { state: SoftBotState; message: string } {
  if (!duo) {
    return {
      state: 'waving',
      message: '¡Compárate con un amigo! Uno genera un código y el otro lo escribe. Solo ustedes verán el resultado.',
    }
  }
  switch (duo.status) {
    case 'waiting':
      return { state: 'idle', message: 'Muéstrale el código a tu amigo para que lo escriba en su teléfono.' }
    case 'pending_confirmation':
      return { state: 'thinking', message: '¡Ya están conectados! Ambos tienen que aceptar para ver el resultado.' }
    case 'completed':
      return { state: 'excited', message: duo.result?.softbot_message ?? '¡Listo!' }
    case 'cancelled':
      return { state: 'surprised', message: 'Esta comparación se canceló. Pueden intentarlo de nuevo cuando quieran.' }
    case 'expired':
      return { state: 'surprised', message: 'El código venció. Generen uno nuevo para compararse.' }
  }
}

export function DuoPage() {
  const { code = '' } = useParams()
  const token = readParticipantToken(code)
  const duoState = useDuo(code, token)
  const { duo } = duoState
  const { say, speaking } = useVoice()
  const bot = botFor(duo)

  // SoftBot dice cada cambio de estado una vez (el resultado, en ambos teléfonos).
  const lastSpoken = useRef<string | null>(null)
  useEffect(() => {
    const key = `${duo?.id ?? 'inicio'}:${duo?.status ?? ''}`
    if (lastSpoken.current === key) return
    lastSpoken.current = key
    if (duo?.status === 'completed' && duo.result) {
      say(`¡Tienen ${String(duo.result.affinity)} por ciento de afinidad de amistad! ${duo.result.softbot_message}`, {
        replacePending: true,
      })
    } else if (duo) {
      say(bot.message, { replacePending: true })
    }
  }, [duo, bot.message, say])

  if (!token) return <Navigate to={`/e/${code}`} replace />

  const closed = duo?.status === 'cancelled' || duo?.status === 'expired'
  return (
    <ParticipantLayout voice>
      <main className="flex flex-1 flex-col gap-5">
        <Link to={`/e/${code}/resultado`} className="flex min-h-11 items-center gap-2 self-start font-bold text-sl-muted">
          <ArrowLeft aria-hidden="true" className="size-5" />
          Mi resultado
        </Link>
        <h1 className="font-display text-3xl font-extrabold">Modo Dúo</h1>

        <div className="flex items-end gap-2">
          <SoftBotStage state={speaking ? 'talking' : bot.state} size={96} decorative className="shrink-0" />
          <SoftBotBubble withAvatar={false} message={bot.message} />
        </div>

        {duoState.error ? (
          <p role="alert" className="rounded-2xl bg-sl-pink/15 p-3 text-center font-bold text-sl-pink-text">
            {duoState.error}
          </p>
        ) : null}

        {duoState.loading ? <LoadingState /> : null}

        {!duoState.loading && !duo ? (
          <DuoStart
            busy={duoState.busy}
            onCreate={() => void duoState.create()}
            onJoin={(duoCode) => void duoState.join(duoCode)}
          />
        ) : null}

        {duo?.status === 'waiting' ? (
          <DuoWaiting duo={duo} busy={duoState.busy} onCancel={() => void duoState.cancel()} />
        ) : null}

        {duo?.status === 'pending_confirmation' ? (
          <DuoConfirm
            duo={duo}
            busy={duoState.busy}
            onConfirm={() => void duoState.confirm()}
            onCancel={() => void duoState.cancel()}
          />
        ) : null}

        {duo?.status === 'completed' && duo.result ? <DuoResultView result={duo.result} /> : null}

        {closed || duo?.status === 'completed' ? (
          <Button
            variant={closed ? 'primary' : 'secondary'}
            onClick={duoState.reset}
            icon={<RotateCcw aria-hidden="true" className="size-5" />}
          >
            {closed ? 'Intentar de nuevo' : 'Compararme con otro amigo'}
          </Button>
        ) : null}

        <p className="mt-auto flex items-center justify-center gap-2 text-center text-sm text-sl-muted">
          <Lock aria-hidden="true" className="size-4 shrink-0" />
          El resultado solo aparece en estos dos teléfonos. Nunca en la pantalla gigante.
        </p>
      </main>
    </ParticipantLayout>
  )
}
