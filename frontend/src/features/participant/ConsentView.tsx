import { Check, EyeOff, LayoutGrid, Mic, Users } from 'lucide-react'
import type { ReactNode } from 'react'

import { SoftBotStage } from '../../components/softbot/SoftBotStage'
import { Button } from '../../components/ui/Button'

interface ConsentViewProps {
  school: string
  eventName: string
  retentionDays: number
  joining: boolean
  error: string | null
  onAccept: () => void
  onDecline: () => void
}

function Item({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3 rounded-2xl bg-paper px-4 py-3 text-[15px] leading-snug text-ink">
      <span className="mt-0.5 shrink-0 text-sl-sky">{icon}</span>
      <span>{children}</span>
    </li>
  )
}

export function ConsentView({
  school,
  eventName,
  retentionDays,
  joining,
  error,
  onAccept,
  onDecline,
}: ConsentViewProps) {
  const iconClass = 'size-5'
  return (
    <main className="flex flex-1 flex-col gap-5">
      <p className="text-center text-sm font-bold text-sl-muted">
        {school} · {eventName}
      </p>
      <div className="flex justify-center">
        <SoftBotStage state="waving" size={112} />
      </div>
      <h1 className="text-center font-display text-3xl font-bold">Antes de empezar</h1>
      <ul className="flex flex-col gap-2.5">
        <Item icon={<Users aria-hidden="true" className={iconClass} />}>
          Es una actividad <b>voluntaria</b> para descubrir lo que tu grupo tiene en común.
        </Item>
        <Item icon={<Mic aria-hidden="true" className={iconClass} />}>
          Si usas la voz, el micrófono solo se activa <b>mientras mantienes presionado</b> el botón, y tu
          navegador convierte tu voz en texto.
        </Item>
        <Item icon={<EyeOff aria-hidden="true" className={iconClass} />}>
          <b>No guardamos tu audio</b> ni tu nombre. Solo tus elecciones, sin saber quién eres, y se borran en{' '}
          {retentionDays} días como máximo.
        </Item>
        <Item icon={<LayoutGrid aria-hidden="true" className={iconClass} />}>
          Puedes responder <b>tocando las opciones</b> en cualquier momento.
        </Item>
      </ul>
      {error ? (
        <p role="alert" className="rounded-2xl bg-sl-pink/15 px-4 py-3 text-center font-bold text-sl-pink-text">
          {error}
        </p>
      ) : null}
      <div className="mt-auto flex flex-col gap-2">
        <Button onClick={onAccept} loading={joining} icon={<Check aria-hidden="true" className="size-5" />}>
          Acepto y quiero participar
        </Button>
        <Button variant="ghost" onClick={onDecline} disabled={joining}>
          No, gracias
        </Button>
      </div>
    </main>
  )
}
