import { useEffect, useRef } from 'react'

const css = `
.fpt { position: relative; width: 100%; height: 100%; min-height: 260px; }
.fpt canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.fpt__conteudo { position: relative; }
`

// Malha de pontos que acende perto do cursor. Sem cursor, a luz descansa no canto direito. Só redesenha quando algo muda.
export default function FundoPontos({ children, espaco = 24, raio = 150, cor = [167, 139, 250] }) {
  const caixa = useRef(null)
  const tela = useRef(null)
  const [r, g, b] = cor

  useEffect(() => {
    const el = caixa.current
    const canvas = tela.current
    const ctx = canvas.getContext('2d')
    const alvo = { x: 0, y: 0, forca: 0.75 }
    const atual = { x: 0, y: 0, forca: 0 }
    let dentro = false
    const calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let largura = 0
    let altura = 0
    let quadro = 0

    const desenhar = () => {
      quadro = 0
      for (const k of ['x', 'y', 'forca']) atual[k] += (alvo[k] - atual[k]) * 0.16
      ctx.clearRect(0, 0, largura, altura)
      for (let y = espaco / 2; y < altura; y += espaco) {
        for (let x = espaco / 2; x < largura; x += espaco) {
          const perto = Math.max(0, 1 - Math.hypot(x - atual.x, y - atual.y) / raio) * atual.forca
          ctx.fillStyle = `rgba(${r},${g},${b},${0.28 + perto * 0.72})`
          ctx.beginPath()
          ctx.arc(x, y, 1.2 + perto * 3.3, 0, 6.283)
          ctx.fill()
        }
      }
      const falta = Math.abs(alvo.x - atual.x) + Math.abs(alvo.y - atual.y) + Math.abs(alvo.forca - atual.forca) * 50
      if (falta > 0.5) pedir()
    }
    const pedir = () => { if (!quadro) quadro = requestAnimationFrame(desenhar) }
    const descansar = () => {
      dentro = false
      Object.assign(alvo, { x: largura * 0.8, y: Math.min(altura * 0.4, 260), forca: 0.75 })
      pedir()
    }
    const medir = () => {
      const escala = Math.min(window.devicePixelRatio || 1, 2)
      largura = el.clientWidth
      altura = el.clientHeight
      canvas.width = largura * escala
      canvas.height = altura * escala
      ctx.setTransform(escala, 0, 0, escala, 0, 0)
      if (dentro) pedir()
      else descansar()
      if (!atual.x) { atual.x = alvo.x; atual.y = alvo.y }
    }
    const mover = e => {
      const q = el.getBoundingClientRect()
      alvo.x = e.clientX - q.left
      alvo.y = e.clientY - q.top
      alvo.forca = 1
      dentro = true
      pedir()
    }

    const ro = new ResizeObserver(medir)
    ro.observe(el)
    if (!calmo) {
      el.addEventListener('pointermove', mover)
      el.addEventListener('pointerleave', descansar)
    }
    return () => {
      ro.disconnect()
      cancelAnimationFrame(quadro)
      el.removeEventListener('pointermove', mover)
      el.removeEventListener('pointerleave', descansar)
    }
  }, [espaco, raio, r, g, b])

  return (
    <div className="fpt" ref={caixa}>
      <style>{css}</style>
      <canvas ref={tela} aria-hidden="true" />
      <div className="fpt__conteudo">{children}</div>
    </div>
  )
}
