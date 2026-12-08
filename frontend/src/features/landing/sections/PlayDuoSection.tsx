import { Gamepad2 } from 'lucide-react'
import { type SyntheticEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { SoftBotStage } from '../../../components/softbot/SoftBotStage'

const EVENT_CODE = (import.meta.env.VITE_EVENT_CODE ?? '').trim().toUpperCase()

/** Solo letras y números, como los códigos que genera el backend. */
export function cleanEventCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 20)
}

/** Invitación a jugar: lleva directo al Dúo del evento (el mismo juego del QR). */
export function PlayDuoSection() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)

  const play = (e: SyntheticEvent) => {
    e.preventDefault()
    const target = EVENT_CODE || cleanEventCode(code)
    if (target.length < 4) {
      setError('Escribe el código del evento. Está junto al QR.')
      return
    }
    void navigate(`/e/${target}`)
  }

  return (
    <section id="jugar" aria-labelledby="jugar-titulo" className="scroll-mt-6 py-8">
      <div className="landing-oscuro relative grid items-center gap-8 rounded-[3rem] bg-k-ink px-7 py-10 shadow-[0_8px_0_#e11d2e] sm:px-12 sm:py-12 md:grid-cols-[auto_1fr]">
        <div className="mx-auto w-36 sm:w-44">
          <SoftBotStage state="excited" theme="inicio" finish="kawaii" size={220} className="h-auto w-full" />
        </div>
        <form onSubmit={play} className="flex flex-col items-start gap-5">
          <h2 id="jugar-titulo" className="game-title font-round text-4xl font-bold text-balance sm:text-5xl">
            ¿Listos para jugar en dúo?
          </h2>
          <p className="max-w-[48ch] text-lg leading-relaxed text-pretty text-k-muted">
            Tú y un amigo, un solo celular y cinco preguntas. SoftBot les dice cuánta afinidad tienen.
          </p>
          <div className="flex w-full flex-wrap items-center gap-3">
            {EVENT_CODE ? null : (
              <>
                <label htmlFor="codigo-evento" className="sr-only">
                  Código del evento
                </label>
                <input
                  id="codigo-evento"
                  value={code}
                  maxLength={20}
                  autoComplete="off"
                  autoCapitalize="characters"
                  placeholder="Código del evento"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'codigo-evento-error' : undefined}
                  onChange={(e) => {
                    setCode(cleanEventCode(e.target.value))
                    setError(null)
                  }}
                  className="min-h-14 w-full max-w-60 rounded-full bg-paper px-6 font-round text-xl font-semibold tracking-[0.08em] text-[#141414] placeholder:tracking-normal placeholder:text-[#6b6b6b] focus:outline-3 focus:outline-offset-2 focus:outline-k-berry"
                />
              </>
            )}
            <button
              type="submit"
              className="inline-flex min-h-14 items-center gap-2 rounded-full bg-k-berry px-8 font-round text-xl font-semibold text-paper shadow-[0_6px_0_#7a0f18] transition-[translate,box-shadow] duration-150 active:translate-y-1 active:shadow-[0_2px_0_#7a0f18]"
            >
              <Gamepad2 aria-hidden="true" className="size-6" />
              Jugar ahora
            </button>
          </div>
          {error ? (
            <p id="codigo-evento-error" role="alert" className="font-semibold text-[#ff8a95]">
              {error}
            </p>
          ) : null}
        </form>
      </div>
    </section>
  )
}
