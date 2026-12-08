import { PauseCircle, RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'

import { SoftBotStage } from '../../components/softbot/SoftBotStage'
import type { SoftBotState } from '../../components/softbot/states'
import { Button } from '../../components/ui/Button'
import { ErrorState, LoadingState, MessageState } from '../../components/ui/StateViews'
import { useVoice } from '../../context/voice'
import { ParticipantLayout } from '../../layouts/ParticipantLayout'
import { clearParticipantToken, readParticipantToken } from '../../lib/participantSession'
import { configuredSttMode, createSpeechToText, type SpeechToText } from '../../services/voice/stt'
import { CooldownView } from './CooldownView'
import { QuestionView } from './QuestionView'
import { useQuizSession } from './useQuizSession'
import { useVoiceTurn } from './useVoiceTurn'
import { VoicePanel } from './VoicePanel'

export function QuizPage() {
  const { code = '' } = useParams()
  const navigate = useNavigate()
  const token = readParticipantToken(code)
  const quiz = useQuizSession(token)
  const { state } = quiz
  const voice = useVoice()
  // SoftBot se alegra un momento después de cada respuesta.
  const [cheering, setCheering] = useState(false)
  const cheerTimer = useRef<number | undefined>(undefined)
  const spokenQuestion = useRef<string | null>(null)
  const { say } = voice
  const questionId = quiz.question?.id
  const prompt = quiz.question?.softbot_prompt

  // SoftBot dice cada pregunta una sola vez; al pasar de pregunta se descartan los mensajes viejos.
  useEffect(() => {
    if (state.kind !== 'question' || !questionId || !prompt) return
    if (spokenQuestion.current === questionId) return
    spokenQuestion.current = questionId
    say(prompt, { replacePending: true })
  }, [state.kind, questionId, prompt, say])

  useEffect(
    () => () => {
      window.clearTimeout(cheerTimer.current)
    },
    [],
  )

  const { select } = quiz
  const saveOption = useCallback(
    (optionId: string) => {
      void select(optionId).then((saved) => {
        if (!saved) return
        window.clearTimeout(cheerTimer.current)
        setCheering(true)
        cheerTimer.current = window.setTimeout(() => {
          setCheering(false)
        }, 900)
      })
    },
    [select],
  )

  // Voz (Fase 5): solo si la universidad la permite y el teléfono puede escuchar (o modo demo).
  const [stt] = useState<SpeechToText | null>(() => createSpeechToText())
  const demoText = configuredSttMode() === 'mock'
  const voiceAvailable = quiz.voiceAiEnabled && (stt !== null || demoText)
  const turn = useVoiceTurn({
    token,
    attemptId: quiz.attemptId,
    questionId: questionId ?? null,
    enabled: voiceAvailable,
    stt,
    onConfirmed: saveOption,
  })

  const handleSelect = (optionId: string) => {
    turn.clearPending()
    void quiz.select(optionId).then((saved) => {
      if (!saved) return
      window.clearTimeout(cheerTimer.current)
      setCheering(true)
      cheerTimer.current = window.setTimeout(() => {
        setCheering(false)
      }, 900)
    })
  }

  const botState: SoftBotState = voice.speaking
    ? 'talking'
    : (turn.botState ?? (cheering ? 'happy' : 'idle'))

  useEffect(() => {
    if (state.kind === 'done') {
      void navigate(`/e/${code}/resultado`, { replace: true, state: { profile: state.profile } })
    }
    if (state.kind === 'unauthorized') clearParticipantToken(code)
  }, [state, code, navigate])

  if (!token || state.kind === 'unauthorized') return <Navigate to={`/e/${code}`} replace />

  let content
  switch (state.kind) {
    case 'loading':
    case 'done':
      content = <LoadingState />
      break
    case 'finishing':
      content = (
        <div role="status" className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <SoftBotStage state="thinking" size={170} />
          <p className="font-bold text-sl-muted">SoftBot está preparando tus resultados…</p>
        </div>
      )
      break
    case 'cooldown':
      content = <CooldownView untilMs={state.untilMs} onRetry={quiz.restart} />
      break
    case 'paused':
      content = (
        <MessageState
          icon={<PauseCircle aria-hidden="true" className="size-12 text-sl-sky" />}
          title="El evento está en pausa"
          message="Espera un momento y vuelve a intentarlo."
          action={
            <Button variant="secondary" onClick={quiz.restart} icon={<RotateCcw aria-hidden="true" className="size-5" />}>
              Intentar de nuevo
            </Button>
          }
        />
      )
      break
    case 'error':
      content = <ErrorState message={state.message} onRetry={quiz.restart} />
      break
    case 'question':
      content = quiz.question ? (
        <QuestionView
          question={quiz.question}
          botState={botState}
          index={quiz.index}
          total={quiz.total}
          selectedOptionId={quiz.selectedOptionId}
          saving={quiz.saving}
          error={quiz.saveError}
          onSelect={handleSelect}
          onBack={quiz.back}
          highlightedOptionId={turn.highlightedOptionId}
          voicePanel={
            voiceAvailable ? (
              <VoicePanel
                phase={turn.phase}
                reply={turn.reply}
                useCards={turn.useCards}
                demoText={demoText}
                onStart={() => void turn.startListening()}
                onStop={() => void turn.stopListening()}
                onSubmitText={turn.submitText}
                onCancelConfirm={turn.cancelConfirm}
              />
            ) : null
          }
        />
      ) : (
        <LoadingState />
      )
      break
  }

  return <ParticipantLayout voice>{content}</ParticipantLayout>
}
