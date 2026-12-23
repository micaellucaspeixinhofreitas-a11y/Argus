import { Link } from 'react-router-dom'
import { LuLock } from 'react-icons/lu'
import { useAuth } from '../lib/auth'
import { tabs } from '../tabs'

// Libera o conteúdo só para assinantes do Pro (e administradores); os demais veem o convite para assinar
export default function ProOnly({ tab, children }) {
  const { user, pro } = useAuth()
  if (pro || user?.is_admin) return children
  return (
    <section className="soon">
      <div className="container soon__in">
        <div>
          <p className="soon__tab"><LuLock aria-hidden="true" /> {tab.label}</p>
          <h1>Só para assinantes do Pro</h1>
          <p className="soon__text">Somente quem tem o plano Pro acessa a área Criação de sites. {tab.text}</p>
          <h2>O que o Pro libera nesta área</h2>
          <ul>{tabs.map(t => <li key={t.path}>{t.label}{t.Page ? '' : ' (em breve)'}</li>)}</ul>
          <Link className="btn btn--primary" to="/app/planos">Ver planos e assinar</Link>
        </div>
        <div className="pro-only__art" aria-hidden="true"><img src="/icons/foguete.webp" alt="" /></div>
      </div>
    </section>
  )
}
