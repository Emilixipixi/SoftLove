import { ArrowLeft, Mic, Users } from 'lucide-react'
import { type SyntheticEvent, useState } from 'react'

import type { DuoMode } from '../../lib/api/screenDuo'
import type { SpeechToText } from '../../services/voice/stt'
import { AccentButton, fieldClass } from './DuoControls'
import { DUO_MODES } from './modes'
import { useNameCapture } from './useNameCapture'
import type { Names } from './types'
import { VoiceNamesStep } from './VoiceNamesStep'

type SetupStage = 'consent' | 'voice' | 'form'

interface SetupViewProps {
  mode: DuoMode
  onStart: (names: Names) => void
  onBack: () => void
  busy: boolean
  stt: SpeechToText | null
  voiceNames: boolean
}

/**
 * Preparación de la partida. Con micrófono: aceptan y SoftBot pregunta los nombres en voz alta;
 * al final pueden corregirlos. Sin micrófono (o si lo prefieren): escriben los nombres.
 */
export function SetupView({ mode, onStart, onBack, busy, stt, voiceNames }: SetupViewProps) {
  const info = DUO_MODES[mode]
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [accepted, setAccepted] = useState(false)
  const [stage, setStage] = useState<SetupStage>(voiceNames ? 'consent' : 'form')
  const capture = useNameCapture(stt, (said) => {
    setA(said.A)
    setB(said.B)
    setStage('form')
  })

  const submit = (e: SyntheticEvent) => {
    e.preventDefault()
    if (a.trim() && b.trim() && accepted) onStart({ A: a, B: b })
  }
  const toForm = () => {
    setA((v) => v || capture.names.A)
    setB((v) => v || capture.names.B)
    setStage('form')
  }

  const consent = (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-[var(--d-bg)] p-4">
      <input
        type="checkbox"
        checked={accepted}
        onChange={(e) => {
          setAccepted(e.target.checked)
        }}
        className="mt-1 size-5 accent-[var(--d-a1)]"
      />
      <span>
        <span className="font-bold">{info.consent}</span>{' '}
        <span className="text-[var(--d-muted)]">
          Pueden usar su nombre o un apodo. No se guardan y se borran al terminar; el audio tampoco se guarda.
        </span>
      </span>
    </label>
  )
  const writeInstead = (
    <button type="button" onClick={toForm} className="self-center text-sm font-bold text-[var(--d-muted)] underline">
      Prefiero escribir los nombres
    </button>
  )

  return (
    <div className="flex w-full max-w-xl flex-col gap-5">
      <button
        type="button"
        onClick={onBack}
        className="-ml-2 flex min-h-11 items-center gap-2 self-start rounded-full px-2 text-sm font-bold text-[var(--d-muted)] underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Cambiar modo
      </button>
      <p className="text-sm font-extrabold text-[var(--d-a3)]">Modo {info.label}</p>
      <h1 className="game-title font-round text-4xl font-bold sm:text-5xl">Dúo SoftLove</h1>
      <p className="text-lg text-[var(--d-muted)]">
        {info.intro} Empezamos con su signo zodiacal; después, preguntas rápidas que se responden con pocas palabras.
      </p>

      {stage === 'consent' ? (
        <>
          {consent}
          <AccentButton
            disabled={!accepted}
            icon={<Mic aria-hidden="true" className="size-5" />}
            onClick={() => {
              setStage('voice')
              capture.begin()
            }}
          >
            Decirle nuestros nombres a SoftBot
          </AccentButton>
          {writeInstead}
        </>
      ) : null}

      {stage === 'voice' ? <VoiceNamesStep capture={capture} stt={stt} writeInstead={writeInstead} /> : null}

      {stage === 'form' ? (
        <form onSubmit={submit} className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { id: 'jugador-a', label: 'Jugador 1', value: a, set: setA },
              { id: 'jugador-b', label: 'Jugador 2', value: b, set: setB },
            ].map((p) => (
              <label key={p.id} htmlFor={p.id} className="flex flex-col gap-2 font-bold">
                {p.label}: ¿cómo te llamamos?
                <input
                  id={p.id}
                  className={fieldClass}
                  value={p.value}
                  maxLength={20}
                  autoComplete="off"
                  placeholder="Tu nombre o apodo"
                  onChange={(e) => {
                    p.set(e.target.value)
                  }}
                />
              </label>
            ))}
          </div>
          {consent}
          <AccentButton
            type="submit"
            loading={busy}
            disabled={!a.trim() || !b.trim() || !accepted}
            icon={<Users aria-hidden="true" className="size-5" />}
          >
            Empezar
          </AccentButton>
        </form>
      ) : null}
    </div>
  )
}
