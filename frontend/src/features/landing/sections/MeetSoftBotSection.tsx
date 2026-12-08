import { SoftBotStage } from '../../../components/softbot/SoftBotStage'

/** SoftBot en corto: quién es y cómo se comporta. */
export function MeetSoftBotSection() {
  return (
    <section
      id="softbot"
      aria-labelledby="softbot-titulo"
      className="grid scroll-mt-6 items-center gap-8 py-12 md:grid-cols-[auto_1fr] md:gap-12"
    >
      <div className="mx-auto w-48 sm:w-56">
        <SoftBotStage state="listening" theme="inicio" finish="kawaii" size={240} className="h-auto w-full" />
      </div>
      <div className="flex flex-col gap-4">
        <h2 id="softbot-titulo" className="game-title font-round text-4xl font-bold sm:text-5xl">
          Conoce a SoftBot
        </h2>
        <p className="max-w-[52ch] text-lg leading-relaxed text-pretty text-k-muted">
          Te pregunta, te escucha y te responde en voz alta, con subtítulos. Habla poco, solo de la actividad, y nunca
          te pide datos personales.
        </p>
      </div>
    </section>
  )
}
