import { ArrowDown } from 'lucide-react'

import { SoftBotStage } from '../../../components/softbot/SoftBotStage'
import { LiveScreenMock } from './LiveScreenMock'

/** Portada negra: la tele muestra al grupo y SoftBot (rojo, negro y blanco) la saluda desde un lado. */
export function HeroSection() {
  return (
    <section
      id="inicio"
      className="relative grid items-center gap-12 pt-8 pb-16 md:pt-14 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:pb-24"
    >
      <div className="flex flex-col items-start gap-6">
        <h1 className="game-title font-round text-[2.6rem] leading-[1.08] font-bold text-balance sm:text-6xl lg:text-[4.3rem]">
          Lo que tu grupo tiene en común, en la pantalla gigante
        </h1>
        <p className="max-w-[42ch] text-lg leading-relaxed text-pretty text-k-muted sm:text-xl">
          Escanea el QR, responde unas preguntas con SoftBot por voz o tocando y mira cómo aparecen las afinidades de
          todos. Sin cuenta y sin nombres.
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <a
            href="#como-funciona"
            className="inline-flex min-h-14 items-center gap-2 rounded-full bg-k-berry px-8 font-round text-xl font-semibold text-paper no-underline shadow-[0_6px_0_#7a0f18] transition-[translate,box-shadow] duration-150 active:translate-y-1 active:shadow-[0_2px_0_#7a0f18]"
          >
            Ver cómo funciona
            <ArrowDown aria-hidden="true" className="size-5" />
          </a>
          <a
            href="#colegios"
            className="inline-flex min-h-11 items-center font-semibold text-white underline decoration-k-berry decoration-[3px] underline-offset-4"
          >
            Información para colegios
          </a>
        </div>
      </div>

      <div className="relative pt-24 sm:pt-0 sm:pl-32 lg:pl-28">
        <LiveScreenMock />
        <div className="absolute top-0 right-3 w-24 sm:top-auto sm:right-auto sm:bottom-10 sm:-left-2 sm:w-40 lg:-left-16 lg:w-56">
          <SoftBotStage state="waving" theme="inicio" finish="kawaii" size={260} className="h-auto w-full" />
        </div>
      </div>
    </section>
  )
}
