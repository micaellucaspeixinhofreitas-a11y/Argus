const css = `
.hct { position: relative; container-type: inline-size; width: 100%; height: 100%; min-height: 260px; display: grid; place-items: center; text-align: center; padding: 28px 20px; color: #f4f2fa; background: radial-gradient(60% 70% at 50% 0%, #4c1d95 0%, transparent 70%), #0a0811; }
.hct h2 { margin: 0 auto; max-width: 15em; font-size: clamp(24px, 7cqw, 60px); line-height: 1.05; letter-spacing: -.03em; font-weight: 600; text-wrap: balance; }
.hct p { margin: 14px auto 0; max-width: 38em; font-size: clamp(13px, 2.6cqw, 18px); line-height: 1.5; color: #c3bcd6; }
.hct a { display: inline-block; margin-top: 22px; padding: 12px 22px; border-radius: 10px; background: #f4f2fa; color: #0a0811; font-weight: 600; font-size: 14.5px; text-decoration: none; transition: background .2s; }
.hct a:hover { background: #ddd6fe; }
.hct a:focus-visible { outline: 2px solid #c4b5fd; outline-offset: 3px; }
`

export default function HeroCentral({
  titulo = 'Seu estúdio de cerâmica, aberto para o mundo',
  texto = 'Mostre as peças, conte a história e receba encomendas pelo site.',
  botao = 'Ver a coleção',
  link = '#',
}) {
  return (
    <section className="hct">
      <style>{css}</style>
      <div>
        <h2>{titulo}</h2>
        <p>{texto}</p>
        <a href={link} onClick={e => link === '#' && e.preventDefault()}>{botao}</a>
      </div>
    </section>
  )
}
