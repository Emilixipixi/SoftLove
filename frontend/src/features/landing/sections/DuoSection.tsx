import { KawaiiFace, Sparkle } from '../../../components/kawaii/Deco'

/** Modo Dúo: franja roja con un resultado de ejemplo. */
export function DuoSection() {
  return (
    <section id="modo-duo" aria-labelledby="modo-duo-titulo" className="scroll-mt-6 py-8">
      <div className="relative grid items-center gap-10 rounded-[3rem] bg-k-berry px-7 py-10 text-paper shadow-[0_8px_0_#7a0f18] sm:px-12 sm:py-14 lg:grid-cols-[1.3fr_1fr]">
        <Sparkle className="absolute top-8 right-10 size-6 text-paper" />
        <div className="flex flex-col gap-4">
          <h2
            id="modo-duo-titulo"
            className="font-round text-4xl font-bold text-balance [text-shadow:0_0.09em_0_#7a0f18] sm:text-5xl"
          >
            Compárate con un amigo, solo si los dos quieren
          </h2>
          <p className="max-w-[52ch] text-lg leading-relaxed text-pretty">
            Uno muestra un código, el otro lo escribe y ambos confirman. SoftBot les cuenta su afinidad de amistad y una
            idea para hacer juntos. El resultado solo aparece en sus dos teléfonos.
          </p>
        </div>
        <figure className="mx-auto flex w-full max-w-xs -rotate-3 flex-col items-center gap-2 rounded-[2.5rem] bg-paper p-7 text-center text-k-ink shadow-[0_7px_0_#141414]">
          <KawaiiFace className="h-8 w-20" />
          <span className="font-round text-7xl leading-none font-bold text-k-berry tabular-nums">82 %</span>
          <span className="font-round text-lg font-semibold">de afinidad de amistad</span>
          <figcaption className="text-sm font-semibold text-k-muted">Ejemplo de resultado</figcaption>
        </figure>
      </div>
    </section>
  )
}
