import type { ReactNode } from 'react'

import type { SpeechToText } from '../../services/voice/stt'
import { MicButton, TextAnswer } from './DuoControls'
import type { useNameCapture } from './useNameCapture'

interface VoiceNamesStepProps {
  capture: ReturnType<typeof useNameCapture>
  stt: SpeechToText | null
  writeInstead: ReactNode
}

/** SoftBot pregunta el nombre del jugador 1, lo escucha, y luego el del jugador 2. */
export function VoiceNamesStep({ capture, stt, writeInstead }: VoiceNamesStepProps) {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 sm:grid-cols-2">
        {(['A', 'B'] as const).map((who, i) => (
          <div
            key={who}
            className={`rounded-2xl p-4 ${capture.step === who ? 'bg-[var(--d-a2)]' : 'bg-[var(--d-bg)]'}`}
          >
            <p className="text-sm font-bold text-[var(--d-muted)]">Jugador {i + 1}</p>
            <p className="font-round text-2xl font-bold">{capture.names[who] || '…'}</p>
          </div>
        ))}
      </div>
      {capture.step !== 'done' ? (
        <>
          <p className="text-center font-round text-2xl font-bold sm:text-3xl">
            {capture.step === 'A' ? 'Jugador 1' : 'Jugador 2'}, ¿cómo te llamas?
          </p>
          <MicButton
            listening={capture.listening}
            thinking={capture.thinking}
            disabled={!stt}
            idleLabel="Toca y di tu nombre"
            thinkingLabel="Escuchando…"
            onPress={() => void (capture.listening ? capture.stopListening() : capture.startListening())}
          />
          {capture.notice ? (
            <p role="status" className="text-center font-bold text-[var(--d-a3)]">
              {capture.notice}
            </p>
          ) : null}
          {capture.offerWriting ? (
            <TextAnswer
              id="nombre-escrito"
              label="Escribe tu nombre"
              sendLabel="Guardar nombre"
              placeholder="Tu nombre o apodo"
              maxLength={20}
              onSubmit={capture.accept}
            />
          ) : null}
          {writeInstead}
        </>
      ) : null}
    </div>
  )
}
