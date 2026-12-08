import { Lock, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'

import { WorldBackdrop } from '../../components/kawaii/WorldBackdrop'
import { SoftBotStage } from '../../components/softbot/SoftBotStage'
import { Logo } from '../../components/ui/Logo'
import { VoiceControls } from '../../components/voice/VoiceControls'
import { useVoice } from '../../context/voice'
import { configuredSttMode, createSpeechToText, type SpeechToText } from '../../services/voice/stt'
import { AccentButton } from './DuoControls'
import { ModeChooser } from './ModeChooser'
import { DUO_MODES, DUO_WORLDS, START_PALETTE } from './modes'
import { ResultView } from './ResultView'
import { botState, paletteVars, robotWidth } from './screenLook'
import { SetupView } from './SetupView'
import { TurnPanel } from './TurnPanel'
import { useScreenDuo } from './useScreenDuo'

export function ScreenDuoPage() {
  const { code = '' } = useParams()
  const [stt] = useState<SpeechToText | null>(() => createSpeechToText())
  const demoText = configuredSttMode() === 'mock'
  const game = useScreenDuo(code, stt)
  const { speaking, subtitle } = useVoice()
  const { phase, question, names, player, mode } = game
  const turn = phase.kind === 'turn' ? phase : null
  const palette = mode ? DUO_MODES[mode].palette : START_PALETTE

  return (
    <div
      className="scene-light relative isolate flex min-h-dvh flex-col gap-5 px-4 py-4 sm:gap-6 sm:px-6 sm:py-5"
      style={paletteVars(palette)}
      data-mode={mode ?? 'inicio'}
    >
      <WorldBackdrop
        key={mode ?? 'inicio'}
        look={DUO_WORLDS[mode ?? 'inicio']}
        celebrate={phase.kind === 'result' ? 1 : 0}
      />
      <header className="flex items-center justify-between">
        <span
          className={`clay rounded-full bg-paper py-1.5 pr-5 pl-1.5 ${mode ? '' : 'text-[#0B0B0B] [--clay-edge:#E11D2E]'}`}
        >
          <Logo boxClassName="bg-[var(--d-a1)] text-[var(--d-on)] transition-colors duration-700" />
        </span>
        <VoiceControls />
      </header>
      <main
        className={`grid flex-1 items-center gap-8 ${
          // Inicio: robot y panel juntos al centro, sin columnas vacías.
          phase.kind === 'setup' && !mode
            ? 'lg:grid-cols-[auto_auto] lg:justify-center lg:gap-6'
            : 'lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]'
        }`}
      >
        <section
          className={`flex flex-col items-center gap-4 ${
            // En el resultado el robot acompaña el scroll, centrado en la pantalla.
            phase.kind === 'result' ? 'lg:sticky lg:top-[max(1.5rem,calc(50dvh-16rem))] lg:self-start' : ''
          }`}
        >
          <SoftBotStage
            state={botState(phase, speaking)}
            size={340}
            decorative
            theme={mode ? DUO_MODES[mode].bot : 'inicio'}
            finish="kawaii"
            className={`h-auto ${robotWidth(phase, mode)}`}
          />
          {/* En el resultado el mensaje ya está en el panel: no se repite en la burbuja. */}
          {subtitle && phase.kind !== 'setup' && phase.kind !== 'result' ? (
            <p
              aria-live="polite"
              className="clay max-w-md rounded-3xl bg-paper px-5 py-3 text-center text-base font-extrabold text-[var(--d-text)] sm:text-lg"
            >
              {subtitle}
            </p>
          ) : null}
        </section>

        <section
          className={`clay mx-auto flex w-full flex-col items-center gap-6 rounded-[2rem] p-5 sm:rounded-[2.5rem] sm:p-10 ${
            mode
              ? 'bg-paper [--clay-edge:var(--d-a2)]'
              : 'bg-[#141414] [--clay-edge:#E11D2E] [--clay-hi:rgb(255_255_255/0.1)]'
          } ${phase.kind === 'result' ? 'max-w-3xl' : mode ? 'max-w-2xl' : 'max-w-lg'}`}
        >
          {phase.kind === 'setup' || phase.kind === 'loading' ? (
            phase.kind === 'loading' && question ? (
              <p className="text-xl font-bold text-[var(--d-muted)]">Preparando la siguiente pregunta…</p>
            ) : mode ? (
              <SetupView
                mode={mode}
                busy={phase.kind === 'loading'}
                onStart={(n) => void game.start(n)}
                onBack={() => {
                  game.chooseMode(null)
                }}
                stt={stt}
                // Con micrófono, SoftBot pregunta los nombres en voz alta; en modo demo se escriben.
                voiceNames={stt !== null && !demoText}
              />
            ) : (
              <ModeChooser modes={game.modes} onChoose={game.chooseMode} />
            )
          ) : null}

          {turn && question ? (
            <TurnPanel
              question={question}
              total={game.total}
              playerName={names[player]}
              listening={turn.listening}
              thinking={turn.thinking}
              demoText={demoText}
              micAvailable={stt !== null}
              showText={game.showText}
              notice={game.notice}
              onMic={() => void (turn.listening ? game.stopListening() : game.startListening())}
              onText={(t) => void game.submitText(t)}
              onShowText={game.showTextInput}
            />
          ) : null}

          {phase.kind === 'result' ? (
            <ResultView result={phase.result} names={names} spoken={game.spoken} onRestart={game.reset} />
          ) : null}

          {phase.kind === 'error' ? (
            <div className="flex flex-col items-center gap-4 text-center">
              <p role="alert" className="text-xl font-bold text-[var(--d-a3)]">
                {phase.message}
              </p>
              <AccentButton onClick={game.reset} icon={<RotateCcw aria-hidden="true" className="size-5" />}>
                Empezar de nuevo
              </AccentButton>
            </div>
          ) : null}
        </section>
      </main>
      {/* Pastilla detrás del aviso: los objetos del fondo nunca tapan el texto. */}
      <p
        className={`mx-auto flex w-fit items-center justify-center gap-2 rounded-full px-4 py-2 text-sm ${
          mode ? 'bg-paper/90 text-[var(--d-muted)]' : 'bg-[#141414]/90 text-[#C7C7C7]'
        }`}
      >
        <Lock aria-hidden="true" className="size-4" />
        Los nombres, las respuestas y el resultado solo quedan en este dispositivo y se borran al empezar otra partida.
      </p>
    </div>
  )
}
