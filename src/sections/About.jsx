import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import FadeContent from '../FadeContent'
import { stats as fallbackStats } from '../data'
import { api } from '../lib/api'

// Números do plano pago lidos do servidor (mudam junto com o painel de administração).
// Busca de 100 empresas = 450 créditos; de 20 = 150 (mesma tabela do servidor).
function useStats() {
  const [stats, setStats] = useState(fallbackStats)
  useEffect(() => {
    api('plans').then(({ plans }) => {
      const paid = (plans || []).find(p => p.price_monthly_cents > 0)
      if (!paid?.monthly_credits) return
      const searches = Math.floor(paid.monthly_credits / 450)
      setStats([
        { value: searches, suffix: '', label: `Buscas por mês no plano ${paid.name}` },
        { value: searches * 100, suffix: '', label: `Empresas por mês no plano ${paid.name}` },
        { value: 150, suffix: '', label: 'Créditos por busca de 20 empresas' },
        { value: 0, suffix: '', label: 'Créditos para capturar e exportar' },
      ])
    }).catch(() => {})
  }, [])
  return stats
}

function Counter({ value, suffix }) {
  const ref = useRef(null)
  useEffect(() => {
    const obj = { v: 0 }
    const tween = gsap.to(obj, {
      v: value, duration: 2, ease: 'power3.out',
      scrollTrigger: { trigger: ref.current, start: 'top 90%', once: true },
      onUpdate: () => { if (ref.current) ref.current.textContent = Math.round(obj.v) },
    })
    return () => tween.kill()
  }, [value])
  return <><span ref={ref}>0</span>{suffix}</>
}

export default function About() {
  const stats = useStats()
  const root = useRef(null)
  useEffect(() => {
    const ctx = gsap.context(() => {
      // texto do manifesto acende palavra por palavra conforme o scroll
      gsap.fromTo('.manifesto .w', { opacity: 0.12 }, {
        opacity: 1, stagger: 0.05, ease: 'none',
        scrollTrigger: { trigger: '.manifesto', start: 'top 80%', end: 'bottom 55%', scrub: true },
      })
    }, root)
    return () => ctx.revert()
  }, [])

  const text = 'Na mitologia grega, Argus Panoptes era o gigante de cem olhos que nunca dormia — nada escapava ao seu olhar. A plataforma nasceu dessa ideia: enxergar cada estabelecimento de um território, entender quem tem mais aderência ao que você vende e entregar essas oportunidades nas suas mãos antes da concorrência.'

  return (
    <section className="section about" id="sobre" ref={root}>
      <div className="container">
        <FadeContent effect="mist" duration={1.6} threshold={0.2}>
          <p className="eyebrow">// Por que Argus</p>
        </FadeContent>
        <p className="manifesto">
          {text.split(' ').map((w, i) => <span className="w" key={i}>{w} </span>)}
        </p>

        <div className="stats">
          {stats.map(s => (
            <div className="stat" key={s.label} data-reveal>
              <strong className="stat__value"><Counter value={s.value} suffix={s.suffix} /></strong>
              <span className="stat__label">{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
