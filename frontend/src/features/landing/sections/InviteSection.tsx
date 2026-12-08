import { QrCode } from 'lucide-react'

import { KawaiiFace } from '../../../components/kawaii/Deco'

export function InviteSection() {
  return (
    <section aria-labelledby="invitacion-titulo" className="landing-oscuro bg-k-ink">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-14 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="max-w-xl">
          <h2 id="invitacion-titulo" className="game-title mb-4 font-round text-4xl font-bold text-balance sm:text-5xl">
            ¿Tu colegio tiene un evento SoftLove?
          </h2>
          <p className="text-lg text-k-muted">
            Busca el código QR en la pantalla gigante y escanéalo con la cámara de tu teléfono. No hay nada que
            descargar.
          </p>
        </div>
        <div
          aria-hidden="true"
          className="flex size-36 shrink-0 flex-col items-center justify-center gap-1 rounded-[2.5rem] bg-paper text-[#141414] shadow-[0_7px_0_#e11d2e]"
        >
          <QrCode className="size-16" />
          <KawaiiFace className="h-4 w-10" />
        </div>
      </div>
    </section>
  )
}
