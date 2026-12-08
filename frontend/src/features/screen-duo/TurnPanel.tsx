import type { ScreenDuoQuestion } from '../../lib/api/screenDuo'
import { MicButton, TextAnswer } from './DuoControls'

interface TurnPanelProps {
  question: ScreenDuoQuestion
  total: number
  playerName: string
  listening: boolean
  thinking: boolean
  demoText: boolean
  micAvailable: boolean
  showText: boolean
  notice: string | null
  onMic: () => void
  onText: (text: string) => void
  onShowText: () => void
}

/** Turno de un jugador: la pregunta, de quién es el turno y cómo responder (voz o texto). */
export function TurnPanel({
  question,
  total,
  playerName,
  listening,
  thinking,
  demoText,
  micAvailable,
  showText,
  notice,
  onMic,
  onText,
  onShowText,
}: TurnPanelProps) {
  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-6 text-center">
      <p className="text-base font-extrabold text-[var(--d-a3)]">
        Pregunta {question.index} de {total} · {question.topic}
      </p>
      <p className="game-title font-round text-3xl leading-[1.12] font-bold text-balance sm:text-5xl">
        {question.prompt}
      </p>
      <p className="rounded-full bg-[var(--d-a1)] px-6 py-2 font-round text-2xl font-bold text-[var(--d-on)] shadow-[0_6px_0_var(--d-a3)] sm:px-7 sm:text-3xl">
        Turno de {playerName}
      </p>
      {demoText ? (
        <TextAnswer
          id="duo-respuesta"
          label="Modo demo sin micrófono: escribe lo que dirías"
          sendLabel="Enviar respuesta"
          disabled={thinking}
          onSubmit={onText}
        />
      ) : (
        <MicButton
          listening={listening}
          thinking={thinking}
          disabled={!micAvailable}
          idleLabel={`${playerName}, toca y responde`}
          thinkingLabel="Pensando…"
          onPress={onMic}
        />
      )}
      {notice ? (
        <p role="status" className="font-bold text-[var(--d-a3)]">
          {notice}
        </p>
      ) : null}
      {!demoText && showText ? (
        <TextAnswer
          id="duo-respuesta"
          label={`${playerName}, escribe tu respuesta`}
          sendLabel="Enviar respuesta"
          disabled={thinking}
          onSubmit={onText}
        />
      ) : null}
      {!demoText && !showText ? (
        <button type="button" onClick={onShowText} className="text-sm font-bold text-[var(--d-muted)] underline">
          Prefiero escribir mi respuesta
        </button>
      ) : null}
    </div>
  )
}
