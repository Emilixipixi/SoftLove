import { Logo } from '../../../components/ui/Logo'

export function LandingFooter() {
  return (
    <footer className="landing-oscuro border-t border-paper/10 bg-k-ink">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-5 py-8 text-sm text-k-muted sm:flex-row sm:items-center sm:px-8">
        <Logo size="sm" boxClassName="bg-k-berry text-paper" />
        <p>Prototipo de demostración para eventos de colegios</p>
      </div>
    </footer>
  )
}
