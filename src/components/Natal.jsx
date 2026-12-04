import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './Natal.css'

// Tema de fim de ano: liga sozinho de 1º/dez a 6/jan. ?natal=1 força, ?natal=0 desliga.
export function natalOn() {
  try {
    const q = new URLSearchParams(window.location.search).get('natal')
    if (q === '1') return true
    if (q === '0') return false
  } catch { /* sem window */ }
  const d = new Date(), m = d.getMonth(), day = d.getDate()
  return (m === 11) || (m === 0 && day <= 6)
}
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* ---------------- neve em 3 profundidades (canvas fixo atrás do conteúdo) ---------------- */
export function Snow() {
  const ref = useRef(null)
  useEffect(() => {
    if (reduced()) return
    const cv = ref.current, ctx = cv.getContext('2d')
    let w, h, dpr, flakes = [], raf, last = performance.now(), lastY = window.scrollY, wind = 0, gust = 0

    // sprite pré-desenhado: floco macio (mais barato que gradiente por floco)
    const sprite = document.createElement('canvas'); sprite.width = sprite.height = 64
    const s = sprite.getContext('2d'), g = s.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(240,236,255,.75)'); g.addColorStop(1, 'rgba(220,210,255,0)')
    s.fillStyle = g; s.fillRect(0, 0, 64, 64)

    const make = (top) => {
      const z = Math.random() // 0 = longe, 1 = perto
      return { x: Math.random() * w, y: top ? -20 : Math.random() * h, z, r: .8 + z * z * 2.8, vy: 16 + z * 46, ph: Math.random() * 6.28, sw: 8 + z * 22, a: .22 + z * .5 }
    }
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = window.innerWidth; h = window.innerHeight
      cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.round(Math.min(160, (w * h) / 11000))
      flakes = Array.from({ length: n }, () => make(false))
    }
    const onMove = e => { gust += (e.movementX || 0) * 0.6 }
    const frame = now => {
      const dt = Math.min(.05, (now - last) / 1000); last = now
      const sy = window.scrollY, dy = sy - lastY; lastY = sy
      wind += (Math.sin(now / 4200) * 14 + gust - wind) * 0.02; gust *= 0.94
      ctx.clearRect(0, 0, w, h)
      for (const f of flakes) {
        f.ph += dt * (0.6 + f.z)
        f.y += f.vy * dt - dy * (0.15 + f.z * 0.5)      // a rolagem empurra os flocos de perto mais que os de longe
        f.x += (Math.sin(f.ph) * f.sw + wind * (0.4 + f.z)) * dt
        if (f.y > h + 20) Object.assign(f, make(true))
        else if (f.y < -30) { f.y = h + 10 }
        if (f.x > w + 20) f.x = -20; else if (f.x < -20) f.x = w + 20
        const d = f.r * 4
        ctx.globalAlpha = f.a
        ctx.drawImage(sprite, f.x - d / 2, f.y - d / 2, d, d)
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(frame)
    }
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame) } }
    resize(); raf = requestAnimationFrame(frame)
    window.addEventListener('resize', resize); window.addEventListener('pointermove', onMove, { passive: true }); document.addEventListener('visibilitychange', vis)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); window.removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', vis) }
  }, [])
  return <canvas ref={ref} className="natal-snow" aria-hidden="true" />
}

