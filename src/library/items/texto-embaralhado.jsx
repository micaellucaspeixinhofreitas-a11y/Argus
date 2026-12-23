import { useCallback, useEffect, useRef, useState } from 'react'

const LETRAS = 'abcdefghijklmnopqrstuvwxyz#%&*+='
const css = `
.tem { border: 0; background: none; padding: 8px; cursor: pointer; color: #f4f2fa; font: 500 clamp(22px, 2.4vw, 32px)/1.2 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: -.02em; }
.tem:focus-visible { outline: 2px solid #a78bfa; outline-offset: 4px; }
`

export default function TextoEmbaralhado({ texto = 'decifrando ideias', velocidade = 34 }) {
  const [visto, setVisto] = useState(texto)
  const timer = useRef(0)

  const tocar = useCallback(() => {
    clearInterval(timer.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setVisto(texto); return }
    let passo = 0
    timer.current = setInterval(() => {
      passo += 0.5
      setVisto([...texto].map((c, i) => (c === ' ' || i < passo ? c : LETRAS[Math.floor(Math.random() * LETRAS.length)])).join(''))
      if (passo >= texto.length) clearInterval(timer.current)
    }, velocidade)
  }, [texto, velocidade])

  useEffect(() => { tocar(); return () => clearInterval(timer.current) }, [tocar])

  return (
    <button type="button" className="tem" onPointerEnter={tocar} onClick={tocar} aria-label={texto}>
      <style>{css}</style>
      <span aria-hidden="true">{visto}</span>
    </button>
  )
}
