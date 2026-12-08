import { MessageCircleQuestion } from 'lucide-react'

import type { FaqItem } from './faq'

interface FaqChipsProps {
  items: FaqItem[]
  activeId: string | null
  onAsk: (item: FaqItem) => void
}

/** Preguntas rápidas para SoftBot. Son botones: el estudiante no escribe texto libre. */
export function FaqChips({ items, activeId, onAsk }: FaqChipsProps) {
  return (
    <section aria-label="Preguntas para SoftBot" className="flex flex-col gap-2">
      <p className="flex items-center gap-2 text-sm font-bold text-sl-muted">
        <MessageCircleQuestion aria-hidden="true" className="size-4 text-sl-sky" />
        ¿Dudas? Pregúntale a SoftBot
      </p>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={activeId === item.id}
            onClick={() => {
              onAsk(item)
            }}
            className={`toy toy-press min-h-11 rounded-full px-4 text-sm font-bold ${
              activeId === item.id ? 'bg-uva text-paper' : 'bg-paper text-ink'
            }`}
          >
            {item.question}
          </button>
        ))}
      </div>
    </section>
  )
}
