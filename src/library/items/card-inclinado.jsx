const css = `
.cin { perspective: 800px; width: 100%; max-width: 230px; }
.cin__corpo { position: relative; overflow: hidden; aspect-ratio: 5 / 6; padding: 20px; border-radius: 20px; display: flex; flex-direction: column; justify-content: space-between; color: #10131c; background: linear-gradient(150deg, #a5f3fc, #c4b5fd 55%, #fda4af); transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition: transform .25s ease-out; }
.cin__corpo::after { content: ''; position: absolute; inset: 0; background: radial-gradient(circle at var(--bx, 20%) var(--by, 0%), #ffffffb8, transparent 45%); mix-blend-mode: soft-light; }
.cin strong { font-size: 26px; line-height: 1.05; letter-spacing: -.02em; }
.cin span { font-size: 14px; font-weight: 500; }
@media (prefers-reduced-motion: reduce) { .cin__corpo { transform: none; } }
`

export default function CardInclinado({ titulo = 'Coleção de verão', detalhe = '24 peças novas', forca = 16 }) {
  const mover = e => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    const s = e.currentTarget.style
    s.setProperty('--ry', `${(x - 0.5) * forca}deg`)
    s.setProperty('--rx', `${(0.5 - y) * forca}deg`)
    s.setProperty('--bx', `${x * 100}%`)
    s.setProperty('--by', `${y * 100}%`)
  }
  const soltar = e => ['--rx', '--ry', '--bx', '--by'].forEach(v => e.currentTarget.style.removeProperty(v))
  return (
    <div className="cin" onPointerMove={mover} onPointerLeave={soltar}>
      <style>{css}</style>
      <div className="cin__corpo">
        <span>{detalhe}</span>
        <strong>{titulo}</strong>
      </div>
    </div>
  )
}
