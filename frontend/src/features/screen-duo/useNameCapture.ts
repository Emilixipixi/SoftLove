import { useCallback, useState } from 'react'

import { useVoice } from '../../context/voice'
import type { Player } from '../../lib/api/screenDuo'
import { type SpeechToText, STT_ERROR_MESSAGE } from '../../services/voice/stt'
import { cleanName } from './duoText'
import type { Names } from './types'
import { type Miss, useTapToTalk } from './useTapToTalk'

const LEAD_IN =
  /^(?:hola|buenas|bueno|eh+|mmm+)?[\s,.!]*(?:me llamo|mi nombre es|yo me llamo|yo soy|soy|me dicen|dime|llámame|llamame|puedes decirme)\s+/iu

/** Nombre a partir de lo que dijo la persona ("me llamo Ana"): sin la frase de entrada, hasta 2 palabras. */
export function nameFromSpeech(text: string): string {
  const withoutLeadIn = text.trim().replace(LEAD_IN, '')
  const words = cleanName(withoutLeadIn).split(' ').filter(Boolean).slice(0, 2)
  return words.map((w) => w.charAt(0).toLocaleUpperCase('es') + w.slice(1)).join(' ')
}

export const ASK_NAME: Record<Player, string> = {
  A: 'Jugador 1, ¿cómo te llamas? Toca el micrófono y dímelo.',
  B: 'Ahora tú, jugador 2: ¿cómo te llamas?',
}

export type NameStep = Player | 'done'

function missMessage(miss: Miss, misses: number): string {
  if (misses >= 2) return 'No te entendí bien. Si prefieres, escribe tu nombre aquí abajo.'
  if (miss.kind === 'unsupported') return 'Este navegador no puede escucharte. Escribe tu nombre aquí abajo.'
  if (miss.kind === 'error') return miss.message
  return 'No te escuché. Toca el micrófono y di tu nombre.'
}

/**
 * SoftBot pregunta el nombre de cada jugador en voz alta y lo escucha, primero al 1 y luego al 2.
 * Los nombres solo viven en este navegador: nunca se envían al servidor del juego.
 */
export function useNameCapture(stt: SpeechToText | null, onDone?: (names: Names) => void) {
  const { say, unlock } = useVoice()
  const [step, setStep] = useState<NameStep>('A')
  const [names, setNames] = useState<Names>({ A: '', B: '' })
  const [listening, setListening] = useState(false)
  const [thinking, setThinking] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [offerWriting, setOfferWriting] = useState(false)
  const [misses, setMisses] = useState(0)

  const begin = useCallback(() => {
    unlock()
    setMisses(0)
    setStep('A')
    setNames({ A: '', B: '' })
    setNotice(null)
    setOfferWriting(false)
    say(ASK_NAME.A)
  }, [say, unlock])

  const missed = useCallback(
    (miss: Miss) => {
      const count = misses + 1
      const message = missMessage(miss, count)
      setMisses(count)
      setThinking(false)
      setNotice(message)
      say(message, { replacePending: true })
      if (count >= 2 || miss.kind !== 'silence') setOfferWriting(true)
    },
    [misses, say],
  )

  /** Guarda el nombre (dicho o escrito) del jugador actual y pasa al siguiente. */
  const accept = useCallback(
    (raw: string) => {
      if (step === 'done') return
      const name = nameFromSpeech(raw)
      if (!name) {
        missed({ kind: 'silence' })
        return
      }
      setMisses(0)
      setThinking(false)
      setNotice(null)
      setOfferWriting(false)
      setNames((prev) => ({ ...prev, [step]: name }))
      if (step === 'A') {
        setStep('B')
        say(`¡Hola, ${name}! ${ASK_NAME.B}`)
        return
      }
      setStep('done')
      say(`¡Hola, ${name}! Revisen que sus nombres estén bien y toquen Empezar.`)
      onDone?.({ A: names.A, B: name })
    },
    [step, names, missed, say, onDone],
  )

  const { startListening, stopListening } = useTapToTalk(stt, {
    onListening: () => {
      setListening(true)
    },
    onThinking: () => {
      setListening(false)
      setThinking(true)
    },
    onHeard: accept,
    onMiss: missed,
    onFail: () => {
      missed({ kind: 'error', message: STT_ERROR_MESSAGE.failed })
    },
  })

  return { step, names, listening, thinking, notice, offerWriting, begin, accept, startListening, stopListening }
}
