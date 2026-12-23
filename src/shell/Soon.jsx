import { Link } from 'react-router-dom'

// Tela padrão das abas que ainda não foram construídas. O texto vem de src/tabs.js.
export default function Soon({ tab }) {
  const { label, text, planned = [], icon: Icon } = tab
  return (
    <section className="soon">
      <div className="container soon__in">
        <div>
          <p className="soon__tab"><Icon aria-hidden="true" /> {label}</p>
          <h1>Em desenvolvimento</h1>
          <p className="soon__text">{text}</p>
          {planned.length > 0 && (
            <>
              <h2>O que está previsto</h2>
              <ul>{planned.map(p => <li key={p}>{p}</li>)}</ul>
            </>
          )}
          <Link className="shell-btn" to="/app/componentes">Ver os componentes</Link>
        </div>
        {/* página sendo desenhada: blocos que se completam em sequência */}
        <div className="soon__draft" aria-hidden="true">
          <i className="d-nav" /><i className="d-title" /><i className="d-line" /><i className="d-btn" />
          <i className="d-img" /><i className="d-c1" /><i className="d-c2" /><i className="d-c3" />
        </div>
      </div>
    </section>
  )
}
