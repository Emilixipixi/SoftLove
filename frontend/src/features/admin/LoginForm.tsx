import { Eye, EyeOff, Lock, LogIn } from 'lucide-react'
import { type SyntheticEvent, useState } from 'react'

const fieldClass =
  'min-h-13 w-full rounded-2xl border-2 border-[#141414] bg-paper px-4 text-lg font-semibold text-[#141414] outline-none transition-[border-color,box-shadow] focus:border-[#E11D2E] focus:shadow-[0_4px_0_#E11D2E]'

interface LoginFormProps {
  busy: boolean
  error: string | null
  onSubmit: (username: string, password: string) => void
  onFocusChange: (focused: boolean) => void
}

/** Formulario de ingreso: tarjeta blanca con borde rojo, como el resto del rojo, negro y blanco. */
export function LoginForm({ busy, error, onSubmit, onFocusChange }: LoginFormProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)

  const submit = (event: SyntheticEvent) => {
    event.preventDefault()
    onSubmit(username, password)
  }
  const focusHandlers = {
    onFocus: () => {
      onFocusChange(true)
    },
    onBlur: () => {
      onFocusChange(false)
    },
  }

  return (
    <form
      onSubmit={submit}
      className="flex w-full max-w-md flex-col gap-5 rounded-[2.5rem] bg-paper p-7 text-[#141414] shadow-[0_8px_0_#E11D2E,0_30px_60px_-20px_rgb(0_0_0/0.6)] sm:p-9"
    >
      <div>
        <h1 className="game-title font-round text-4xl font-bold text-balance">Panel del administrador</h1>
        <p className="mt-2 text-[#4f4f4f]">Crea eventos, descarga el QR y activa los modos del Dúo.</p>
      </div>
      <label className="flex flex-col gap-2 font-bold">
        Usuario
        <input
          className={fieldClass}
          value={username}
          autoComplete="username"
          autoCapitalize="none"
          required
          {...focusHandlers}
          onChange={(e) => {
            setUsername(e.target.value)
          }}
        />
      </label>
      <div className="flex flex-col gap-2">
        <label htmlFor="admin-password" className="font-bold">
          Contraseña
        </label>
        <div className="relative">
          <input
            id="admin-password"
            className={`${fieldClass} pr-14`}
            type={visible ? 'text' : 'password'}
            value={password}
            autoComplete="current-password"
            required
            {...focusHandlers}
            onChange={(e) => {
              setPassword(e.target.value)
            }}
          />
          <button
            type="button"
            aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={visible}
            onClick={() => {
              setVisible((v) => !v)
            }}
            className="absolute top-1/2 right-2 flex size-10 -translate-y-1/2 items-center justify-center rounded-xl text-[#4f4f4f] hover:text-[#141414]"
          >
            {visible ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
          </button>
        </div>
      </div>
      {error ? (
        <p role="alert" className="rounded-2xl bg-[#fde8ea] px-4 py-3 font-bold text-[#a3101e]">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={busy}
        className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-[#E11D2E] px-8 font-round text-xl font-semibold text-paper shadow-[0_6px_0_#7A0F18] transition-[translate,box-shadow] duration-150 active:translate-y-1 active:shadow-[0_2px_0_#7A0F18] disabled:opacity-70"
      >
        {busy ? (
          <span className="size-5 animate-spin rounded-full border-2 border-current/40 border-t-current" />
        ) : (
          <LogIn aria-hidden="true" className="size-5" />
        )}
        Entrar
      </button>
      <p className="flex items-center justify-center gap-2 text-sm text-[#4f4f4f]">
        <Lock aria-hidden="true" className="size-4" />
        Solo para el administrador.
      </p>
    </form>
  )
}
