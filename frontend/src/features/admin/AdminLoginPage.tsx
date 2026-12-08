import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { WorldBackdrop } from '../../components/kawaii/WorldBackdrop'
import { DUO_START_WORLD } from '../../components/kawaii/worldLooks'
import { SoftBotStage } from '../../components/softbot/SoftBotStage'
import type { SoftBotState } from '../../components/softbot/states'
import { Logo } from '../../components/ui/Logo'
import { readAdminSession, saveAdminSession } from '../../lib/adminSession'
import { adminApi } from '../../lib/api/admin'
import { ApiError } from '../../lib/api/client'
import { LoginForm } from './LoginForm'

function greeting(error: string | null, busy: boolean): string {
  if (busy) return 'Revisando tus datos…'
  if (error) return 'Mmm, esos datos no coinciden. ¿Lo intentamos de nuevo?'
  return '¡Hola de nuevo! Ingresa para preparar tu evento.'
}

function botState(error: string | null, busy: boolean, focused: boolean): SoftBotState {
  if (busy) return 'thinking'
  if (error) return 'surprised'
  return focused ? 'listening' : 'waving'
}

/** Ingreso al panel: el mismo fondo 3D del inicio del Dúo y SoftBot que reacciona a lo que pasa. */
export function AdminLoginPage() {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [focused, setFocused] = useState(false)

  if (readAdminSession()) return <Navigate to="/admin/eventos" replace />

  const login = async (username: string, password: string) => {
    setBusy(true)
    setError(null)
    try {
      const token = await adminApi.login(username, password)
      saveAdminSession({ token: token.access_token, username: token.username })
      void navigate('/admin/eventos', { replace: true })
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No pudimos iniciar sesión.')
      setBusy(false)
    }
  }

  return (
    <div className="scene-light landing-rojo relative isolate flex min-h-dvh flex-col bg-[#0e0e10] px-5 py-5 text-paper sm:px-8">
      <WorldBackdrop look={DUO_START_WORLD} night />
      <header className="flex items-center justify-between">
        <Link
          to="/"
          aria-label="SoftLove, volver al inicio"
          className="clay rounded-full bg-paper py-1.5 pr-5 pl-1.5 text-[#0B0B0B] no-underline"
        >
          <Logo boxClassName="bg-[#E11D2E] text-paper" />
        </Link>
        <Link
          to="/"
          className="clay inline-flex min-h-11 items-center gap-2 rounded-full bg-paper px-4 font-semibold text-[#0B0B0B] no-underline"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Volver
        </Link>
      </header>
      <main className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-6 py-6 lg:grid-cols-[1fr_auto] lg:gap-12">
        <section className="flex flex-col items-center gap-4 text-center">
          <p
            aria-live="polite"
            className="relative max-w-xs rounded-3xl bg-paper px-5 py-3 font-round text-lg font-semibold text-[#141414] shadow-[0_5px_0_#E11D2E]"
          >
            {greeting(error, busy)}
          </p>
          <SoftBotStage
            state={botState(error, busy, focused)}
            theme="inicio"
            finish="kawaii"
            size={360}
            decorative
            className="h-auto w-[min(52vw,220px)] lg:w-[min(36vw,380px)]"
          />
        </section>
        <div className="flex justify-center">
          <LoginForm busy={busy} error={error} onSubmit={(u, p) => void login(u, p)} onFocusChange={setFocused} />
        </div>
      </main>
    </div>
  )
}
