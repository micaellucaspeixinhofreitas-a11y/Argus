import { LuLock } from 'react-icons/lu'
import { useAuth } from '../lib/auth'
import { tabs } from '../tabs'
import InteractiveHoverButton from '../components/InteractiveHoverButton'

// Libera o conteúdo só para assinantes do Pro (e administradores); os demais veem o convite para assinar
export default function ProOnly({ tab, children }) {
  const { user, pro } = useAuth()
  if (pro || user?.is_admin) return children
  // o foguete e as letras acompanham o mouse (posição de -1 a 1)
  const follow = e => {
    const box = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', ((e.clientX - box.left) / box.width * 2 - 1).toFixed(3))
    e.currentTarget.style.setProperty('--my', ((e.clientY - box.top) / box.height * 2 - 1).toFixed(3))
  }
  return (
    <div className="stack">
      <section className="glow lock" onPointerMove={follow}>
        <div className="lock__sky" aria-hidden="true"><i /><i /></div>
        <div className="lock__art" aria-hidden="true"><b><span>P</span><span>R</span><span>O<em><img src="/icons/foguete.webp" alt="" /></em></span></b></div>
        <div className="lock__in">
          <div>
            <p className="soon__tab"><LuLock aria-hidden="true" /> {tab.label}</p>
            <h1>Só para assinantes do Pro</h1>
          </div>
          <div className="lock__cta">
            <p>Somente quem tem o plano Pro acessa a área Criação de sites.</p>
            <InteractiveHoverButton to="/app/planos" text="Ver planos e assinar" />
          </div>
        </div>
      </section>
      <h2 className="stack__title">O que o Pro libera nesta área</h2>
      <ul className="unlocks">
        {tabs.map(({ path, label, text, icon: Icon, Page }) => (
          <li key={path} className={path === tab.path ? 'is-here' : ''}>
            <Icon aria-hidden="true" />
            <h3>{label}</h3>
            <p>{text}</p>
            <small>{Page ? 'Pronto para usar' : 'Em breve'}</small>
          </li>
        ))}
      </ul>
    </div>
  )
}
