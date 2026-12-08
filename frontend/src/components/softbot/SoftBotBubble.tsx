import { SoftBot } from './SoftBot'

interface SoftBotBubbleProps {
  message: string
  /** Muestra a SoftBot junto al globo (por defecto) o solo el globo. */
  withAvatar?: boolean
}

/** Globo de diálogo de SoftBot con subtítulo accesible. */
export function SoftBotBubble({ message, withAvatar = true }: SoftBotBubbleProps) {
  return (
    <div className="flex items-end gap-2">
      {withAvatar ? <SoftBot size={56} decorative className="shrink-0" /> : null}
      <p
        className="toy rounded-3xl rounded-bl-md bg-paper px-4 py-3 text-base leading-snug font-bold text-ink"
        aria-live="polite"
      >
        {message}
      </p>
    </div>
  )
}
