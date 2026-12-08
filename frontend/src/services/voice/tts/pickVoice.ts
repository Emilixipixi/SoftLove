/** Orden de preferencia de voces en español (arquitectura, sección 7.3). */
const PREFERRED = ['es-EC', 'es-MX', 'es-US', 'es-419', 'es-ES']

function normalize(lang: string): string {
  return lang.replace('_', '-').toLowerCase()
}

/** Elige la mejor voz en español disponible, o null si no hay ninguna. */
export function pickSpanishVoice(voices: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  for (const wanted of PREFERRED) {
    const match = voices.find((v) => normalize(v.lang) === wanted.toLowerCase())
    if (match) return match
  }
  return voices.find((v) => normalize(v.lang).startsWith('es')) ?? null
}
