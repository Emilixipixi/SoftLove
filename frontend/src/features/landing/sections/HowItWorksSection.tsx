import { KawaiiFace } from '../../../components/kawaii/Deco'

const STEPS = [
  {
    title: 'Escanea el QR',
    text: 'Está en la pantalla gigante. Sin cuenta ni descargas.',
    chip: 'bg-k-berry text-paper',
  },
  {
    title: 'Habla con SoftBot',
    text: 'Te pregunta por tus gustos. Respondes con tu voz o tocando.',
    chip: 'bg-k-ink text-paper',
  },
  {
    title: 'Mira al grupo',
    text: 'Los resultados salen en vivo y siempre en conjunto.',
    chip: 'bg-paper text-k-ink ring-[3px] ring-k-ink ring-inset',
  },
]

/** Tres pasos en una sola fila, sin tarjetas. */
export function HowItWorksSection() {
  return (
    <section id="como-funciona" aria-labelledby="como-funciona-titulo" className="scroll-mt-6 py-14">
      <h2 id="como-funciona-titulo" className="game-title mb-8 font-round text-4xl font-bold sm:text-5xl">
        ¿Cómo funciona?
      </h2>
      <ol className="grid gap-6 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className="flex items-center gap-4">
            {/* Gomita con carita: el número del paso */}
            <span
              className={`flex h-16 w-20 shrink-0 flex-col items-center justify-center rounded-[50%_50%_45%_45%] ${step.chip}`}
            >
              <span className="font-round text-xl leading-none font-bold">{i + 1}</span>
              <KawaiiFace className="h-3 w-8" />
            </span>
            <span>
              <h3 className="font-round text-xl font-bold">{step.title}</h3>
              <p className="text-k-muted">{step.text}</p>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
