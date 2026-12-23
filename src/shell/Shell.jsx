import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { LuHouse, LuMenu, LuX } from 'react-icons/lu'
import { tabs } from '../tabs'
import { useAuth } from '../lib/auth'
import { useSite } from '../lib/site'
import Maintenance from '../pages/Maintenance'
import Signature from '../components/Signature'
import './shell.css'

function TabsHeader() {
  const [open, setOpen] = useState(false)
  const { user } = useAuth()

  useEffect(() => {
    if (!open) return
    const onKey = e => e.key === 'Escape' && setOpen(false)
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey) }
  }, [open])

  return (
    <header className={`tabs-head ${open ? 'is-open' : ''}`}>
      <div className="tabs-head__in">
        <Link to="/" className="tabs-head__logo" aria-label="Argus, página inicial">
          <img src="/argus-white.webp" alt="" width="1400" height="423" />
        </Link>
        <nav id="abas" className="tabs-nav" aria-label="Abas">
          <Link to="/" className="tabs-nav__link"><LuHouse aria-hidden="true" /><span>Início</span></Link>
          {tabs.map(({ path, label, icon: Icon, Page }) => (
            <NavLink key={path} to={path} className="tabs-nav__link" onClick={() => setOpen(false)}>
              <Icon aria-hidden="true" />
              <span>{label}</span>
              {!Page && <small>Em breve</small>}
            </NavLink>
          ))}
        </nav>
        <Link className="tabs-head__account" to={user ? '/app' : '/entrar'}>{user ? 'Abrir plataforma' : 'Entrar'}</Link>
        <button type="button" className="tabs-head__burger" aria-expanded={open} aria-controls="abas"
          aria-label={open ? 'Fechar menu' : 'Abrir menu'} onClick={() => setOpen(o => !o)}>
          {open ? <LuX /> : <LuMenu />}
        </button>
      </div>
    </header>
  )
}

function TabsFooter() {
  return (
    <footer className="tabs-foot">
      <div className="container tabs-foot__in">
        <nav aria-label="Rodapé">
          <Link to="/">Início</Link>
          {tabs.map(t => <Link key={t.path} to={t.path}>{t.label}</Link>)}
        </nav>
        <nav aria-label="Documentos legais">
          <Link to="/termos">Termos de Uso</Link>
          <Link to="/privacidade">Política de Privacidade</Link>
        </nav>
        <div className="tabs-foot__end">
          <span>© {new Date().getFullYear()} Argus</span>
          <Signature />
        </div>
      </div>
    </footer>
  )
}

// Moldura da área de criação de sites: cabeçalho com as abas, conteúdo e rodapé
export default function Shell() {
  const { pathname } = useLocation()
  const { status } = useSite()
  const { user } = useAuth()

  // ao sair desta área, devolve o título original do site
  useEffect(() => {
    const original = document.title
    return () => { document.title = original }
  }, [])
  useEffect(() => {
    const tab = tabs.find(t => t.path === pathname)
    if (tab) document.title = `${tab.label} · Argus`
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  // manutenção do "site inteiro": visitantes veem a tela de manutenção (admins não)
  if (status?.maintenance?.enabled && status.maintenance.scope === 'all' && !user?.is_admin) return <Maintenance />

  return (
    <div className="shell">
      <a className="shell__skip" href="#conteudo">Pular para o conteúdo</a>
      <TabsHeader />
      <main id="conteudo" className="shell__main">
        <Suspense fallback={<div className="shell__loading"><span className="spinner" /> Carregando…</div>}>
          <Outlet />
        </Suspense>
      </main>
      <TabsFooter />
    </div>
  )
}
