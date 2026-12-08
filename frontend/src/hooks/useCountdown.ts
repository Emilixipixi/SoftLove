import { useEffect, useState } from 'react'

/** Segundos restantes hasta `untilMs` (epoch en ms). Se actualiza cada segundo. */
export function useCountdown(untilMs: number | null): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (untilMs === null) return
    const id = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)
    return () => {
      window.clearInterval(id)
    }
  }, [untilMs])

  if (untilMs === null) return 0
  return Math.max(0, Math.ceil((untilMs - now) / 1000))
}
