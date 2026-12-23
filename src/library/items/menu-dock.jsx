import { useRef } from 'react'

const css = `
.mdk { display: inline-flex; align-items: flex-end; gap: 10px; height: 68px; padding: 10px; border-radius: 22px; background: #ffffff14; border: 1px solid #ffffff26; }
.mdk button { width: 46px; height: 46px; flex: none; border: 0; border-radius: 14px; cursor: pointer; display: grid; place-items: center; color: #fff; background: var(--fundo); transform-origin: bottom; transform: scale(var(--z, 1)); margin-inline: calc((var(--z, 1) - 1) * 23px); transition: transform .18s ease-out, margin .18s ease-out; }
.mdk svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.mdk button:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
@media (prefers-reduced-motion: reduce) { .mdk button { transform: none; margin: 0; } }
`

const padrao = [
  { nome: 'Início', fundo: '#7c3aed', icone: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z' },
  { nome: 'Buscar', fundo: '#0e7490', icone: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-4-4' },
  { nome: 'Favoritos', fundo: '#be185d', icone: 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z' },
  { nome: 'Mensagens', fundo: '#15803d', icone: 'M4 5h16v11H9l-5 4z' },
]

export default function MenuDock({ itens = padrao, onSelect }) {
  const dock = useRef(null)
  const aproximar = e => {
    if (e.pointerType === 'touch') return
    for (const b of dock.current.querySelectorAll('button')) {
      const r = b.getBoundingClientRect()
      const perto = Math.max(0, 1 - Math.abs(e.clientX - (r.left + r.width / 2)) / 110)
      b.style.setProperty('--z', (1 + perto * 0.4).toFixed(3))
    }
  }
  const soltar = () => dock.current.querySelectorAll('button').forEach(b => b.style.removeProperty('--z'))

  return (
    <div className="mdk" ref={dock} onPointerMove={aproximar} onPointerLeave={soltar}>
      <style>{css}</style>
      {itens.map(i => (
        <button key={i.nome} type="button" aria-label={i.nome} title={i.nome} style={{ '--fundo': i.fundo }} onClick={() => onSelect?.(i)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={i.icone} /></svg>
        </button>
      ))}
    </div>
  )
}
