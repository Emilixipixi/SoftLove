import { motion } from 'framer-motion'
import { Check, Keyboard, Mic, MicOff, Send, Square, Undo2 } from 'lucide-react'
import { type SyntheticEvent, useState } from 'react'

import { CONFIRM_DELAY_MS, type VoicePhase } from './useVoiceTurn'

interface VoicePanelProps {
  phase: VoicePhase
  reply: string | null
  useCards: boolean
  /** Modo demo sin micrófono: campo de texto en lugar del botón. */
  demoText: boolean
  onStart: () => void
  onStop: () => void
  onSubmitText: (text: string) => void
  onCancelConfirm: () => void
}

/** Ondas animadas mientras escucha (indicativas: no miden el volumen real). */
function ListeningWaves() {
  return (
    <span aria-hidden="true" className="flex h-6 items-end gap-1">
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.span
          key={i}
          className="w-1.5 rounded-full bg-white"
          animate={{ height: [6, 22, 10, 18, 6] }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.12, ease: 'easeInOut' }}
        />
      ))}
    </span>
  )
}

function DemoTextInput({ disabled, onSubmit }: { disabled: boolean; onSubmit: (text: string) => void }) {
  const [text, setText] = useState('')
  const handle = (event: SyntheticEvent) => {
    event.preventDefault()
    if (!text.trim()) return
    onSubmit(text)
    setText('')
  }
  return (
    <form onSubmit={handle} className="flex w-full flex-col gap-2">
      <label htmlFor="demo-answer" className="flex items-center gap-2 text-sm font-bold text-sl-muted">
        <Keyboard aria-hidden="true" className="size-4" />
        Modo demo sin micrófono: escribe lo que dirías
      </label>
      <div className="flex gap-2">
        <input
          id="demo-answer"
          value={text}
          maxLength={300}
          autoComplete="off"
          disabled={disabled}
          onChange={(event) => {
            setText(event.target.value)
          }}
          className="min-h-12 flex-1 rounded-2xl border-2 border-chicle/70 bg-paper px-4 text-base text-ink outline-none focus:border-uva"
          placeholder="Por ejemplo: me encanta el rock"
        />
        <button
          type="submit"
          disabled={disabled || !text.trim()}
          aria-label="Enviar respuesta"
          className="toy toy-press flex size-12 items-center justify-center rounded-2xl bg-uva text-paper disabled:opacity-50"
        >
          <Send aria-hidden="true" className="size-5" />
        </button>
      </div>
    </form>
  )
}

export function VoicePanel({
  phase,
  reply,
  useCards,
  demoText,
  onStart,
  onStop,
  onSubmitText,
  onCancelConfirm,
}: VoicePanelProps) {
  const listening = phase.kind === 'listening'
  const thinking = phase.kind === 'thinking'

  if (phase.kind === 'confirm') {
    return (
      <div
        role="status"
        className="relative flex w-full items-center gap-3 overflow-hidden rounded-3xl border border-sl-sky/50 bg-sl-sky/12 p-4"
      >
        <Check aria-hidden="true" className="size-6 shrink-0 text-sl-sky" />
        <p className="flex-1 font-bold">
          Entendí: <span className="text-sl-sky">{phase.label}</span>
        </p>
        <button
          type="button"
          onClick={onCancelConfirm}
          className="toy toy-press flex min-h-11 items-center gap-1.5 rounded-full bg-paper px-4 text-sm font-bold text-ink"
        >
          <Undo2 aria-hidden="true" className="size-4" />
          Cambiar
        </button>
        <motion.span
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-1 bg-sl-sky"
          initial={{ width: '100%' }}
          animate={{ width: '0%' }}
          transition={{ duration: CONFIRM_DELAY_MS / 1000, ease: 'linear' }}
        />
      </div>
    )
  }

  return (
    <div className="flex w-full flex-col items-center gap-3">
      {reply ? (
        <p aria-live="polite" className="rounded-2xl bg-paper px-4 py-2 text-center text-sm font-bold text-ink">
          {reply}
        </p>
      ) : null}

      {demoText ? (
        <DemoTextInput disabled={thinking} onSubmit={onSubmitText} />
      ) : (
        <button
          type="button"
          onClick={listening ? onStop : onStart}
          disabled={thinking}
          aria-pressed={listening}
          className={`flex min-h-14 items-center gap-3 rounded-full px-6 text-lg font-extrabold transition active:scale-[0.98] disabled:opacity-60 ${
            listening
              ? 'toy bg-uva text-paper'
              : 'toy toy-press bg-chicle text-ink'
          }`}
        >
          {listening ? (
            <>
              <ListeningWaves />
              <Square aria-hidden="true" className="size-5" />
              Toca para terminar
            </>
          ) : thinking ? (
            <>
              <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Pensando…
            </>
          ) : (
            <>
              <Mic aria-hidden="true" className="size-6" />
              Toca y responde hablando
            </>
          )}
        </button>
      )}

      {phase.kind === 'error' ? (
        <p role="alert" className="flex items-start gap-2 text-center text-sm font-bold text-sl-pink-text">
          <MicOff aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {phase.message}
        </p>
      ) : (
        <p className="text-center text-sm text-sl-muted">
          {useCards ? 'Elige una opción aquí abajo.' : 'O toca una opción. El audio no se guarda.'}
        </p>
      )}
    </div>
  )
}
