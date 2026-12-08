import { LogOut } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { Logo } from '../../components/ui/Logo'
import { KawaiiSky } from '../../components/kawaii/KawaiiSky'
import { ADMIN_LOGOUT_EVENT, clearAdminSession, readAdminSession } from '../../lib/adminSession'

/** Marco del panel admin. Sin sesión válida, vuelve al login. */
export function AdminLayout({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [session, setSession] = useState(() => readAdminSession())

  useEffect(() => {
    const onLogout = () => {
      setSession(null)
    }
    window.addEventListener(ADMIN_LOGOUT_EVENT, onLogout)
    return () => {
      window.removeEventListener(ADMIN_LOGOUT_EVENT, onLogout)
    }
  }, [])

  if (!session) return <Navigate to="/admin/login" replace />

  return (
    // Panel: cielo pastel sobrio, con pocos adornos (es una herramienta de trabajo).
    <div className="scene-light relative isolate min-h-dvh">
      <KawaiiSky variant="suave" />
      <header className="sticky top-0 z-10 bg-paper/90 shadow-[0_4px_0_rgb(75_42_92/0.08)] backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <Link to="/admin/eventos" className="flex items-center gap-3">
            <Logo size="sm" />
            <span className="rounded-full bg-limon px-3 py-1 text-xs font-extrabold text-ink">Panel</span>
          </Link>
          <div className="flex items-center gap-3 text-sm font-bold text-sl-muted">
            <span className="hidden sm:inline">{session.username}</span>
            <button
              type="button"
              onClick={() => {
                clearAdminSession()
                void navigate('/admin/login')
              }}
              className="toy toy-press flex min-h-11 items-center gap-2 rounded-full bg-paper px-4 text-ink"
            >
              <LogOut aria-hidden="true" className="size-4" />
              Salir
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-6">{children}</main>
    </div>
  )
}

/** Tarjeta de sección del panel. */
export function Panel({
  title,
  icon,
  actions,
  children,
  className = '',
}: {
  title: string
  icon?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`toy flex flex-col gap-4 rounded-3xl bg-paper p-5 text-ink ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
          {icon}
          {title}
        </h2>
        {actions}
      </div>
      {children}
    </section>
  )
}
