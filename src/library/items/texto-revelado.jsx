import { useState } from 'react'

const css = `
.trv { border: 0; background: none; padding: 8px; cursor: pointer; font-family: inherit; color: #f4f2fa; text-align: center; font-weight: 600; font-size: clamp(22px, 2.5vw, 34px); line-height: 1.2; letter-spacing: -.02em; max-width: 13em; }
.trv span { display: inline-block; overflow: hidden; vertical-align: top; margin-right: .24em; padding-bottom: .12em; }
.trv b { display: inline-block; font-weight: inherit; animation: trv-sobe .8s cubic-bezier(.16,1,.3,1) both; animation-delay: calc(var(--n) * 80ms); }
.trv:focus-visible { outline: 2px solid #a78bfa; outline-offset: 4px; }
@keyframes trv-sobe { from { transform: translateY(110%) rotate(8deg); } }
@media (prefers-reduced-motion: reduce) { .trv b { animation: none; } }
`

export default function TextoRevelado({ texto = 'Cada palavra sobe na sua vez' }) {
  const [vez, setVez] = useState(0)
  return (
    <button type="button" className="trv" onClick={() => setVez(v => v + 1)} aria-label={`${texto}. Tocar de novo`}>
      <style>{css}</style>
      {texto.split(' ').map((p, n) => <span key={`${vez}-${n}`} aria-hidden="true"><b style={{ '--n': n }}>{p}</b></span>)}
    </button>
  )
}
