import type { DuoMode } from '../../lib/api/screenDuo'
import { DUO_MODES, MODE_ORDER } from './modes'

// "paper" es blanco puro: en la escena clara, "white" es la tinta.
const STANDBY_BUTTONS: Record<DuoMode, string> = {
  amistad: 'bg-paper text-[#0B0B0B] shadow-[0_7px_0_#E11D2E]',
  crush: 'bg-[#0B0B0B] text-paper ring-2 ring-paper ring-inset shadow-[0_7px_0_#FFFFFF]',
  pareja: 'bg-[#E11D2E] text-paper shadow-[0_7px_0_#7A0F18]',
}

/** Inicio: AMISTAD, CRUSH y PAREJA (Crush y Pareja solo si el evento los activa). */
export function ModeChooser({ modes, onChoose }: { modes: DuoMode[]; onChoose: (mode: DuoMode) => void }) {
  return (
    <div className="flex w-full flex-col gap-5">
      <h1 className="font-round text-4xl leading-[1.1] font-bold text-paper [text-shadow:0_4px_0_#E11D2E] sm:text-5xl">
        Hola, soy SoftBot. ¿Qué quieren descubrir hoy?
      </h1>
      <div className="flex flex-col gap-3">
        {MODE_ORDER.filter((m) => modes.includes(m)).map((m) => {
          const info = DUO_MODES[m]
          const Icon = info.icon
          return (
            <button
              key={m}
              type="button"
              onClick={() => {
                onChoose(m)
              }}
              className={`flex min-h-18 items-center justify-center gap-3 rounded-[1.75rem] font-round text-2xl font-bold tracking-[0.04em] transition-[translate,box-shadow] duration-150 active:translate-y-1 ${STANDBY_BUTTONS[m]}`}
            >
              <Icon aria-hidden="true" className="size-6" />
              {info.label.toUpperCase()}
            </button>
          )
        })}
      </div>
    </div>
  )
}
