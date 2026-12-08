import { Keyboard, Mic, Send, Square } from 'lucide-react'
import { type ButtonHTMLAttributes, type ReactNode, useState } from 'react'

export const fieldClass =
  'min-h-14 w-full rounded-2xl border-2 border-[var(--d-a2)] bg-paper px-5 text-xl font-bold text-[var(--d-text)] outline-none focus:border-[var(--d-a1)]'

const accentButtonClass =
  'inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-[var(--d-a1)] px-7 font-round text-xl font-semibold text-[var(--d-on)] shadow-[0_6px_0_var(--d-a3)] transition-[translate,box-shadow,background-color] duration-150 active:translate-y-1 active:shadow-[0_2px_0_var(--d-a3)] disabled:cursor-not-allowed disabled:opacity-60'

/** Botón principal con el color del modo (rojo al inicio). */
export function AccentButton({
  children,
  icon,
  loading = false,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon?: ReactNode; loading?: boolean }) {
  return (
    <button type="button" {...rest} disabled={rest.disabled === true || loading} className={accentButtonClass}>
      {loading ? (
        <span className="size-5 animate-spin rounded-full border-2 border-current/40 border-t-current" />
      ) : (
        icon
      )}
      {children}
    </button>
  )
}

interface MicButtonProps {
  listening: boolean
  thinking: boolean
  disabled: boolean
  idleLabel: string
  thinkingLabel: string
  onPress: () => void
}

/** Micrófono de "toca para hablar": un toque empieza a escuchar y otro termina. */
export function MicButton({ listening, thinking, disabled, idleLabel, thinkingLabel, onPress }: MicButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || thinking}
      aria-pressed={listening}
      onClick={onPress}
      className={`flex min-h-16 items-center gap-3 self-center rounded-full px-7 text-xl font-extrabold transition active:scale-[0.98] disabled:opacity-60 sm:min-h-20 sm:px-10 sm:text-2xl ${
        listening ? 'bg-[var(--d-a2)] text-[var(--d-bg)]' : 'bg-[var(--d-a1)] text-[var(--d-on)]'
      }`}
    >
      {listening ? (
        <>
          <Square aria-hidden="true" className="size-7" />
          Toca para terminar
        </>
      ) : thinking ? (
        thinkingLabel
      ) : (
        <>
          <Mic aria-hidden="true" className="size-8" />
          {idleLabel}
        </>
      )}
    </button>
  )
}

interface TextAnswerProps {
  id: string
  label: string
  sendLabel: string
  disabled?: boolean
  placeholder?: string
  maxLength?: number
  onSubmit: (text: string) => void
}

/** Campo para escribir cuando no se puede (o no se quiere) usar la voz. */
export function TextAnswer({
  id,
  label,
  sendLabel,
  disabled = false,
  placeholder,
  maxLength,
  onSubmit,
}: TextAnswerProps) {
  const [text, setText] = useState('')
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit(text)
        setText('')
      }}
      className="flex w-full max-w-lg flex-col gap-2"
    >
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-bold text-[var(--d-muted)]">
        <Keyboard aria-hidden="true" className="size-4" />
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          className={fieldClass}
          value={text}
          disabled={disabled}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete="off"
          onChange={(e) => {
            setText(e.target.value)
          }}
        />
        <button
          type="submit"
          aria-label={sendLabel}
          disabled={disabled || !text.trim()}
          className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--d-a1)] text-[var(--d-on)] disabled:opacity-50"
        >
          <Send aria-hidden="true" className="size-6" />
        </button>
      </div>
    </form>
  )
}