/* ---------------- fio de luzes atravessando o topo ---------------- */
const BULB = ['#ffcf6b', '#ff5d5d', '#7ee0a1', '#b9a4ff', '#ffcf6b', '#7cc8ff']
export function Lights() {
  const [w, setW] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1440))
  useEffect(() => { const r = () => setW(window.innerWidth); window.addEventListener('resize', r); return () => window.removeEventListener('resize', r) }, [])
  const H = 120
  // três trechos de fio caindo entre pontos de fixação
  const spans = w < 700 ? 2 : 3
  const { path, bulbs } = useMemo(() => {
    const seg = w / spans, pts = []
    let d = ''
    for (let i = 0; i < spans; i++) {
      const x0 = i * seg, x1 = x0 + seg, sag = 34 + (i % 2) * 10, y0 = i ? 6 : -4, y1 = i === spans - 1 ? -4 : 6
      const cx = (x0 + x1) / 2, cy = sag * 2 - (y0 + y1) / 2
      d += `${i ? '' : `M${x0},${y0} `}Q${cx},${cy} ${x1},${y1} `
      const per = Math.max(5, Math.round(seg / 78))
      for (let k = 1; k < per; k++) {
        const t = k / per, x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1
        const dx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy)
        pts.push({ x, y, a: (Math.atan2(dy, dx) * 180) / Math.PI })
      }
    }
    return { path: d, bulbs: pts }
  }, [w, spans])
  return (
    <svg className="natal-lights" viewBox={`0 0 ${w} ${H}`} width={w} height={H} aria-hidden="true">
      <defs>
        <radialGradient id="nl-glass" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset=".35" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <filter id="nl-glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="5" /></filter>
      </defs>
      <path d={path} className="natal-lights__wire" />
      <path d={path} className="natal-lights__wire natal-lights__wire--hi" />
      {bulbs.map((b, i) => {
        const c = BULB[i % BULB.length]
        return (
          <g key={i} transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${(b.a * 0.35).toFixed(1)})`} className="natal-bulb" style={{ '--c': c, '--d': `${((i * 0.37) % 2.6).toFixed(2)}s`, '--t': `${(2.2 + (i % 5) * 0.45).toFixed(2)}s` }}>
            <ellipse className="natal-bulb__halo" cx="0" cy="15" rx="9" ry="12" fill={c} filter="url(#nl-glow)" />
            <rect x="-3.2" y="0" width="6.4" height="6" rx="1.2" className="natal-bulb__cap" />
            <path className="natal-bulb__glass" d="M0,5 C6,5 7.5,13 6,18 C5,22.5 2.6,25 0,25 C-2.6,25 -5,22.5 -6,18 C-7.5,13 -6,5 0,5 Z" fill={c} />
            <path d="M0,5 C6,5 7.5,13 6,18 C5,22.5 2.6,25 0,25 C-2.6,25 -5,22.5 -6,18 C-7.5,13 -6,5 0,5 Z" fill="url(#nl-glass)" />
          </g>
        )
      })}
    </svg>
  )
}

/* ---------------- bolas de Natal penduradas, balançando com física ---------------- */
const BALLS = [
  { x: 18, len: 150, r: 34, tone: 'amethyst' },
  { x: 40, len: 92, r: 24, tone: 'gold' },
  { x: 78, len: 190, r: 40, tone: 'wine' },
  { x: 92, len: 70, r: 20, tone: 'silver' },
]
export function Ornaments() {
  const refs = useRef([])
  useEffect(() => {
    const els = refs.current.filter(Boolean)
    if (!els.length || reduced()) return
    const st = els.map((_, i) => ({ a: (i % 2 ? -1 : 1) * 0.12, v: 0 }))
    let raf, last = performance.now(), px = null, pvx = 0
    const move = e => { if (px != null) pvx = e.clientX - px; px = e.clientX
      els.forEach((el, i) => {
        const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, by = r.bottom
        if (Math.abs(e.clientX - cx) < 90 && e.clientY > r.top && e.clientY < by + 40) st[i].v += pvx * 0.0035 / (BALLS[i].len / 120)
      }) }
    const frame = now => {
      const dt = Math.min(.033, (now - last) / 1000); last = now
      els.forEach((el, i) => {
        const s = st[i], L = BALLS[i].len / 100
        const acc = -(9.8 / L) * Math.sin(s.a) - 0.9 * s.v + Math.sin(now / (1600 + i * 370)) * 0.06
        s.v += acc * dt; s.a += s.v * dt
        el.style.transform = `rotate(${(s.a * 57.3).toFixed(2)}deg)`
      })
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    window.addEventListener('pointermove', move, { passive: true })
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', move) }
  }, [])
  return (
    <div className="natal-orn" aria-hidden="true">
      {BALLS.map((b, i) => (
        <div key={i} className={`natal-orn__hang natal-orn--${b.tone}`} style={{ left: `${b.x}%`, '--l': `${b.len}px`, '--r': `${b.r}px`, '--i': i }} ref={el => (refs.current[i] = el)}>
          <i className="natal-orn__string" />
          <span className="natal-orn__cap" />
          <span className="natal-orn__ball"><em /></span>
        </div>
      ))}
    </div>
  )
}

/* ---------------- estrelas cintilando no fundo do hero ---------------- */
const STARS = [[8, 22, 1], [22, 70, .7], [47, 12, .8], [63, 82, 1.1], [86, 30, .9], [93, 66, .6], [35, 40, .5], [74, 52, .55]]
export function Sparkles() {
  return (
    <div className="natal-stars" aria-hidden="true">
      {STARS.map(([x, y, s], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, '--s': s, '--d': `${(i * 0.73) % 3}s` }} />)}
    </div>
  )
}

/* ---------------- neve acumulada na base do hero ---------------- */
export function SnowDrift() {
  return (
    <svg className="natal-drift" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="nd-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f5f3ff" stopOpacity=".16" /><stop offset="1" stopColor="#f5f3ff" stopOpacity="0" /></linearGradient></defs>
      <path d="M0,58 C120,30 210,64 330,46 C450,28 520,60 660,42 C800,24 880,62 1010,44 C1140,26 1250,58 1440,36 L1440,90 L0,90 Z" fill="url(#nd-g)" />
      <path d="M0,58 C120,30 210,64 330,46 C450,28 520,60 660,42 C800,24 880,62 1010,44 C1140,26 1250,58 1440,36" className="natal-drift__edge" />
    </svg>
  )
}

/* ---------------- contagem regressiva + chamada comercial ---------------- */
function target() {
  const now = new Date(), y = now.getFullYear()
  const xmas = new Date(y, 11, 25, 0, 0, 0)
  if (now < xmas) return { at: xmas, label: 'para o Natal' }
  const ny = new Date(now.getMonth() === 0 ? y : y + 1, 0, 1, 0, 0, 0)
  if (now < ny) return { at: ny, label: 'para o Ano-Novo' }
  return null
}
function Digit({ v }) {
  return <span className="natal-cd__num" key={v}>{String(v).padStart(2, '0')}</span>
}
export function Countdown({ user }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  const tg = target()
  const left = tg ? Math.max(0, tg.at - now) : 0
  const parts = [[Math.floor(left / 864e5), 'dias'], [Math.floor(left / 36e5) % 24, 'horas'], [Math.floor(left / 6e4) % 60, 'min'], [Math.floor(left / 1e3) % 60, 'seg']]
  return (
    <section className="natal-cd" aria-label="Contagem para o fim de ano">
      <div className="container">
        <div className="natal-cd__card" data-reveal>
          <div className="natal-cd__copy">
            <p className="eyebrow">Fim de ano na Argus</p>
            <h2>{tg ? <>Enquanto o mercado desacelera, você<br />monta a lista de <span className="grad">janeiro</span>.</> : <>Ano novo, <span className="grad">território novo</span>.</>}</h2>
            <p>Mapeie agora as empresas da sua região e comece o ano sabendo exatamente quem procurar na primeira semana.</p>
            <Link className="btn btn--primary" to={user ? '/app/prospectar' : '/entrar?modo=cadastro'}>Montar minha lista de janeiro</Link>
          </div>
          {tg && (
            <div className="natal-cd__clock" role="timer" aria-live="off">
              <div className="natal-cd__grid">
                {parts.map(([v, l]) => <div className="natal-cd__cell" key={l}><Digit v={v} /><small>{l}</small></div>)}
              </div>
              <p className="natal-cd__lbl">{tg.label}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
