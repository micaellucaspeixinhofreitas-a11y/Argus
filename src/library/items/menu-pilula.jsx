import { useLayoutEffect, useRef, useState } from 'react'

const css = `
.mpl { position: relative; display: inline-flex; max-width: 100%; padding: 5px; border-radius: 999px; background: #17131f; border: 1px solid #ffffff1f; }
.mpl i { position: absolute; top: 5px; bottom: 5px; left: 0; border-radius: 999px; background: #f4f2fa; transition: transform .4s cubic-bezier(.16,1,.3,1), width .4s cubic-bezier(.16,1,.3,1); }
.mpl button { position: relative; border: 0; background: none; cursor: pointer; padding: 11px 17px; border-radius: 999px; font-family: inherit; font-weight: 500; font-size: 14px; line-height: 1; color: #b9b4c9; transition: color .25s; }
.mpl button:hover { color: #fff; }
.mpl button[aria-pressed=true] { color: #0b0912; }
.mpl button:focus-visible { outline: 2px solid #a78bfa; outline-offset: 1px; }
@media (prefers-reduced-motion: reduce) { .mpl i { transition: none; } }
`

const padrao = ['Início', 'Projetos', 'Contato']

export default function MenuPilula({ itens = padrao, onChange }) {
  const [ativo, setAtivo] = useState(0)
  const [pos, setPos] = useState({ x: 0, w: 0 })
  const lista = useRef(null)

  useLayoutEffect(() => {
    const medir = () => {
      const b = lista.current?.querySelectorAll('button')[ativo]
      if (b) setPos(p => (p.x === b.offsetLeft && p.w === b.offsetWidth ? p : { x: b.offsetLeft, w: b.offsetWidth }))
    }
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(lista.current)
    return () => ro.disconnect()
  }, [ativo, itens])

  return (
    <div className="mpl" ref={lista} role="group" aria-label="Menu">
      <style>{css}</style>
      <i aria-hidden="true" style={{ width: pos.w, transform: `translateX(${pos.x}px)` }} />
      {itens.map((item, n) => (
        <button key={item} type="button" aria-pressed={n === ativo} onClick={() => { setAtivo(n); onChange?.(item, n) }}>{item}</button>
      ))}
    </div>
  )
}
