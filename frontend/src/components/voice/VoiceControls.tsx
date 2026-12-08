import { RotateCcw, Volume2, VolumeX } from 'lucide-react'

import { useVoice } from '../../context/voice'

const iconButton =
  'toy toy-press flex size-11 items-center justify-center rounded-2xl bg-paper text-ink disabled:opacity-40'

/** Activar o desactivar la voz de SoftBot y repetir el último mensaje. */
export function VoiceControls() {
  const { enabled, available, subtitle, setEnabled, repeat } = useVoice()

  if (!available) {
    // Sin voz en español en este dispositivo: SoftBot sigue con subtítulos.
    return (
      <span
        className="toy flex min-h-11 items-center gap-1.5 rounded-full bg-paper px-4 text-sm font-bold text-sl-subtle"
        title="Este dispositivo no tiene voz en español"
      >
        <VolumeX aria-hidden="true" className="size-4" />
        Solo texto
      </span>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className={iconButton}
        onClick={repeat}
        disabled={!enabled || !subtitle}
        aria-label="Repetir el último mensaje de SoftBot"
      >
        <RotateCcw aria-hidden="true" className="size-5" />
      </button>
      <button
        type="button"
        className={iconButton}
        onClick={() => {
          setEnabled(!enabled)
        }}
        aria-pressed={enabled}
        aria-label={enabled ? 'Desactivar la voz de SoftBot' : 'Activar la voz de SoftBot'}
      >
        {enabled ? (
          <Volume2 aria-hidden="true" className="size-5 text-sl-sky" />
        ) : (
          <VolumeX aria-hidden="true" className="size-5 text-sl-subtle" />
        )}
      </button>
    </div>
  )
}
