const css = `
.chf { position: relative; overflow: hidden; width: 100%; max-width: 300px; padding: 26px; border-radius: 20px; background: #110e19; border: 1px solid #ffffff1f; color: #f4f2fa; }
.chf::before { content: ''; position: absolute; inset: 0; opacity: .45; transition: opacity .3s; background: radial-gradient(240px circle at var(--x, 85%) var(--y, 0%), var(--luz), transparent 70%); }
.chf:hover::before { opacity: .85; }
.chf > * { position: relative; }
.chf h3 { margin: 0 0 8px; font-size: 20px; line-height: 1.2; font-weight: 600; }
.chf p { margin: 0; font-size: 14.5px; line-height: 1.55; color: #bdb7cd; }
`

export default function CardHolofote({
  titulo = 'Entrega em 7 dias',
  texto = 'Passe o mouse: a luz acompanha o cursor por dentro do card.',
  luz = '#6d3bd1',
}) {
  const mover = e => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`)
  }
  return (
    <article className="chf" style={{ '--luz': luz }} onPointerMove={mover}>
      <style>{css}</style>
      <h3>{titulo}</h3>
      <p>{texto}</p>
    </article>
  )
}
