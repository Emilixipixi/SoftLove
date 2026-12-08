/**
 * Voz a texto (STT) detrás de una interfaz intercambiable.
 * - browser: reconocimiento de voz del navegador; entrega texto.
 * - server: graba audio y lo entrega para que el backend lo transcriba.
 * - mock: sin micrófono; la pantalla muestra un campo de texto marcado como demo.
 * El audio nunca se guarda: vive en memoria hasta que se envía o se descarta.
 */
export type SttMode = 'browser' | 'server' | 'mock'

export type Capture = { kind: 'text'; text: string } | { kind: 'audio'; audio: Blob }

export type SttErrorCode = 'permission-denied' | 'no-microphone' | 'not-supported' | 'failed'

export class SttError extends Error {
  readonly code: SttErrorCode

  constructor(code: SttErrorCode) {
    super(code)
    this.name = 'SttError'
    this.code = code
  }
}

export interface SpeechToText {
  readonly mode: SttMode
  /** Empieza a escuchar. Rechaza con SttError si no hay permiso o micrófono. */
  start(): Promise<void>
  /** Deja de escuchar y entrega lo capturado. */
  stop(): Promise<Capture>
  /** Corta sin entregar nada (cambio de pregunta, salir de la pantalla). */
  abort(): void
}

export const STT_ERROR_MESSAGE: Record<SttErrorCode, string> = {
  'permission-denied':
    'No tengo permiso para usar el micrófono. Puedes activarlo en el navegador o responder tocando las opciones.',
  'no-microphone': 'No encontré un micrófono. Responde tocando las opciones.',
  'not-supported': 'Este navegador no puede escucharte. Responde tocando las opciones.',
  failed: 'No pude escucharte esta vez. Inténtalo de nuevo o toca una opción.',
}
