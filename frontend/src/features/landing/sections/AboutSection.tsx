import { Clock, EyeOff, Mic } from 'lucide-react'

const FACTS = [
  { icon: Clock, value: '2 minutos', label: 'dura cada conversación', bg: 'bg-k-mint' },
  { icon: EyeOff, value: 'Ningún dato personal', label: 'ni nombre, ni correo, ni teléfono', bg: 'bg-k-peach' },
  { icon: Mic, value: 'Voz o toque', label: 'tú eliges cómo responder', bg: 'bg-k-sky' },
]

export function AboutSection() {
  return (
    <section aria-labelledby="que-es" className="grid gap-8 py-16 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
      <div>
        <h2 id="que-es" className="game-title mb-5 font-round text-4xl font-bold sm:text-5xl">
          ¿Qué es SoftLove?
        </h2>
        <p className="clay max-w-[48ch] rounded-[2rem] bg-paper p-6 text-lg leading-relaxed text-k-muted">
          Una actividad para eventos universitarios. Cada estudiante conversa desde su teléfono con SoftBot y la
          pantalla gigante va mostrando lo que el grupo tiene en común. Nadie se registra y nadie aparece con su nombre.
        </p>
      </div>
      <ul className="flex flex-col gap-3 self-center">
        {FACTS.map((fact) => (
          <li key={fact.value} className="clay flex items-center gap-4 rounded-full bg-paper py-2 pr-6 pl-2">
            <span className={`flex size-12 shrink-0 items-center justify-center rounded-full ${fact.bg}`}>
              <fact.icon aria-hidden="true" className="size-5 text-k-ink" />
            </span>
            <span>
              <span className="block font-round text-lg font-semibold">{fact.value}</span>
              <span className="block text-sm text-k-muted">{fact.label}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
