import Pill from './Pill'

// Tela padrão das abas que ainda não foram construídas. O texto vem de src/tabs.js.
export default function Soon({ tab }) {
  const { label, text, planned = [], icon: Icon } = tab
  return (
    <div className="stack">
      <section className="glow soon">
        <div className="soon__in">
          <div>
            <p className="soon__tab"><Icon aria-hidden="true" /> {label}</p>
            <h1>Em desenvolvimento</h1>
            <p className="soon__text">{text}</p>
            <Pill to="/app/componentes">Ver os componentes</Pill>
          </div>
          {/* página sendo desenhada: blocos que se completam em sequência */}
          <div className="soon__draft" aria-hidden="true">
            <i className="d-nav" /><i className="d-title" /><i className="d-line" /><i className="d-btn" />
            <i className="d-img" /><i className="d-c1" /><i className="d-c2" /><i className="d-c3" />
          </div>
        </div>
      </section>
      {planned.length > 0 && (
        <>
          <h2 className="stack__title">O que está previsto</h2>
          <ul className="unlocks unlocks--plan">{planned.map(p => <li key={p}><h3>{p}</h3></li>)}</ul>
        </>
      )}
    </div>
  )
}
