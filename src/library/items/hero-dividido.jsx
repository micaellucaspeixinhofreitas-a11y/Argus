const css = `
.hdv { container-type: inline-size; width: 100%; height: 100%; min-height: 260px; background: #f5d90a; color: #17150a; }
.hdv__grade { display: grid; grid-template-columns: 1.15fr 1fr; height: 100%; min-height: inherit; }
.hdv__texto { padding: clamp(18px, 5cqw, 56px); display: flex; flex-direction: column; justify-content: space-between; gap: 20px; align-items: flex-start; }
.hdv h2 { margin: 0; font-size: clamp(22px, 7.4cqw, 68px); line-height: .98; letter-spacing: -.04em; font-weight: 700; }
.hdv a { padding: 11px 18px; background: #17150a; color: #f5d90a; font-weight: 600; font-size: 14px; text-decoration: none; }
.hdv a:hover { background: #3a3518; }
.hdv a:focus-visible { outline: 2px solid #17150a; outline-offset: 3px; }
.hdv__arte { position: relative; overflow: hidden; background: #17150a; }
.hdv__arte i { position: absolute; left: 50%; top: 50%; width: 74%; aspect-ratio: 1; translate: -50% -50%; border-radius: 50%; background: repeating-radial-gradient(#f5d90a 0 5px, #17150a 6px 12px); animation: hdv-gira 14s linear infinite; }
.hdv__arte i::after { content: ''; position: absolute; left: 50%; top: 0; width: 5px; height: 50%; background: #ff5c39; }
@keyframes hdv-gira { to { rotate: 360deg; } }
@media (prefers-reduced-motion: reduce) { .hdv__arte i { animation: none; } }
`

export default function HeroDividido({ titulo = 'Discos raros, garimpo novo toda sexta', botao = 'Ver os discos', link = '#', arte }) {
  return (
    <section className="hdv">
      <style>{css}</style>
      <div className="hdv__grade">
        <div className="hdv__texto">
          <h2>{titulo}</h2>
          <a href={link} onClick={e => link === '#' && e.preventDefault()}>{botao}</a>
        </div>
        <div className="hdv__arte">{arte || <i aria-hidden="true" />}</div>
      </div>
    </section>
  )
}
