import { Suspense, createContext, lazy, useCallback, useContext, useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { LuCrown, LuMenu } from 'react-icons/lu'
import { useAuth } from '../lib/auth'
import { useSite } from '../lib/site'
import Maintenance from '../pages/Maintenance'
import AnnouncementBar from '../components/AnnouncementBar'
import { initFx } from './fx'
import { api, fmtInt } from '../lib/api'
import Dashboard from './Dashboard'
import Sidebar from './Sidebar'
import ProOnly from './ProOnly'
import Soon from '../shell/Soon'
import { tabs } from '../tabs'
import { emptyConfig } from '../lib/draft'
import './platform.css'
import './app.css'
import '../shell/shell.css'

const ComponentDetail = lazy(() => import('../pages/tabs/ComponentDetail'))

// O Dashboard abre primeiro; as outras telas são baixadas logo depois, com o navegador livre, para o clique no menu ser imediato
const screens = {
  Prospect: () => import('./Prospect'), Leads: () => import('./Leads'), Saved: () => import('./Saved'), Credits: () => import('./Credits'),
  Subscription: () => import('./Subscription'), Account: () => import('./Account'),
}
const Prospect = lazy(screens.Prospect)
const Leads = lazy(screens.Leads)
const Saved = lazy(screens.Saved)
const Credits = lazy(screens.Credits)
const Subscription = lazy(screens.Subscription)
const Account = lazy(screens.Account)
const Admin = lazy(() => import('./Admin'))

// Estado da prospecção compartilhado entre as telas (não se perde ao trocar de aba)
const ProspectContext = createContext(null)
export const useProspect = () => useContext(ProspectContext)

export { emptyConfig }

const DRAFT_KEY = 'argus:draft'
function loadDraft() {
  try {
    return { ...emptyConfig(), ...JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}') }
  } catch {
    return emptyConfig()
  }
}

// última busca aberta, para reabrir depois de recarregar a página (por usuário)
const lastRunKey = uid => `argus:last-run:${uid}`
export function storedRunId(uid) {
  try { return Number(localStorage.getItem(lastRunKey(uid))) || null } catch { return null }
}

function ProspectProvider({ children }) {
  const { user } = useAuth()
  const [config, setConfig] = useState(loadDraft)
  const [result, setResultRaw] = useState(null)
  // guarda o id da busca exibida; limpar o resultado (nova prospecção) esquece a busca
  const setResult = useCallback(v => setResultRaw(prev => {
    const next = typeof v === 'function' ? v(prev) : v
    try {
      if (user?.id) {
        if (next?.run?.id) localStorage.setItem(lastRunKey(user.id), String(next.run.id))
        else if (!next) localStorage.removeItem(lastRunKey(user.id))
      }
    } catch { /* armazenamento indisponível */ }
    return next
  }), [user?.id])
  const [meta, setMeta] = useState({ segments: [], criteria: [], limits: { maxAreas: 10, minRadiusKm: 0.2, maxRadiusKm: 15 } })
  const [pendingRun, setPendingRun] = useState(null)

  useEffect(() => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(config)) } catch { /* armazenamento indisponível */ }
  }, [config])
  useEffect(() => {
    api('meta').then(setMeta).catch(() => {})
  }, [])

  return (
    <ProspectContext.Provider value={{ config, setConfig, result, setResult, meta, pendingRun, setPendingRun }}>
      {children}
    </ProspectContext.Provider>
  )
}

const TITLES = [
  ['/app/prospectar', 'Prospectar'],
  ['/app/leads', 'Leads'], ['/app/buscas', 'Buscas salvas'], ['/app/creditos', 'Créditos'],
  ['/app/planos', 'Planos'], ['/app/conta', 'Minha conta'], ['/app/admin', 'Administração'],
  ...tabs.map(t => [t.path, t.label]),
]

