import { LogIn } from 'lucide-react'

import { Logo } from '../../../components/ui/Logo'

const LINKS = [
  { href: '#como-funciona', label: 'Cómo funciona' },
  { href: '#softbot', label: 'SoftBot' },
  { href: '#modo-duo', label: 'Modo Dúo' },
]

export function LandingNav() {
  return (
    <nav aria-label="Principal" className="relative z-10 flex items-center justify-between gap-4 py-5">
      <a href="#inicio" aria-label="SoftLove, ir al inicio" className="text-white no-underline">
        <span className="sm:hidden">
          <Logo size="sm" boxClassName="bg-k-berry text-paper" />
        </span>
        <span className="hidden sm:inline">
          <Logo boxClassName="bg-k-berry text-paper" />
        </span>
      </a>
      <ul className="flex items-center gap-2 text-[15px] font-bold sm:gap-7">
        {LINKS.map((link) => (
          <li key={link.href} className="hidden md:block">
            <a href={link.href} className="inline-flex min-h-11 items-center text-k-muted no-underline transition-colors hover:text-k-ink">
              {link.label}
            </a>
          </li>
        ))}
        <li className="hidden sm:block">
          <a
            href="#colegios"
            className="inline-flex min-h-11 items-center rounded-full bg-paper px-4 text-sm whitespace-nowrap text-k-ink no-underline transition-colors hover:bg-k-pink sm:text-[15px]"
          >
            Para colegios
          </a>
        </li>
        <li>
          <a
            href="/admin/login"
            aria-label="Login de administrador"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-k-berry px-4 text-sm whitespace-nowrap text-paper no-underline shadow-[0_4px_0_#7a0f18] transition-[translate,box-shadow] active:translate-y-0.5 active:shadow-[0_2px_0_#7a0f18] sm:text-[15px]"
          >
            <LogIn aria-hidden="true" className="size-4" />
            Login
          </a>
        </li>
      </ul>
    </nav>
  )
}
