import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'

import { SoftBotStage } from '../../components/softbot/SoftBotStage'
import { SoftBotBubble } from '../../components/softbot/SoftBotBubble'
import type { SoftBotState } from '../../components/softbot/states'
import { OptionCard } from '../../components/ui/OptionCard'
import { ProgressBar } from '../../components/ui/ProgressBar'
import type { Question } from '../../lib/api/types'

interface QuestionViewProps {
  question: Question
  botState: SoftBotState
  index: number
  total: number
  selectedOptionId: string | null
  saving: boolean
  error: string | null
  onSelect: (optionId: string) => void
  onBack: () => void
  /** Botón para responder hablando (Fase 5). Sin él, solo tarjetas. */
  voicePanel?: ReactNode
  /** Opción que SoftBot entendió por voz y está por confirmarse. */
  highlightedOptionId?: string | null
}

export function QuestionView({
  question,
  botState,
  index,
  total,
  selectedOptionId,
  saving,
  error,
  onSelect,
  onBack,
  voicePanel,
  highlightedOptionId = null,
}: QuestionViewProps) {
  return (
    <main className="flex flex-1 flex-col gap-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          disabled={index === 0 || saving}
          aria-label="Pregunta anterior"
          className="toy toy-press flex size-11 shrink-0 items-center justify-center rounded-2xl bg-paper text-ink disabled:opacity-40"
        >
          <ChevronLeft aria-hidden="true" className="size-6" />
        </button>
        <div className="flex-1">
          <ProgressBar current={index + 1} total={total} />
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={question.id}
          className="flex flex-col gap-5"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          <div className="flex flex-col items-center gap-3">
            <SoftBotStage state={botState} size={96} decorative />
            <SoftBotBubble withAvatar={false} message={question.softbot_prompt} />
          </div>

          {voicePanel}

          <div className="grid grid-cols-2 gap-3" role="group" aria-label="Opciones">
            {question.options.map((option) => (
              <OptionCard
                key={option.id}
                label={option.label}
                icon={option.icon}
                selected={(highlightedOptionId ?? selectedOptionId) === option.id}
                disabled={saving}
                className="odd:last:col-span-2"
                onSelect={() => {
                  onSelect(option.id)
                }}
              />
            ))}
          </div>
        </motion.div>
      </AnimatePresence>

      {error ? (
        <p role="alert" className="rounded-2xl bg-sl-pink/15 px-4 py-3 text-center font-bold text-sl-pink-text">
          {error}
        </p>
      ) : null}
    </main>
  )
}