// Cabeçalho da plataforma: marca, página atual, plano, créditos e conta
function TopBar({ onMenu }) {
  const { user, credits, pro } = useAuth()
  const { pathname } = useLocation()
  const title = TITLES.find(([p]) => pathname.startsWith(p))?.[1] || 'Dashboard'
  return (
    <header className="topbar">
      <div className="topbar__inner">
        <button type="button" className="topbar__menu" onClick={onMenu} aria-label="Abrir menu"><LuMenu /></button>
        <NavLink to="/" className="topbar__logo" aria-label="Argus — página inicial">
          <img src="/argus-white.webp" alt="Argus" width="1400" height="423" />
        </NavLink>
        <span className="topbar__sep" aria-hidden="true">/</span>
        <span className="topbar__title">{title}</span>
        <div className="topbar__actions">
          {credits && (
            <NavLink to="/app/creditos" viewTransition className="topbar__credits" title="Créditos disponíveis · buscas feitas hoje">
              <img className="topbar__coin" src="/icons/moeda.webp" alt="" width="20" height="20" />
              <strong key={credits.available} className="topbar__num">{fmtInt(credits.available)}</strong>
              <span>créditos</span>
              <i aria-hidden="true" />
              <small>{fmtInt(credits.today_used)}/{fmtInt(credits.daily_limit)} buscas hoje</small>
            </NavLink>
          )}
          <NavLink to="/app/planos" viewTransition className={`topbar__plan ${pro ? '' : 'is-upgrade'}`}>
            <LuCrown aria-hidden="true" /> <span>{pro ? 'Planos' : 'Assinar Pro'}</span>
          </NavLink>
        </div>
      </div>
    </header>
  )
}

// liga os efeitos de interação enquanto a plataforma está aberta
function Fx() {
  useEffect(() => initFx(), [])
  useEffect(() => {
    const idle = window.requestIdleCallback || (fn => setTimeout(fn, 1500))
    const cancel = window.cancelIdleCallback || clearTimeout
    const id = idle(() => Object.values(screens).forEach(load => load().catch(() => {})), { timeout: 5000 })
    return () => cancel(id)
  }, [])
  return null
}

export default function Platform() {
  const { user, loading } = useAuth()
  const { status: site } = useSite()
  const { search, pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  if (loading) return <div className="page-loading"><span className="spinner" /> Carregando…</div>
  if (!user) return <Navigate to="/entrar" replace />
  if (site?.maintenance?.enabled && !user.is_admin) return <Maintenance />

  return (
    <ProspectProvider>
      <div className="pf app">
        <Fx />
        <div className="app__aura" aria-hidden="true"><i /><i /><i /></div>
        {site?.maintenance?.enabled && (
          <div className="announce announce--warning announce--admin" role="status">
            <span>Modo manutenção ligado{site.maintenance.scope === 'all' ? ' (site inteiro)' : ''}: só administradores estão vendo a plataforma.</span>
            <NavLink to="/app/admin">Gerenciar</NavLink>
          </div>
        )}
        <AnnouncementBar />
        <TopBar onMenu={() => setMenuOpen(true)} />
        <Sidebar open={menuOpen} onClose={closeMenu} />
        <main className="pf-main app__content">
          <div key={pathname} className="route-anim">
          <Suspense fallback={<div className="page-loading"><span className="spinner" /> Carregando…</div>}>
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="prospectar" element={<Prospect />} />
            <Route path="leads" element={<Leads />} />
            <Route path="buscas" element={<Saved />} />
            <Route path="creditos" element={<Credits />} />
            <Route path="planos" element={<Subscription />} />
            <Route path="conta" element={<Account />} />
            <Route path="pagamento" element={<Navigate to={`/app/planos${search}`} replace />} />
            {/* criação de sites: a lista fica em src/tabs.js */}
            {tabs.map(t => <Route key={t.path} path={t.path.replace('/app/', '')} element={<ProOnly tab={t}>{t.Page ? <t.Page /> : <Soon tab={t} />}</ProOnly>} />)}
            <Route path="componentes/:slug" element={<ProOnly tab={tabs[0]}><ComponentDetail /></ProOnly>} />
            {user.is_admin && <Route path="admin" element={<Admin />} />}
            <Route path="*" element={<Navigate to="/app" replace />} />
          </Routes>
          </Suspense>
          </div>
        </main>
      </div>
    </ProspectProvider>
  )
}
