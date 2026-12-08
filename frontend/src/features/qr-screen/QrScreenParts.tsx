import { Maximize, Minimize, QrCode, ScanLine, Sparkles, Users } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'

interface QrCardProps {
  src: string | null
  failed: boolean
  code: string
}

/** QR gigante en tarjeta blanca: se lee de lejos y desde cualquier ángulo de la sala. */
export function QrCard({ src, failed, code }: QrCardProps) {
  return (
    <div className="clay flex flex-col items-center gap-[2vh] rounded-[2.4vw] bg-paper p-[1.6vw] text-[#0B0B0B] [--clay-edge:#E11D2E]">
      <div className="flex aspect-square w-[min(30vw,56vh)] items-center justify-center">
        {src ? (
          <img src={src} alt={`Código QR para jugar en dúo, evento ${code}`} className="size-full" />
        ) : (
          <span className="flex flex-col items-center gap-[1vh] text-center text-[1.4vw] font-bold text-[#5B5B5B]">
            <QrCode aria-hidden="true" className="size-[5vw]" />
            {failed ? 'No pudimos cargar el QR. Reintentando…' : 'Generando QR…'}
          </span>
        )}
      </div>
      <p className="font-display text-[2.4vw] leading-none font-extrabold tracking-[0.18em]">{code}</p>
    </div>
  )
}

const STEPS: { icon: ReactNode; text: string }[] = [
  { icon: <ScanLine aria-hidden="true" className="size-[1.8vw]" />, text: 'Escanea el código con un celular' },
  { icon: <Users aria-hidden="true" className="size-[1.8vw]" />, text: 'Júntate con alguien: un celular para los dos' },
  { icon: <Sparkles aria-hidden="true" className="size-[1.8vw]" />, text: 'Respondan y descubran su afinidad' },
]

/** Los tres pasos son una secuencia real, por eso van numerados. */
export function DuoSteps() {
  return (
    <ol className="flex flex-col gap-[1.8vh]">
      {STEPS.map((step, i) => (
        <li key={step.text} className="flex items-center gap-[1vw] text-[1.7vw] font-bold">
          <span className="flex size-[3.2vw] shrink-0 items-center justify-center rounded-full bg-[#E11D2E] font-display font-extrabold text-paper">
            {i + 1}
          </span>
          <span className="flex items-center gap-[0.6vw]">
            <span className="text-[#FF6B78]">{step.icon}</span>
            {step.text}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** Burbuja de SoftBot, la misma del ingreso al panel. */
export function SpeechBubble({ text }: { text: string }) {
  return (
    <p
      aria-live="polite"
      className="max-w-[26vw] rounded-[1.6vw] bg-paper px-[1.4vw] py-[1.2vh] text-center font-round text-[1.5vw] font-semibold text-[#141414] shadow-[0_0.4vw_0_#E11D2E]"
    >
      {text}
    </p>
  )
}

/** Botón discreto para pasar a pantalla completa en el proyector. */
export function FullscreenButton() {
  const [full, setFull] = useState(() => document.fullscreenElement !== null)

  useEffect(() => {
    const onChange = () => {
      setFull(document.fullscreenElement !== null)
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => {
      document.removeEventListener('fullscreenchange', onChange)
    }
  }, [])

  if (!document.fullscreenEnabled) return null
  return (
    <button
      type="button"
      onClick={() => {
        void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined)
      }}
      className="clay inline-flex min-h-11 items-center gap-2 rounded-full bg-paper px-4 font-semibold text-[#0B0B0B] [--clay-edge:#E11D2E]"
    >
      {full ? <Minimize aria-hidden="true" className="size-4" /> : <Maximize aria-hidden="true" className="size-4" />}
      {full ? 'Salir de pantalla completa' : 'Pantalla completa'}
    </button>
  )
}
