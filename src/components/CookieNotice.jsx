import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

const KEY = 'argus:privacy-notice'

// Aviso de privacidade/cookies (o site só usa o cookie essencial de sessão)
export default function CookieNotice() {
  const { pathname } = useLocation()
  const [seen, setSeen] = useState(() => {
    try { return localStorage.getItem(KEY) === '1' } catch { return false }
  })
  if (seen || pathname.startsWith('/app')) return null
  const ok = () => {
    try { localStorage.setItem(KEY, '1') } catch { /* armazenamento indisponível */ }
    setSeen(true)
  }
  return (
    <div className="cookie-notice" role="region" aria-label="Aviso de privacidade">
      <p>
        Só usamos o cookie que mantém você conectado, sem rastreamento. <Link to="/privacidade">Privacidade</Link>
      </p>
      <button className="btn btn--primary btn--sm" onClick={ok}>Entendi</button>
    </div>
  )
}
