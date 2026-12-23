import { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { LuRadar, LuUsers, LuBookmark, LuCoins, LuCrown, LuShield, LuLogOut, LuHouse, LuLayoutDashboard, LuPlus, LuPanelLeftClose, LuPanelLeftOpen, LuDownload, LuUserCog } from 'react-icons/lu'
import { useAuth } from '../lib/auth'
import { fmtInt } from '../lib/api'
import { useProspect, emptyConfig } from './Platform'
import { planIcon } from '../lib/planIcon'
import { tabs } from '../tabs'

const COLLAPSE_KEY = 'argus:sidebar-collapsed'
const readCollapsed = () => { try { return localStorage.getItem(COLLAPSE_KEY) === '1' } catch { return false } }

// Menu lateral da plataforma: fixo à esquerda no computador; gaveta no celular
export default function Sidebar({ open, onClose }) {
  const { user, credits, pro, logout } = useAuth()
  const { setConfig, setResult } = useProspect()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState(readCollapsed)

  useEffect(() => { try { localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0') } catch { /* armazenamento indisponível */ } }, [collapsed])
  useEffect(() => { onClose() }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return
    const onKey = e => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const newProspect = () => { setConfig(emptyConfig()); setResult(null); navigate('/app/prospectar', { viewTransition: true }) }
  const blocked = credits && credits.can_search === false && !user?.is_admin

  const main = [
    { to: '/app', end: true, icon: <LuLayoutDashboard />, label: 'Dashboard' },
    { to: '/app/prospectar', icon: <LuRadar />, label: 'Prospectar' },
    { to: '/app/leads', icon: <LuUsers />, label: 'Leads' },
    { to: '/app/buscas', icon: <LuBookmark />, label: 'Buscas salvas' },
  ]
  const account = [
    { to: '/app/conta', icon: <LuUserCog />, label: 'Minha conta' },
    { to: '/app/creditos', icon: <LuCoins />, label: 'Créditos', extra: credits ? fmtInt(credits.available) : null, alert: blocked },
    { to: '/app/planos', icon: <LuCrown />, label: pro ? 'Planos' : 'Assinar Pro', accent: !pro },
    ...(user?.is_admin ? [{ to: '/app/admin', icon: <LuShield />, label: 'Administração' }] : []),
  ]
  const link = it => (
    <NavLink key={it.to} to={it.to} end={it.end} viewTransition title={collapsed ? it.label : undefined}
      className={({ isActive }) => `sb__link ${isActive ? 'is-active' : ''} ${it.accent ? 'is-accent' : ''}`}>
      <span className="sb__ic" aria-hidden="true">{it.icon}{it.alert && <i className="sb__alert" />}</span>
      <span className="sb__txt">{it.label}</span>
      {it.extra && <span className="sb__extra">{it.extra}</span>}
    </NavLink>
  )

  return (
    <>
      <div className={`sb-scrim ${open ? 'is-open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`sb ${collapsed ? 'is-collapsed' : ''} ${open ? 'is-open' : ''}`} aria-label="Menu da plataforma">
        <button type="button" className="sb__new" onClick={newProspect} title={collapsed ? 'Nova prospecção' : undefined}>
          <LuPlus aria-hidden="true" /><span className="sb__txt">Nova prospecção</span>
        </button>

        <nav className="sb__group">
          <p className="sb__title">Prospecção</p>
          {main.map(link)}
          <a className="sb__link" href="/api/leads/export" download title={collapsed ? 'Exportar leads (CSV)' : undefined}>
            <span className="sb__ic" aria-hidden="true"><LuDownload /></span><span className="sb__txt">Exportar leads</span>
          </a>
        </nav>

        <nav className="sb__group">
          <p className="sb__title">Criação de sites</p>
          {tabs.map(t => link({ to: t.path, icon: <t.icon />, label: t.label, extra: !pro && !user?.is_admin ? 'Pro' : t.Page ? null : 'Em breve' }))}
        </nav>

        <nav className="sb__group">
          <p className="sb__title">Conta</p>
          {account.map(link)}
        </nav>

        <div className="sb__foot">
          <NavLink to="/app/conta" viewTransition className={({ isActive }) => `sb__me ${isActive ? 'is-active' : ''}`} title={collapsed ? (user?.name || 'Minha conta') : undefined}>
            <span className="sb__avatar" aria-hidden="true">{(user?.name || user?.email || '?').trim().charAt(0).toUpperCase()}</span>
            <span className="sb__who">
              <strong>{user?.name || 'Minha conta'}</strong>
              <small>{user?.email}</small>
            </span>
            {credits?.plan && <img className="sb__plan" src={planIcon(credits.plan)} alt={`Plano ${credits.plan.name}`} title={`Plano ${credits.plan.name}`} width="18" height="18" />}
          </NavLink>
          <NavLink to="/" className="sb__link" title={collapsed ? 'Página inicial' : undefined}>
            <span className="sb__ic" aria-hidden="true"><LuHouse /></span><span className="sb__txt">Página inicial</span>
          </NavLink>
          <button type="button" className="sb__link" onClick={async () => { await logout(); navigate('/') }} title={collapsed ? 'Sair' : undefined}>
            <span className="sb__ic" aria-hidden="true"><LuLogOut /></span><span className="sb__txt">Sair</span>
          </button>
          <button type="button" className="sb__collapse" onClick={() => setCollapsed(c => !c)} aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}>
            {collapsed ? <LuPanelLeftOpen /> : <LuPanelLeftClose />}<span className="sb__txt">Recolher menu</span>
          </button>
        </div>
      </aside>
    </>
  )
}
