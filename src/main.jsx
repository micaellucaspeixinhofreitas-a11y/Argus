import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import { SiteProvider, useSite } from './lib/site'
import Maintenance from './pages/Maintenance'
import App from './App'
import { tabs } from './tabs'
import Shell from './shell/Shell'
import Soon from './shell/Soon'
import Auth from './pages/Auth'
import ResetPassword from './pages/ResetPassword'
import Legal from './pages/Legal'
import NotFound from './pages/NotFound'
import CookieNotice from './components/CookieNotice'
import './index.css'

// A plataforma (mapa etc.) é carregada sob demanda para a página inicial ficar leve
const Platform = lazy(() => import('./platform/Platform'))
const ComponentDetail = lazy(() => import('./pages/tabs/ComponentDetail'))

// Página inicial: na manutenção "site inteiro", visitantes veem a tela de manutenção (admins não)
function LandingGate() {
  const { status } = useSite()
  const { user } = useAuth()
  if (status?.maintenance?.enabled && status.maintenance.scope === 'all' && !user?.is_admin) return <Maintenance />
  return <App />
}

const Loading = () => <div className="page-loading"><span className="spinner" /> Carregando…</div>

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <SiteProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingGate />} />
          {/* área de criação de sites: a lista de abas fica em src/tabs.js */}
          <Route element={<Shell />}>
            {tabs.map(t => <Route key={t.path} path={t.path} element={t.Page ? <t.Page /> : <Soon tab={t} />} />)}
            <Route path="/componentes/:slug" element={<ComponentDetail />} />
          </Route>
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
