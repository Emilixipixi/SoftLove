/**
 * Voz de SoftBot (TTS) detrás de una interfaz intercambiable.
 * Implementaciones: navegador (speechSynthesis) y silenciosa. Un servicio externo podría
 * agregarse más adelante sin tocar las pantallas.
 */
export interface SpeakOptions {
  /** Descarta los mensajes pendientes de la cola (el que está sonando termina igual). */
  replacePending?: boolean
}

export interface TextToSpeech {
  /** true si este dispositivo puede hablar en español. */
  readonly available: boolean
  /** Encola un mensaje. Se resuelve cuando termina de sonar o si se descarta. */
  speak(text: string, options?: SpeakOptions): Promise<void>
  /** Corta todo: mensaje actual y pendientes. */
  cancel(): void
  /** Debe llamarse dentro de un gesto del usuario (iOS solo habla después de un toque). */
  unlock(): void
  /** Avisa cuando empieza o termina de hablar (para animar la boca de SoftBot). */
  onSpeakingChange(listener: (speaking: boolean) => void): () => void
  /** Avisa cuando cambia la disponibilidad (las voces cargan de forma asíncrona). */
  onAvailabilityChange(listener: (available: boolean) => void): () => void
}
