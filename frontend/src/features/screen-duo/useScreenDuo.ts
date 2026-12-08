import { useCallback, useRef, useState } from 'react'

import { useVoice } from '../../context/voice'
import { ApiError } from '../../lib/api/client'
import {
  type DuoMode,
  type Player,
  type ScreenDuoAnswer,
  type ScreenDuoQuestion,
  screenDuoApi,
} from '../../lib/api/screenDuo'
import type { SpeechToText } from '../../services/voice/stt'
import {
  cleanName,
  lowerFirst,
  NOT_DETECTED,
  OFFER_WRITING,
  questionSpeech,
  resultSpeech,
  welcomeSpeech,
} from './duoText'
import { DUO_MODES } from './modes'
import type { Names, Phase, SpokenAnswers } from './types'
import { useDuoModes } from './useDuoModes'
import { type Miss, useTapToTalk } from './useTapToTalk'

const UNSUPPORTED = 'este navegador no puede escucharte. Escribe tu respuesta aquí abajo.'

/**
 * Partida del Dúo: SoftBot hace 5 preguntas abiertas, primero a A y luego a B, por voz.
 * Responden con libertad; si la voz no funciona, pueden escribir (respaldo obligatorio).
 */
export function useScreenDuo(eventCode: string, stt: SpeechToText | null) {
  const { say, stop: stopVoice, unlock } = useVoice()
  const [phase, setPhase] = useState<Phase>({ kind: 'setup' })
  const [names, setNames] = useState<Names>({ A: '', B: '' })
  const [question, setQuestion] = useState<ScreenDuoQuestion | null>(null)
  const [player, setPlayer] = useState<Player>('A')
  const [retry, setRetry] = useState(false)
  const [showText, setShowText] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [total, setTotal] = useState(5)
  const [spoken, setSpoken] = useState<SpokenAnswers>({})
  const [mode, setMode] = useState<DuoMode | null>(null)
  const session = useRef<string | null>(null)
  const lastText = useRef('')
  const misses = useRef(0)
  const showError = useCallback((message: string) => {
    setPhase({ kind: 'error', message })
  }, [])
  const modes = useDuoModes(eventCode, showError)

  const fail = useCallback((error: unknown) => {
    setPhase({
      kind: 'error',
      message: error instanceof ApiError ? error.message : 'Algo salió mal. Empiecen de nuevo.',
    })
  }, [])

  const ask = useCallback(
    (q: ScreenDuoQuestion, who: Player, currentNames: Names) => {
      setQuestion(q)
      setPlayer(who)
      misses.current = 0
      setRetry(false)
      setShowText(false)
      setNotice(null)
      setPhase({ kind: 'turn', listening: false, thinking: false })
      say(questionSpeech(q, currentNames[who], who === 'A'))
    },
    [say],
  )

  const loadQuestion = useCallback(
    async (index: number, currentNames: Names) => {
      if (!session.current) return
      setPhase({ kind: 'loading' })
      try {
        ask(await screenDuoApi.question(session.current, index), 'A', currentNames)
      } catch (e) {
        fail(e)
      }
    },
    [ask, fail],
  )

  const start = useCallback(
    async (rawNames: Names) => {
      const clean = { A: cleanName(rawNames.A), B: cleanName(rawNames.B) }
      if (!clean.A || !clean.B || !mode) return
      unlock()
      setNames(clean)
      setPhase({ kind: 'loading' })
      try {
        const started = await screenDuoApi.start(eventCode, mode)
        session.current = started.session_id
        setTotal(started.total_questions)
        say(welcomeSpeech(clean, started.total_questions, DUO_MODES[mode].measure))
        await loadQuestion(1, clean)
      } catch (e) {
        fail(e)
      }
    },
    [eventCode, mode, unlock, say, loadQuestion, fail],
  )

  const finish = useCallback(async () => {
    if (!session.current) return
    try {
      const result = await screenDuoApi.result(session.current)
      setPhase({ kind: 'result', result })
      say(resultSpeech(names, result))
    } catch (e) {
      fail(e)
    }
  }, [names, say, fail])

  const handleAnswer = useCallback(
    (answer: ScreenDuoAnswer) => {
      if (!question) return
      if (answer.action !== 'confirm') {
        say(answer.softbot_reply, { replacePending: true })
        setNotice(answer.softbot_reply)
        setPhase({ kind: 'turn', listening: false, thinking: false })
        if (answer.action === 'reprompt') setRetry(true)
        else setShowText(true)
        return
      }
      const said = lastText.current
      setSpoken((prev) => ({ ...prev, [question.index]: { ...prev[question.index], [player]: said } }))
      say(answer.softbot_reply)
      if (player === 'A') ask(question, 'B', names)
      else if (question.index >= total) void finish()
      else void loadQuestion(question.index + 1, names)
    },
    [question, player, names, total, ask, say, finish, loadQuestion],
  )

  const sendAnswer = useCallback(
    async (text: string) => {
      if (!session.current || !question) return
      lastText.current = text
      setPhase({ kind: 'turn', listening: false, thinking: true })
      try {
        handleAnswer(await screenDuoApi.answer(session.current, question.index, player, text, retry))
      } catch (e) {
        fail(e)
      }
    },
    [question, player, retry, handleAnswer, fail],
  )

  /** SoftBot avisa hablando que no escuchó nada; a la segunda vez ofrece escribir. */
  const notDetected = useCallback(
    (miss: Miss) => {
      misses.current += 1
      const name = names[player]
      const reason = miss.kind === 'unsupported' ? UNSUPPORTED : miss.kind === 'error' ? lowerFirst(miss.message) : null
      const message = misses.current >= 2 ? OFFER_WRITING(name) : reason ? `${name}, ${reason}` : NOT_DETECTED(name)
      say(message, { replacePending: true })
      setNotice(message)
      if (misses.current >= 2 || reason) setShowText(true)
      setPhase({ kind: 'turn', listening: false, thinking: false })
    },
    [names, player, say],
  )

  const { startListening, stopListening } = useTapToTalk(stt, {
    onListening: () => {
      setPhase({ kind: 'turn', listening: true, thinking: false })
    },
    onThinking: () => {
      setPhase({ kind: 'turn', listening: false, thinking: true })
    },
    onHeard: (text) => {
      misses.current = 0
      return sendAnswer(text)
    },
    onMiss: notDetected,
    onFail: fail,
  })

  const submitText = useCallback(
    async (text: string) => {
      if (text.trim()) await sendAnswer(text.trim())
    },
    [sendAnswer],
  )

  /** Nueva partida: se olvidan los nombres y todo lo respondido. */
  const reset = useCallback(() => {
    stopVoice()
    session.current = null
    lastText.current = ''
    setSpoken({})
    setNames({ A: '', B: '' })
    setQuestion(null)
    setMode(null)
    setPhase({ kind: 'setup' })
  }, [stopVoice])

  const chooseMode = useCallback(
    (next: DuoMode | null) => {
      unlock()
      setMode(next)
      if (next) say(`¡Modo ${DUO_MODES[next].label}! Acepten jugar juntos y luego díganme sus nombres.`)
    },
    [unlock, say],
  )

  return {
    phase,
    mode,
    modes,
    chooseMode,
    names,
    question,
    player,
    total,
    showText,
    notice,
    spoken,
    start,
    startListening,
    stopListening,
    submitText,
    reset,
    showTextInput: () => {
      setShowText(true)
    },
  }
}
