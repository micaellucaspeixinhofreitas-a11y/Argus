import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import { SiteProvider, useSite } from './lib/site'
import Maintenance from './pages/Maintenance'
import App from './App'
import Auth from './pages/Auth'
import ResetPassword from './pages/ResetPassword'
import Legal from './pages/Legal'
import NotFound from './pages/NotFound'
import CookieNotice from './components/CookieNotice'
import './index.css'

// A plataforma (mapa etc.) é carregada sob demanda para a página inicial ficar leve
const Platform = lazy(() => import('./platform/Platform'))

// Página inicial: na manutenção "site inteiro", visitantes veem a tela de manutenção (admins não)
function LandingGate() {
  const { status } = useSite()
  const { user } = useAuth()
  if (status?.maintenance?.enabled && status.maintenance.scope === 'all' && !user?.is_admin) return <Maintenance />
  return <App />
}

const Loading = () => <div className="page-loading"><span className="spinner" /> Carregando…</div>

// Site atualizado com a página aberta: os arquivos antigos saíram do ar, então recarrega uma vez
window.addEventListener('vite:preloadError', () => {
  try {
    if (Date.now() - Number(sessionStorage.getItem('argus:reload') || 0) < 60000) return
    sessionStorage.setItem('argus:reload', String(Date.now()))
    window.location.reload()
  } catch { /* armazenamento indisponível */ }
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <SiteProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingGate />} />
          <Route path="/componentes/*" element={<Navigate to="/app/componentes" replace />} />
          <Route path="/entrar" element={<Auth />} />
          <Route path="/redefinir-senha" element={<ResetPassword />} />
          <Route path="/privacidade" element={<Legal doc="privacy" />} />
          <Route path="/termos" element={<Legal doc="terms" />} />
          <Route path="/app/*" element={<Suspense fallback={<Loading />}><Platform /></Suspense>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <CookieNotice />
      </BrowserRouter>
      </SiteProvider>
    </AuthProvider>
  </StrictMode>
)
