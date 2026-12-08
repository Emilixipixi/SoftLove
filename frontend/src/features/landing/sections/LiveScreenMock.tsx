import { motion } from 'framer-motion'
import { QrCode, Users } from 'lucide-react'

import { KawaiiFace } from '../../../components/kawaii/Deco'

// Datos de ejemplo de la pantalla gigante (marcados como ejemplo en la interfaz).
const DEMO_BARS = [
  { label: 'Salir con amigos', value: 46, color: 'bg-k-pink' },
  { label: 'Maratón de series', value: 31, color: 'bg-k-mint' },
  { label: 'Hacer deporte', value: 23, color: 'bg-k-butter' },
]

/** Maqueta kawaii de la pantalla Live: una tele con carita que muestra los resultados del grupo. */
export function LiveScreenMock() {
  return (
    // Tonos fijos: la tele va sobre la portada negra, pero su pantalla es blanca.
    <figure className="relative w-full [--color-k-muted:#4f4f4f] [--color-k-ink:#141414]">
      {/* Orejitas */}
      <div aria-hidden="true" className="absolute -top-4 left-10 size-12 rotate-[-20deg] rounded-[45%] bg-k-lav" />
      <div aria-hidden="true" className="absolute -top-4 right-10 size-12 rotate-[20deg] rounded-[45%] bg-k-lav" />
      <div className="clay relative rounded-[2.5rem] bg-k-lav p-3.5 [--clay-edge:#b7a2f0]">
        <div className="rounded-[1.625rem] bg-paper px-5 pt-4 pb-5 text-k-ink sm:px-7 sm:pt-5 sm:pb-6">
          <div className="flex items-center justify-between gap-3 text-sm font-semibold text-k-muted">
            <span className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-k-berry" aria-hidden="true" />
              En vivo
            </span>
            <span className="flex items-center gap-1.5 tabular-nums">
              <Users aria-hidden="true" className="size-4" />
              128 conectados
            </span>
          </div>
          <p className="mt-4 font-round text-2xl leading-tight font-semibold sm:text-[1.7rem]">
            ¿Plan ideal para un viernes?
          </p>
          <ul className="mt-4 flex flex-col gap-3">
            {DEMO_BARS.map((bar, i) => (
              <li key={bar.label}>
                <div className="mb-1 flex justify-between font-semibold">
                  <span>{bar.label}</span>
                  <span className="tabular-nums">{bar.value} %</span>
                </div>
                <div className="h-4 overflow-hidden rounded-full bg-k-bg">
                  <motion.div
                    className={`h-full origin-left rounded-full ${bar.color}`}
                    style={{ width: `${bar.value * 2}%` }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ type: 'spring', stiffness: 120, damping: 16, delay: 0.3 + i * 0.12 }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex items-center gap-3 text-sm font-semibold text-k-muted">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-k-pink text-k-ink">
              <QrCode aria-hidden="true" className="size-6" />
            </span>
            Escanea para sumarte
          </div>
        </div>
        <KawaiiFace className="mx-auto mt-2 h-6 w-14 text-paper" />
      </div>
      {/* Patitas */}
      <div aria-hidden="true" className="mx-auto flex w-40 justify-between">
        <span className="h-4 w-8 rounded-b-full bg-k-lav" />
        <span className="h-4 w-8 rounded-b-full bg-k-lav" />
      </div>
      <figcaption className="mx-auto mt-2 w-fit rounded-full bg-paper/90 px-3 py-1 text-center text-sm font-semibold text-k-muted">
        Ejemplo de la pantalla gigante
      </figcaption>
    </figure>
  )
}
