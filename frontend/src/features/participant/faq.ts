/**
 * Preguntas frecuentes que SoftBot responde en la bienvenida.
 * Respuestas fijas (sin IA), breves y coherentes con las reglas de privacidad del proyecto.
 * Los números salen de la configuración real del evento.
 */
export interface FaqItem {
  id: string
  question: string
  answer: string
}

export interface FaqConfig {
  maxAttempts: number
  cooldownMinutes: number
  retentionDays: number
  duoEnabled: boolean
}

export function buildFaq(config: FaqConfig): FaqItem[] {
  const items: FaqItem[] = [
    {
      id: 'voz',
      question: '¿Se graba mi voz?',
      answer:
        'No. Solo te escucho mientras mantienes presionado el botón, y tu audio no se guarda. Si prefieres, puedes tocar las opciones.',
    },
    {
      id: 'datos',
      question: '¿Qué datos guardan?',
      answer: `Solo tus elecciones, sin tu nombre ni tu número. Nadie sabe quién respondió qué, y todo se borra en ${config.retentionDays} días como máximo.`,
    },
    {
      id: 'quien',
      question: '¿Quién ve mis respuestas?',
      answer:
        'Nadie. En la pantalla gigante solo salen resultados de todo el grupo, y solo cuando ya respondió bastante gente.',
    },
    {
      id: 'veces',
      question: '¿Cuántas veces puedo jugar?',
      answer: `Hasta ${config.maxAttempts} conversaciones. Después te pido un respiro de ${config.cooldownMinutes} minutos y puedes volver.`,
    },
  ]
  if (config.duoEnabled) {
    items.push({
      id: 'duo',
      question: '¿Qué es el Modo Dúo?',
      answer:
        'Es para compararte con un amigo, solo si los dos quieren. Uno muestra un código, el otro lo escribe y ven lo que tienen en común.',
    })
  }
  return items
}
