import { WorldBackdrop } from '../../components/kawaii/WorldBackdrop'
import { NIGHT_WORLD } from '../../components/kawaii/worldLooks'
import { DuoSection } from './sections/DuoSection'
import { HeroSection } from './sections/HeroSection'
import { HowItWorksSection } from './sections/HowItWorksSection'
import { InviteSection } from './sections/InviteSection'
import { LandingFooter } from './sections/LandingFooter'
import { LandingNav } from './sections/LandingNav'
import { MeetSoftBotSection } from './sections/MeetSoftBotSection'
import { PlayDuoSection } from './sections/PlayDuoSection'
import { PrivacySection } from './sections/PrivacySection'

/**
 * Landing de SoftLove. Versión del 4 de diciembre de 2026: rojo, negro y blanco y menos carga.
 * Portada negra con el mundo 3D; de ahí para abajo, fondo blanco liso y secciones cortas.
 */
export function LandingPage() {
  return (
    <div className="scene-light landing-rojo relative isolate min-h-dvh overflow-x-hidden text-k-ink">
      <WorldBackdrop look={NIGHT_WORLD} night />
      <div className="landing-oscuro mx-auto max-w-6xl px-5 sm:px-8">
        <LandingNav />
      </div>
      <main>
        <div className="landing-oscuro mx-auto max-w-6xl px-5 sm:px-8">
          <HeroSection />
        </div>
        <div className="bg-paper">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <HowItWorksSection />
            <PlayDuoSection />
            <MeetSoftBotSection />
            <DuoSection />
            <PrivacySection />
          </div>
        </div>
        <InviteSection />
      </main>
      <LandingFooter />
    </div>
  )
}
