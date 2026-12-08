import type { TextToSpeech } from './types'

/** Sin voz: SoftBot se comunica solo con subtítulos (navegador sin speechSynthesis). */
export class SilentTts implements TextToSpeech {
  readonly available = false

  speak(): Promise<void> {
    return Promise.resolve()
  }

  cancel(): void {
    // Nada que cancelar.
  }

  unlock(): void {
    // Nada que desbloquear.
  }

  onSpeakingChange(): () => void {
    return () => undefined
  }

  onAvailabilityChange(): () => void {
    return () => undefined
  }
}
