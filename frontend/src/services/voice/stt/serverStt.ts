import { type Capture, type SpeechToText, SttError } from './types'

const PREFERRED_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']

export function canRecord(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'mediaDevices' in navigator &&
    typeof MediaRecorder !== 'undefined'
  )
}

function pickMimeType(): string | undefined {
  return PREFERRED_TYPES.find((type) => MediaRecorder.isTypeSupported(type))
}

function toError(error: unknown): SttError {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return new SttError('permission-denied')
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return new SttError('no-microphone')
  return new SttError('failed')
}

/** Graba en memoria y entrega el audio para que lo transcriba el backend. Nada se guarda. */
export function createServerStt(): SpeechToText {
  let recorder: MediaRecorder | null = null
  let stream: MediaStream | null = null
  let chunks: Blob[] = []

  const release = () => {
    stream?.getTracks().forEach((track) => {
      track.stop()
    })
    stream = null
    recorder = null
  }

  return {
    mode: 'server',

    async start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      } catch (error) {
        throw toError(error)
      }
      const mimeType = pickMimeType()
      chunks = []
      recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data)
      }
      recorder.start()
    },

    stop() {
      return new Promise<Capture>((resolve) => {
        const r = recorder
        if (!r) {
          resolve({ kind: 'audio', audio: new Blob() })
          return
        }
        r.onstop = () => {
          const audio = new Blob(chunks, { type: r.mimeType || 'audio/webm' })
          chunks = []
          release()
          resolve({ kind: 'audio', audio })
        }
        r.stop()
      })
    },

    abort() {
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = null
        recorder.stop()
      }
      chunks = []
      release()
    },
  }
}
