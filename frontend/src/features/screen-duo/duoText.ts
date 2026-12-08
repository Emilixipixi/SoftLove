import type { ScreenDuoQuestion, ScreenDuoResult } from '../../lib/api/screenDuo'
import { DUO_MODES } from './modes'
import type { Names } from './types'

/** Solo letras, espacios y guiones; máximo 20. El nombre nunca sale de este navegador. */
export function cleanName(raw: string): string {
  return raw
    .replace(/[^\p{L}\s'-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20)
}

export function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1)
}

/** Después de "Ana, " la pregunta sigue en minúscula: "Ana, ¿qué prefieres...?" */
function afterName(prompt: string): string {
  const i = prompt.startsWith('¿') || prompt.startsWith('¡') ? 1 : 0
  return prompt.slice(0, i) + lowerFirst(prompt.slice(i))
}

export function questionSpeech(question: ScreenDuoQuestion, name: string, first: boolean): string {
  return first ? `${name}, ${afterName(question.prompt)}` : `Y tú, ${name}, ¿qué dices? ${question.prompt}`
}

export const NOT_DETECTED = (name: string) =>
  `${name}, no detecté ninguna respuesta. Toca el micrófono y vuelve a intentarlo.`
export const OFFER_WRITING = (name: string) =>
  `${name}, sigo sin escucharte. Si prefieres, puedes escribir tu respuesta aquí abajo.`

export function welcomeSpeech(names: Names, total: number, measure: string): string {
  return `¡Holaaa, ${names.A} y ${names.B}! Soy SoftBot. Les voy a hacer ${String(total)} preguntas a los dos. Respondan lo que quieran, con sus palabras. Al final les digo cuánta ${measure} tienen. ¡Empecemos!`
}

export function resultSpeech(names: Names, result: ScreenDuoResult): string {
  const measure = DUO_MODES[result.mode].measure
  return `${names.A} y ${names.B}, ¡tienen ${String(result.affinity)} por ciento de ${measure}! ${result.softbot_message} Una idea para hacer juntos: ${result.suggestion}`
}
