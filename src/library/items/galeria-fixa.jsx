const css = `
.gfx { --alto: var(--tela, 100vh); position: relative; background: #07080d; color: #f5f3ee; container-type: inline-size; }
.gfx__abre { position: sticky; top: 0; height: var(--alto); display: grid; place-items: center; padding: 0 6cqw; }
.gfx__abre h2 { margin: 0; max-width: 13em; font-size: clamp(30px, 7cqw, 92px); line-height: 1.04; letter-spacing: -.045em; font-weight: 600; text-align: center; text-wrap: balance; }
.gfx__grade { position: relative; display: grid; grid-template-columns: repeat(3, 1fr); align-items: start; gap: 10px; padding: 10px; background: #07080d; }
.gfx__col { display: grid; gap: 10px; }
.gfx__col img { display: block; width: 100%; height: calc(var(--alto) * .56); object-fit: cover; border-radius: 10px; }
.gfx__col--fixa { position: sticky; top: 10px; height: calc(var(--alto) - 20px); grid-template-rows: repeat(3, minmax(0, 1fr)); }
.gfx__col--fixa img { height: 100%; }
.gfx__fecha { position: relative; overflow: hidden; margin: 0; padding: 9cqw 0 0; background: #07080d; font-size: 21cqw; line-height: .74; letter-spacing: -.06em; font-weight: 700; text-align: center; color: #e9c46a; }
`

// Paisagem desenhada em código, só para a galeria não nascer vazia: troque pelas suas fotos na prop "fotos"
const cena = ([alto, baixo, sol, longe, perto], n) => {
  const x = 90 + (n * 137) % 420
  const y = 150 + (n * 71) % 130
  const morro = (base, onda, giro) => `M0 ${base} C${120 + giro} ${base - onda} ${220 + giro} ${base + onda * 0.5} 340 ${base - onda * 0.4} S${520 - giro} ${base - onda} 600 ${base - onda * 0.3} V640 H0Z`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 640" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="c" x2="0" y2="1"><stop stop-color="${alto}"/><stop offset=".72" stop-color="${baixo}"/></linearGradient><linearGradient id="m" x2="0" y2="1"><stop stop-color="${longe}"/><stop offset="1" stop-color="${perto}"/></linearGradient></defs><rect width="600" height="640" fill="url(#c)"/><circle cx="${x}" cy="${y}" r="${44 + (n * 19) % 40}" fill="${sol}"/><path d="${morro(380, 90, (n * 23) % 70)}" fill="${longe}" opacity=".55"/><path d="${morro(450, 70, (n * 41) % 90)}" fill="url(#m)"/><path d="${morro(540, 50, (n * 59) % 80)}" fill="${perto}"/></svg>`
  return { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, alt: '' }
}

const cores = [
  ['#1d3557', '#f4a261', '#ffe8c2', '#8d5a6b', '#2b2239'],
  ['#8ecae6', '#e8f4f0', '#ffffff', '#5b9a8b', '#1f4d46'],
  ['#3a0f3d', '#e76f51', '#ffd08a', '#7d2e4f', '#250d2b'],
  ['#0b132b', '#3a506b', '#f1faee', '#26405c', '#0a1628'],
  ['#f6bd60', '#f7ede2', '#ffffff', '#d98c5f', '#7a3b2e'],
]
const padrao = Array.from({ length: 13 }, (_, n) => cena(cores[(n * 2 + (n > 7 ? 1 : 0)) % cores.length], n + 1))

// As três primeiras fotos ficam paradas no meio enquanto as outras sobem dos lados.
// Importante: nenhum elemento em volta pode ter "overflow: hidden", senão a coluna do meio não fica parada.
export default function GaleriaFixa({ titulo = 'O meio para. O resto passa.', encerramento = 'galeria', fotos = padrao }) {
  const lados = fotos.slice(3)
  const metade = Math.ceil(lados.length / 2)
  const coluna = lista => lista.map((f, n) => <img key={n} src={f.src} alt={f.alt} />)
  return (
    <section className="gfx">
      <style>{css}</style>
      <div className="gfx__abre"><h2>{titulo}</h2></div>
      <div className="gfx__grade">
        <div className="gfx__col">{coluna(lados.slice(0, metade))}</div>
        <div className="gfx__col gfx__col--fixa">{coluna(fotos.slice(0, 3))}</div>
        <div className="gfx__col">{coluna(lados.slice(metade))}</div>
      </div>
      <p className="gfx__fecha">{encerramento}</p>
    </section>
  )
}
