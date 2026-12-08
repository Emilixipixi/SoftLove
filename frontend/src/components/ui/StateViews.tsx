import { RefreshCw, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from './Button'

export function LoadingState({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div role="status" className="flex flex-1 flex-col items-center justify-center gap-4 py-16">
      <span className="size-10 animate-spin rounded-full border-4 border-white/15 border-t-sl-sky" />
      <span className="font-bold text-sl-muted">{label}</span>
    </div>
  )
}

interface MessageStateProps {
  icon?: ReactNode
  title: string
  message?: string
  action?: ReactNode
}

export function MessageState({ icon, title, message, action }: MessageStateProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 py-12 text-center">
      {icon}
      <h1 className="font-display text-2xl font-bold">{title}</h1>
      {message ? <p className="max-w-sm text-sl-muted">{message}</p> : null}
      {action}
    </div>
  )
}

interface ErrorStateProps {
  message: string
  onRetry?: () => void
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <MessageState
      icon={<TriangleAlert aria-hidden="true" className="size-10 text-sl-pink-text" />}
      title="Algo no salió bien"
      message={message}
      action={
        onRetry ? (
          <Button variant="secondary" icon={<RefreshCw aria-hidden="true" className="size-5" />} onClick={onRetry}>
            Intentar de nuevo
          </Button>
        ) : null
      }
    />
  )
}
