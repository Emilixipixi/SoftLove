import { ChevronLeft, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'

import { Button } from '../../components/ui/Button'
import { QuestionStatsCard } from '../../components/ui/QuestionStatsCard'
import { ErrorState, LoadingState } from '../../components/ui/StateViews'
import { ParticipantLayout } from '../../layouts/ParticipantLayout'
import { ApiError } from '../../lib/api/client'
import { participantApi } from '../../lib/api/participant'
import type { GroupStats } from '../../lib/api/types'
import { readParticipantToken } from '../../lib/participantSession'

export function GroupPage() {
  const { code = '' } = useParams()
  const token = readParticipantToken(code)
  const [stats, setStats] = useState<GroupStats | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!token) return
    let ignore = false
    participantApi
      .getGroupStats(token)
      .then(
        (data) => {
          if (ignore) return
          setStats(data)
          setError(null)
        },
        (e: unknown) => {
          if (!ignore) setError(e instanceof ApiError ? e.message : 'Algo salió mal.')
        },
      )
      .finally(() => {
        if (!ignore) setRefreshing(false)
      })
    return () => {
      ignore = true
    }
  }, [token, reloadKey])

  const refresh = () => {
    setRefreshing(true)
    setReloadKey((k) => k + 1)
  }

  if (!token) return <Navigate to={`/e/${code}`} replace />

  return (
    <ParticipantLayout demo={stats?.demo_mode ?? false}>
      <main className="flex flex-1 flex-col gap-4">
        <div className="flex items-center gap-3">
          <Link
            to={`/e/${code}/resultado`}
            aria-label="Volver a mi resultado"
            className="toy toy-press flex size-11 items-center justify-center rounded-2xl bg-paper text-ink"
          >
            <ChevronLeft aria-hidden="true" className="size-6" />
          </Link>
          <h1 className="font-display text-2xl font-bold">Afinidades del grupo</h1>
        </div>

        {error && !stats ? <ErrorState message={error} onRetry={refresh} /> : null}
        {!stats && !error ? <LoadingState /> : null}

        {stats ? (
          <>
            <p className="text-sm text-sl-muted">
              {stats.participants} participantes. Mostramos una pregunta cuando al menos {stats.threshold} personas
              respondieron.
            </p>
            {stats.questions.map((q) => (
              <QuestionStatsCard key={q.question_id} stats={q} />
            ))}
            <Button
              variant="secondary"
              onClick={refresh}
              loading={refreshing}
              icon={<RefreshCw aria-hidden="true" className="size-5" />}
            >
              Actualizar
            </Button>
          </>
        ) : null}
      </main>
    </ParticipantLayout>
  )
}
