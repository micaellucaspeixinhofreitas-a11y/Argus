const css = `
.ltr { width: 100%; overflow: hidden; -webkit-mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent); mask-image: linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent); }
.ltr__faixa { display: flex; width: max-content; animation: ltr-anda var(--tempo) linear infinite; }
.ltr:hover .ltr__faixa { animation-play-state: paused; }
.ltr ul { display: flex; margin: 0; padding: 0; list-style: none; }
.ltr li { margin-right: 12px; padding: 12px 20px; border-radius: 12px; background: #1a2e28; color: #a7f3d0; font-weight: 500; font-size: 16px; white-space: nowrap; }
@keyframes ltr-anda { to { transform: translateX(-50%); } }
@media (prefers-reduced-motion: reduce) { .ltr__faixa { animation: none; } }
`

export default function Letreiro({ itens = ['Padarias', 'Estúdios', 'Clínicas', 'Lojas', 'Pousadas', 'Oficinas'], segundos = 22 }) {
  const lista = [...itens, ...itens]
  return (
    <div className="ltr" style={{ '--tempo': `${segundos}s` }}>
      <style>{css}</style>
      <div className="ltr__faixa">
        <ul>{lista.map((t, n) => <li key={n} aria-hidden={n >= itens.length || undefined}>{t}</li>)}</ul>
        <ul aria-hidden="true">{lista.map((t, n) => <li key={n}>{t}</li>)}</ul>
      </div>
    </div>
  )
}
