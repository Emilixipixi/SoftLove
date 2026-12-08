import { MotionConfig } from 'framer-motion'
import { SearchX } from 'lucide-react'
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'

import { MessageState } from './components/ui/StateViews'
import { VoiceProvider } from './context/VoiceProvider'
import { AdminLoginPage } from './features/admin/AdminLoginPage'
import { EventPage } from './features/admin/EventPage'
import { EventsPage } from './features/admin/EventsPage'
import { ScreenDuoPage } from './features/screen-duo/ScreenDuoPage'
import { QrScreenPage } from './features/qr-screen/QrScreenPage'
import { LandingPage } from './features/landing/LandingPage'

function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-6">
      <MessageState
        icon={<SearchX aria-hidden="true" className="size-12 text-sl-sky" />}
        title="Página no encontrada"
        message="Revisa el enlace o vuelve a escanear el código QR del evento."
      />
    </div>
  )
}

// Desde el 8 de diciembre de 2026 SoftLove solo es el Dúo: el QR (/e/CODIGO) abre el juego.
// El cuestionario individual, el Modo Dúo viejo y la pantalla Live quedan fuera de las rutas,
// pero su código se conserva por si se vuelven a usar.
function RedirectToDuo() {
  const { code = '' } = useParams()
  return <Navigate to={`/e/${code}`} replace />
}

export function App() {
  return (
    // reducedMotion="user": si el sistema pide menos movimiento, Framer Motion lo respeta.
    <MotionConfig reducedMotion="user">
      <VoiceProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/e/:code" element={<ScreenDuoPage />} />
            <Route path="/e/:code/*" element={<RedirectToDuo />} />
            <Route path="/pantalla-duo/:code" element={<ScreenDuoPage />} />
            {/* El enlace de pantalla del panel (/live/ID#k=TOKEN) abre ahora la pantalla QR del Dúo. */}
            <Route path="/live/:eventId" element={<QrScreenPage />} />
            <Route path="/live/*" element={<Navigate to="/" replace />} />
            <Route path="/admin" element={<Navigate to="/admin/eventos" replace />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin/eventos" element={<EventsPage />} />
            <Route path="/admin/eventos/:eventId" element={<EventPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </VoiceProvider>
    </MotionConfig>
  )
}
