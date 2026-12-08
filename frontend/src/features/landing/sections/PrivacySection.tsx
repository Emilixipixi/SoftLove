import { Clock, EyeOff, MicOff, UserCheck, Users } from 'lucide-react'

const PROMISES = [
  { icon: UserCheck, text: 'Sin nombre, correo ni teléfono' },
  { icon: MicOff, text: 'El audio no se guarda' },
  { icon: Users, text: 'Solo resultados de grupo, con un mínimo de participantes' },
  { icon: EyeOff, text: 'Nunca sugiere personas' },
  { icon: Clock, text: 'Los datos del evento se borran a los 30 días' },
]

/** Privacidad en etiquetas cortas: se lee de un vistazo. */
export function PrivacySection() {
  return (
    <section id="colegios" aria-labelledby="colegios-titulo" className="scroll-mt-6 py-14">
      <h2 id="colegios-titulo" className="game-title mb-6 font-round text-3xl font-bold text-balance sm:text-4xl">
        Privacidad y seguridad para colegios
      </h2>
      <ul className="flex flex-wrap gap-3">
        {PROMISES.map(({ icon: Icon, text }) => (
          <li
            key={text}
            className="flex min-h-11 items-center gap-2 rounded-full bg-paper px-5 font-semibold ring-2 ring-k-ink ring-inset shadow-[0_4px_0_#141414]"
          >
            <Icon aria-hidden="true" className="size-5 shrink-0 text-k-berry" />
            {text}
          </li>
        ))}
      </ul>
    </section>
  )
}
