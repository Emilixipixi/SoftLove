import { Copy, Download, ExternalLink, Link2, MonitorPlay, QrCode, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '../../components/ui/Button'
import { adminApi, type EventDetail } from '../../lib/api/admin'
import { ApiError } from '../../lib/api/client'
import { Panel } from './AdminLayout'
import { liveUrlForThisBrowser } from './liveUrl'

interface Props {
  event: EventDetail
  /** Enlace de Live recién creado (solo se puede mostrar una vez). */
  onCodeChange: () => void
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  window.setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 1000)
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(text).then(() => {
          setCopied(true)
          window.setTimeout(() => {
            setCopied(false)
          }, 1500)
        })
      }}
      className="flex min-h-10 items-center gap-1.5 rounded-full border border-white/15 px-3 text-sm font-bold"
    >
      <Copy aria-hidden="true" className="size-4" />
      {copied ? 'Copiado' : 'Copiar'}
    </button>
  )
}

/** QR del evento (abre el Dúo), enlace para estudiantes y acceso al Dúo desde esta PC. */
export function LinksPanel({ event, onCodeChange }: Props) {
  const [qrSrc, setQrSrc] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // La vista previa del QR se pide con la sesión del admin (no es una URL pública).
  useEffect(() => {
    let url: string | null = null
    let ignore = false
    adminApi.qr(event.id, 'svg').then(
      (blob) => {
        if (ignore) return
        url = URL.createObjectURL(blob)
        setQrSrc(url)
      },
      () => undefined,
    )
    return () => {
      ignore = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [event.id, event.code])

  const act = async (key: string, action: () => Promise<void>) => {
    setBusy(key)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo completar la acción.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <Panel title="QR y enlaces" icon={<QrCode aria-hidden="true" className="size-5 text-sl-sky" />}>
      <div className="grid gap-5 md:grid-cols-[200px_1fr]">
        <div className="flex aspect-square items-center justify-center rounded-2xl bg-white p-2">
          {qrSrc ? (
            <img src={qrSrc} alt={`Código QR del evento ${event.code}`} className="size-full" />
          ) : (
            <span className="text-sm font-bold text-sl-bg">Generando QR…</span>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <p className="text-sm text-sl-muted">Código del evento</p>
          <p className="font-display text-3xl font-extrabold tracking-[0.15em] text-sl-sky">{event.code}</p>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Link2 aria-hidden="true" className="size-4 text-sl-muted" />
            <span className="min-w-0 break-all">{event.join_url}</span>
            <CopyButton text={event.join_url} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              loading={busy === 'png'}
              icon={<Download aria-hidden="true" className="size-4" />}
              onClick={() =>
                void act('png', async () => {
                  download(await adminApi.qr(event.id, 'png'), `softlove-${event.code}.png`)
                })
              }
            >
              PNG
            </Button>
            <Button
              variant="secondary"
              loading={busy === 'svg'}
              icon={<Download aria-hidden="true" className="size-4" />}
              onClick={() =>
                void act('svg', async () => {
                  download(await adminApi.qr(event.id, 'svg'), `softlove-${event.code}.svg`)
                })
              }
            >
              SVG
            </Button>
            <Button
              variant="ghost"
              loading={busy === 'code'}
              icon={<RefreshCw aria-hidden="true" className="size-4" />}
              onClick={() => {
                if (!window.confirm('El QR y el código actuales dejarán de funcionar. ¿Generar uno nuevo?')) return
                void act('code', async () => {
                  await adminApi.newCode(event.id)
                  onCodeChange()
                })
              }}
            >
              Regenerar código
            </Button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/4 p-4">
        <p className="min-w-0 flex-1 text-sm">
          <span className="font-bold">Dúo en esta PC:</span>{' '}
          <span className="text-sl-muted">el mismo juego del QR, para jugarlo en un computador del evento.</span>
        </p>
        <a
          href={`/pantalla-duo/${event.code}`}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-10 items-center gap-1.5 rounded-full border border-white/15 px-3 text-sm font-bold"
        >
          <ExternalLink aria-hidden="true" className="size-4" />
          Abrir el Dúo
        </a>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/4 p-4">
        <p className="min-w-0 flex-1 text-sm">
          <span className="font-bold">Pantalla QR:</span>{' '}
          <span className="text-sl-muted">el QR gigante con SoftBot, para el proyector. Se actualiza solo.</span>
        </p>
        <button
          type="button"
          disabled={busy === 'screen'}
          onClick={() => {
            // La pestaña se abre antes de esperar al servidor: así el navegador no la bloquea.
            const tab = window.open('', '_blank')
            if (!tab) {
              setError('El navegador bloqueó la ventana nueva. Permite ventanas emergentes para este sitio.')
              return
            }
            void act('screen', async () => {
              try {
                const { live_url: url } = await adminApi.newLiveLink(event.id)
                tab.opener = null
                tab.location.href = liveUrlForThisBrowser(url)
              } catch (e) {
                tab.close()
                throw e
              }
            })
          }}
          className="flex min-h-10 items-center gap-1.5 rounded-full border border-white/15 px-3 text-sm font-bold disabled:opacity-60"
        >
          <MonitorPlay aria-hidden="true" className="size-4" />
          {busy === 'screen' ? 'Abriendo…' : 'Abrir pantalla QR'}
        </button>
      </div>

      {error ? (
        <p role="alert" className="font-bold text-sl-pink-text">
          {error}
        </p>
      ) : null}
    </Panel>
  )
}
