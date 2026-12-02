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
export function daysToXmas() {
  const now = new Date(), x = new Date(now.getFullYear(), 11, 25)
  return now < x ? Math.ceil((x - now) / 864e5) : 0
}
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* ---------------- neve em 3 profundidades (canvas fixo atrás do conteúdo) ---------------- */
export function Snow({ density = 1 }) {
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
      const n = Math.round(Math.min(160, (w * h) / 11000) * density)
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
  }, [density])
  return <canvas ref={ref} className="natal-snow" aria-hidden="true" />
}

/* ---------------- guirlanda de pinheiro com luzes ---------------- */
const BULB = ['#ffcf6b', '#ff5d5d', '#7ee0a1', '#b9a4ff', '#ffcf6b', '#7cc8ff']
// gerador aleatório com semente: a guirlanda fica igual a cada render
const rng = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const NEEDLE = ['#123a25', '#1b4d31', '#23603d', '#2f7a4c', '#0e2d1d']

export function Lights({ compact = false, spansMax = 3 }) {
  const box = useRef(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const el = box.current?.parentElement; if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)))
    ro.observe(el); return () => ro.disconnect()
  }, [])
  const H = compact ? 64 : 130
  const spans = w < 700 ? Math.min(2, spansMax) : spansMax
  const g = useMemo(() => {
    if (!w) return null
    const rand = rng(7 + spans), seg = w / spans, bulbs = [], needles = NEEDLE.map(() => ''), cones = [], berries = []
    let d = ''
    const sagBase = compact ? 16 : 34
    for (let i = 0; i < spans; i++) {
      const x0 = i * seg, x1 = x0 + seg, sag = sagBase + (i % 2) * (compact ? 5 : 10), y0 = i ? 6 : -4, y1 = i === spans - 1 ? -4 : 6
      const cx = (x0 + x1) / 2, cy = sag * 2 - (y0 + y1) / 2
      d += `${i ? '' : `M${x0},${y0} `}Q${cx},${cy} ${x1},${y1} `
      const at = t => [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1]
      // agulhas: tufos curtos em volta do fio
      const steps = Math.round(seg / (compact ? 3.2 : 2.6))
      for (let k = 0; k <= steps; k++) {
        const [x, y] = at(k / steps)
        const n = compact ? 3 : 4
        for (let j = 0; j < n; j++) {
          const ang = rand() * Math.PI * 2, len = (compact ? 5 : 8) + rand() * (compact ? 5 : 9)
          const c = Math.floor(rand() * NEEDLE.length)
          needles[c] += `M${x.toFixed(1)},${y.toFixed(1)}l${(Math.cos(ang) * len).toFixed(1)},${(Math.sin(ang) * len * 0.75 + 2).toFixed(1)}`
        }
      }
      // pinhas e frutinhas de azevinho espalhadas
      if (!compact) for (let k = 1; k < 4; k++) { const [x, y] = at(k / 4 + (rand() - .5) * .08); cones.push([x, y + 8, rand() * 40 - 20]) }
      for (let k = 0; k < (compact ? 3 : 6); k++) { const [x, y] = at(rand()); berries.push([x + rand() * 8 - 4, y + rand() * 8 - 2]) }
      const per = Math.max(compact ? 4 : 5, Math.round(seg / (compact ? 64 : 74)))
      for (let k = 1; k < per; k++) {
        const t = k / per, [x, y] = at(t)
        const dx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy)
        bulbs.push({ x, y: y + 3, a: (Math.atan2(dy, dx) * 180) / Math.PI })
      }
    }
    return { d, bulbs, needles, cones, berries }
  }, [w, spans, compact])
  const sc = compact ? 0.72 : 1
  return (
    <span ref={box} className={`natal-lights-box ${compact ? 'is-compact' : ''}`} aria-hidden="true">
      {g && (
        <svg className="natal-lights" viewBox={`0 0 ${w} ${H}`} width={w} height={H}>
          <defs>
            <radialGradient id="nl-glass" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset=".35" stopColor="#fff" stopOpacity="0" /></radialGradient>
            <radialGradient id="nl-berry" cx="35%" cy="30%" r="65%"><stop offset="0" stopColor="#ff8a95" /><stop offset=".5" stopColor="#d1122e" /><stop offset="1" stopColor="#5c0612" /></radialGradient>
            <linearGradient id="nl-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a5a2b" /><stop offset="1" stopColor="#3d2410" /></linearGradient>
            <filter id="nl-glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="5" /></filter>
          </defs>
          <path d={g.d} className="natal-lights__wire" />
          {g.needles.map((nd, i) => <path key={i} d={nd} stroke={NEEDLE[i]} className="natal-lights__needles" />)}
          {g.cones.map(([x, y, r], i) => (
            <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(0)})`}>
              <path d="M0,-2 C6,0 7,9 0,15 C-7,9 -6,0 0,-2Z" fill="url(#nl-cone)" />
              <path d="M-4,3 L4,3 M-5,7 L5,7 M-3.5,11 L3.5,11" stroke="#2a1708" strokeWidth=".9" />
            </g>
          ))}
          {g.berries.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={compact ? 2.3 : 3.2} fill="url(#nl-berry)" /><circle cx={x + (compact ? 3.2 : 4.2)} cy={y + 1.6} r={compact ? 2 : 2.8} fill="url(#nl-berry)" /></g>)}
          {g.bulbs.map((b, i) => {
            const c = BULB[i % BULB.length]
            return (
              <g key={i} transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${(b.a * 0.35).toFixed(1)}) scale(${sc})`} className="natal-bulb" style={{ '--d': `${((i * 0.37) % 2.6).toFixed(2)}s`, '--t': `${(2.2 + (i % 5) * 0.45).toFixed(2)}s` }}>
                <ellipse className="natal-bulb__halo" cx="0" cy="15" rx="10" ry="13" fill={c} filter="url(#nl-glow)" />
                <rect x="-3.2" y="0" width="6.4" height="6" rx="1.2" className="natal-bulb__cap" />
                <path className="natal-bulb__glass" d="M0,5 C6,5 7.5,13 6,18 C5,22.5 2.6,25 0,25 C-2.6,25 -5,22.5 -6,18 C-7.5,13 -6,5 0,5 Z" fill={c} />
                <path d="M0,5 C6,5 7.5,13 6,18 C5,22.5 2.6,25 0,25 C-2.6,25 -5,22.5 -6,18 C-7.5,13 -6,5 0,5 Z" fill="url(#nl-glass)" />
              </g>
            )
          })}
        </svg>
      )}
    </span>
  )
}

/* ---------------- árvore de luzes em espiral, girando em 3D ---------------- */
export function LightTree({ className = '', size = 460, dense = true }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d')
    const dpr = Math.min(window.devicePixelRatio || 1, 2), W = size, H = size * 1.12
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const N = dense ? 230 : 70, turns = dense ? 7 : 4.2, top = H * 0.22, bot = H * 0.96, R = W * 0.36
    const pal = ['#ffd27a', '#ffffff', '#c4b5fd', '#ff7a8a', '#9be7b5', '#ffd27a']
    const dots = Array.from({ length: N }, (_, k) => ({ t: k / (N - 1), c: pal[k % pal.length], tw: Math.random() * 6.28 }))
    let raf, rot = 0, last = performance.now()
    const still = reduced()
    const draw = now => {
      const dt = Math.min(.05, (now - last) / 1000); last = now
      rot += dt * 0.55
      ctx.clearRect(0, 0, W, H)
      // fio da espiral (atrás primeiro)
      const pts = dots.map(p => {
        const y = top + p.t * (bot - top), r = R * (0.04 + p.t * 0.96), a = p.t * turns * Math.PI * 2 + rot
        return { x: W / 2 + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.12, z: Math.sin(a), p }
      })
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(196,181,253,.16)'; ctx.beginPath()
      pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke()
      pts.sort((a, b) => a.z - b.z)
      for (const q of pts) {
        const depth = (q.z + 1) / 2, tw = still ? 1 : 0.65 + 0.35 * Math.sin(now / 380 + q.p.tw)
        const rad = (dense ? 1.2 : 1.6) + depth * (dense ? 2.4 : 2.6)
        ctx.globalAlpha = (0.25 + depth * 0.75) * tw
        const gr = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, rad * 3.4)
        gr.addColorStop(0, q.p.c); gr.addColorStop(.3, q.p.c + 'aa'); gr.addColorStop(1, q.p.c + '00')
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(q.x, q.y, rad * 3.4, 0, 6.283); ctx.fill()
      }
      ctx.globalAlpha = 1
      // estrela no topo
      const sx = W / 2, sy = top - H * 0.035, sr = W * 0.045, pulse = still ? 1 : 1 + Math.sin(now / 520) * 0.08
      const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 4)
      halo.addColorStop(0, 'rgba(255,224,140,.55)'); halo.addColorStop(1, 'rgba(255,224,140,0)')
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(sx, sy, sr * 4, 0, 6.283); ctx.fill()
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(rot * 0.3); ctx.scale(pulse, pulse); ctx.beginPath()
      for (let i = 0; i < 10; i++) { const rr = i % 2 ? sr * 0.42 : sr, a = (i / 10) * Math.PI * 2 - Math.PI / 2; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) }
      ctx.closePath(); ctx.fillStyle = '#ffe08a'; ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 18; ctx.fill(); ctx.restore()
      if (!still) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden && !still) { last = performance.now(); raf = requestAnimationFrame(draw) } }
    document.addEventListener('visibilitychange', vis)
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis) }
  }, [size, dense])
  return <canvas ref={ref} className={`natal-tree ${className}`} style={{ width: size, height: size * 1.12 }} aria-hidden="true" />
}

/* ---------------- raminho de azevinho ---------------- */
export function Holly({ className = '' }) {
  const leaf = 'M0,0 C6,-5 10,-3 14,-8 C14,-3 18,-1 22,-4 C20,1 24,4 28,3 C24,7 25,11 28,14 C22,13 19,16 16,20 C14,15 10,14 6,15 C8,10 5,6 0,0Z'
  return (
    <svg className={`natal-holly ${className}`} viewBox="-34 -30 68 52" aria-hidden="true">
      <defs><linearGradient id="nh-leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3f9a5f" /><stop offset="1" stopColor="#14482a" /></linearGradient>
        <radialGradient id="nh-berry" cx="35%" cy="30%" r="65%"><stop offset="0" stopColor="#ff9aa4" /><stop offset=".5" stopColor="#d1122e" /><stop offset="1" stopColor="#5c0612" /></radialGradient></defs>
      <path d={leaf} fill="url(#nh-leaf)" transform="rotate(-160) translate(2,2)" />
      <path d={leaf} fill="url(#nh-leaf)" transform="rotate(-20) translate(2,2)" />
      <path d={leaf} fill="url(#nh-leaf)" transform="rotate(-95) translate(4,4) scale(.85)" />
      <circle cx="-4" cy="-2" r="5" fill="url(#nh-berry)" /><circle cx="5" cy="-3" r="4.6" fill="url(#nh-berry)" /><circle cx="0" cy="5" r="4.8" fill="url(#nh-berry)" />
    </svg>
  )
}

/* ---------------- neve acumulada em cima dos cards (injetada durante a temporada) ---------------- */
// desenha um monte de neve orgânico do tamanho exato do card: topo em montinhos, base com gotas
function capSvg(W, seed) {
  const r = rng(seed), H = 22, base = 11
  let top = `M0,${base} C4,${base - 5} 10,${base - 7} 16,${base - 7}`, x = 16
  while (x < W - 24) {
    const step = 26 + r() * 46, h = 4 + r() * 5, nx = Math.min(W - 16, x + step)
    top += ` S${(x + nx) / 2 + 6},${base - h - 3} ${nx},${base - h + r() * 2}`
    x = nx
  }
  top += ` S${W - 4},${base - 4} ${W},${base}`
  let bot = '', bx = W
  while (bx > 0) {
    const step = 40 + r() * 70, nx = Math.max(0, bx - step)
    if (r() < 0.45 && bx - nx > 24) {
      const dx = nx + (bx - nx) * (0.3 + r() * 0.4), dw = 3 + r() * 4, dh = 4 + r() * 7
      bot += ` L${dx + dw},${base + 1} C${dx + dw},${base + dh} ${dx - dw},${base + dh} ${dx - dw},${base + 1}`
    }
    bot += ` L${nx},${base + 1 + r() * 1.5}`
    bx = nx
  }
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="nc${seed}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f1eeff"/><stop offset="1" stop-color="#d9d2f5"/></linearGradient></defs><path d="${top} L${W},${base + 1}${bot} Z" fill="url(#nc${seed})"/><path d="${top}" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".9"/></svg>`
}
let capSeed = 11
export function useNatalDecor(on, selector) {
  useEffect(() => {
    document.documentElement.classList.toggle('natal', on)
    if (!on || !selector) return () => document.documentElement.classList.remove('natal')
    const add = root => (root.querySelectorAll ? root.querySelectorAll(selector) : []).forEach(el => {
      if (el.querySelector(':scope > .natal-cap')) return
      const w = Math.round(el.getBoundingClientRect().width) - 24
      if (w < 60) return
      const cap = document.createElement('span'); cap.className = 'natal-cap'; cap.setAttribute('aria-hidden', 'true')
      cap.innerHTML = capSvg(w, capSeed++)
      el.appendChild(cap)
    })
    // espera o layout assentar antes de medir
    const t = setTimeout(() => add(document), 300)
    let pend = null
    const mo = new MutationObserver(ms => {
      if (ms.every(m => [...m.addedNodes].every(n => n.nodeType !== 1 || n.classList?.contains('natal-cap')))) return
      clearTimeout(pend); pend = setTimeout(() => add(document), 250)
    })
    mo.observe(document.body, { childList: true, subtree: true })
    return () => { clearTimeout(t); clearTimeout(pend); mo.disconnect(); document.querySelectorAll('.natal-cap').forEach(c => c.remove()); document.documentElement.classList.remove('natal') }
  }, [on, selector])
}

/* ---------------- bolas de Natal penduradas, balançando com física ---------------- */
const BALLS = [
  { x: 18, len: 150, r: 34, tone: 'amethyst' },
  { x: 78, len: 190, r: 40, tone: 'wine' },
  { x: 92, len: 70, r: 20, tone: 'silver' },
  { x: 8, len: 60, r: 18, tone: 'gold' },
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
          <Holly className="natal-cd__holly" />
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

/* ---------------- cenário de inverno na base do hero ---------------- */
// montanhas, colinas com pinheiros, vilarejo com janelas acesas e fumaça, chão de neve — em camadas com paralaxe
const VW = 1600, VH = 420
function pinePath(x, y, h, r) {
  // pinheiro de 3 andares, levemente irregular
  const w = h * 0.42
  let d = `M${x},${y - h}`
  const tiers = [[0.36, 0.55], [0.66, 0.8], [1, 1]]
  tiers.forEach(([ty, tw]) => {
    const yy = y - h + h * ty, ww = w * tw * (0.92 + r() * 0.16)
    d += ` L${x + ww},${yy} L${x + ww * 0.42},${yy}`
  })
  d += ` L${x + w * 0.1},${y} L${x - w * 0.1},${y}`
  ;[...tiers].reverse().forEach(([ty, tw]) => {
    const yy = y - h + h * ty, ww = w * tw * (0.92 + r() * 0.16)
    d += ` L${x - ww * 0.42},${yy} L${x - ww},${yy}`
  })
  return d + 'Z'
}
function pineSnow(x, y, h) {
  // neve nas pontas de cada andar
  const w = h * 0.42
  return [[0, 0.36, 0.55], [0.3, 0.66, 0.8], [0.6, 1, 1]].map(([t0, ty, tw]) => {
    const yy = y - h + h * ty, ww = w * tw, top = y - h + h * t0
    return `M${x},${top + (t0 ? h * 0.05 : 0)} L${x + ww * 0.55},${yy - h * 0.12} Q${x},${yy - h * 0.2} ${x - ww * 0.55},${yy - h * 0.12}Z`
  }).join('')
}
function ridge(r, base, amp, n) {
  let d = `M0,${VH} L0,${base}`
  for (let i = 1; i <= n; i++) {
    const x = (i / n) * VW, y = base - amp * (0.4 + r() * 0.6) * Math.sin((i / n) * Math.PI * (1.5 + r()))
    d += ` S${x - VW / n / 2},${y - amp * 0.3 * r()} ${x},${y}`
  }
  return d + ` L${VW},${VH} Z`
}

export function WinterScene() {
  const root = useRef(null)
  const g = useMemo(() => {
    const r = rng(42)
    // montanhas ao fundo com picos nevados
    let mt = `M0,${VH} L0,250`, caps = ''
    const peaks = [[90, 150], [260, 205], [420, 120], [600, 190], [760, 140], [930, 210], [1100, 130], [1280, 195], [1460, 150], [1600, 220]]
    let px = 0, py = 250
    peaks.forEach(([x, y]) => {
      const mx = (px + x) / 2, my = Math.max(py, y) + 60 + r() * 30
      mt += ` L${mx},${my} L${x},${y}`
      const s = 26 + r() * 14
      caps += `M${x},${y} L${x + s},${y + s * 0.9} L${x + s * 0.55},${y + s * 0.75} L${x + s * 0.2},${y + s * 1.05} L${x - s * 0.25},${y + s * 0.8} L${x - s * 0.6},${y + s * 1} L${x - s},${y + s * 0.95}Z `
      px = x; py = y
    })
    mt += ` L${VW},${VH}Z`
    const hillBack = ridge(r, 300, 40, 9)
    const hillMid = ridge(r, 335, 30, 7)
    // pinheiros nas colinas (meio), mais escuros e menores ao fundo
    const backPines = [], midPines = []
    for (let x = 10; x < VW; x += 22 + r() * 30) backPines.push([x, 300 + r() * 14, 26 + r() * 22])
    for (let x = 0; x < VW; x += 40 + r() * 70) if (x < 560 || x > 1180) midPines.push([x, 342 + r() * 10, 52 + r() * 40])
    // vilarejo
    const houses = [
      [620, 352, 70, 46, 1], [700, 356, 54, 38, 0], [762, 350, 84, 54, 1], [856, 356, 58, 40, 0], [924, 352, 76, 50, 1], [1010, 357, 52, 36, 0], [1072, 353, 66, 44, 1],
    ].map(([x, y, w, h, chim], i) => ({ x, y, w, h, chim, roof: h * 0.62, win: Array.from({ length: w > 60 ? 3 : 2 }, (_, k) => ({ k, lit: r() > 0.18, d: (r() * 4).toFixed(2) })), i }))
    // pinheiros grandes na frente, nas bordas
    const front = [[40, 420, 190], [130, 424, 140], [1480, 420, 200], [1560, 424, 150], [1390, 426, 120]]
    const sparks = Array.from({ length: 26 }, () => [r() * VW, 392 + r() * 24, (r() * 3).toFixed(2)])
    return { mt, caps, hillBack, hillMid, backPines, midPines, houses, front, sparks }
  }, [])

  // paralaxe: rolagem e mouse movem cada camada em uma velocidade
  useEffect(() => {
    if (reduced()) return
    const el = root.current; if (!el) return
    const layers = [...el.querySelectorAll('[data-depth]')]
    let mx = 0, raf = 0
    const apply = () => {
      raf = 0
      const rect = el.getBoundingClientRect(), vis = Math.max(-1, Math.min(1, rect.top / window.innerHeight))
      layers.forEach(l => { const d = +l.dataset.depth; l.style.transform = `translate3d(${(mx * d * 18).toFixed(1)}px, ${(vis * d * 40).toFixed(1)}px, 0)` })
    }
    const req = () => { if (!raf) raf = requestAnimationFrame(apply) }
    const move = e => { mx = e.clientX / window.innerWidth - 0.5; req() }
    window.addEventListener('scroll', req, { passive: true }); window.addEventListener('pointermove', move, { passive: true }); apply()
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', req); window.removeEventListener('pointermove', move) }
  }, [])

  return (
    <div className="winter" ref={root} aria-hidden="true">
      <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="w-mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#30255a" /><stop offset=".7" stopColor="#120d22" /><stop offset="1" stopColor="#09090b" /></linearGradient>
          <linearGradient id="w-hb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d1735" /><stop offset="1" stopColor="#0d0a18" /></linearGradient>
          <linearGradient id="w-hm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d8d0f2" /><stop offset=".08" stopColor="#7d72a8" /><stop offset=".4" stopColor="#1a1430" /><stop offset="1" stopColor="#0b0914" /></linearGradient>
          <linearGradient id="w-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f4f1ff" /><stop offset=".35" stopColor="#bdb3e6" /><stop offset="1" stopColor="#09090b" /></linearGradient>
          <linearGradient id="w-pine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#0f2c20" /><stop offset=".5" stopColor="#174a31" /><stop offset="1" stopColor="#0a1f16" /></linearGradient>
          <radialGradient id="w-win" cx="50%" cy="50%" r="60%"><stop offset="0" stopColor="#ffe2a0" /><stop offset="1" stopColor="#f59e0b" /></radialGradient>
          <radialGradient id="w-glow" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffc46b" stopOpacity=".55" /><stop offset="1" stopColor="#ffc46b" stopOpacity="0" /></radialGradient>
          <filter id="w-blur"><feGaussianBlur stdDeviation="1.2" /></filter>
        </defs>

        <g data-depth="0.2" className="winter__far">
          <path d={g.mt} fill="url(#w-mt)" opacity=".5" />
          <path d={g.caps} fill="#e6e0fb" opacity=".35" />
        </g>

        <g data-depth="0.4">
          <path d={g.hillBack} fill="url(#w-hb)" />
          {g.backPines.map(([x, y, h], i) => <path key={i} d={pinePath(x, y, h, rng(i + 3))} fill="#122a22" opacity=".85" />)}
        </g>

        <g data-depth="0.6">
          <path d={g.hillMid} fill="url(#w-hm)" />
          {g.midPines.map(([x, y, h], i) => (
            <g key={i}><path d={pinePath(x, y, h, rng(i + 50))} fill="url(#w-pine)" /><path d={pineSnow(x, y, h)} fill="#eae6ff" opacity=".85" /></g>
          ))}
          {/* vilarejo */}
          {g.houses.map(h => (
            <g key={h.i} className="winter__house">
              <ellipse cx={h.x + h.w / 2} cy={h.y - h.h / 2} rx={h.w} ry={h.h} fill="url(#w-glow)" className="winter__aura" style={{ animationDelay: `${h.i * 0.6}s` }} />
              {h.chim ? <rect x={h.x + h.w * 0.68} y={h.y - h.h - h.roof * 0.75} width="9" height={h.roof * 0.6} fill="#2a2236" /> : null}
              <rect x={h.x} y={h.y - h.h} width={h.w} height={h.h} fill="#221a33" />
              <rect x={h.x} y={h.y - h.h} width={h.w} height={h.h} fill="url(#w-hb)" opacity=".5" />
              <path d={`M${h.x - 6},${h.y - h.h + 2} L${h.x + h.w / 2},${h.y - h.h - h.roof} L${h.x + h.w + 6},${h.y - h.h + 2}Z`} fill="#3a1f2e" />
              <path d={`M${h.x - 8},${h.y - h.h + 3} L${h.x + h.w / 2},${h.y - h.h - h.roof - 3} L${h.x + h.w + 8},${h.y - h.h + 3} Q${h.x + h.w * 0.75},${h.y - h.h - 4} ${h.x + h.w * 0.62},${h.y - h.h + 4} Q${h.x + h.w / 2},${h.y - h.h - 2} ${h.x + h.w * 0.3},${h.y - h.h + 5} Q${h.x + h.w * 0.15},${h.y - h.h - 2} ${h.x - 8},${h.y - h.h + 3}Z`} fill="#f2eeff" />
              {h.win.map(w => {
                const ww = 9, gap = (h.w - h.win.length * ww) / (h.win.length + 1), wx = h.x + gap + w.k * (ww + gap)
                return w.lit
                  ? <g key={w.k}><rect x={wx - 3} y={h.y - h.h * 0.72 - 3} width={ww + 6} height={17} fill="#ffb547" opacity=".35" filter="url(#w-blur)" /><rect x={wx} y={h.y - h.h * 0.72} width={ww} height={11} rx="1" fill="url(#w-win)" className="winter__win" style={{ animationDelay: `${w.d}s` }} /></g>
                  : <rect key={w.k} x={wx} y={h.y - h.h * 0.72} width={ww} height={11} rx="1" fill="#120d1c" />
              })}
              <rect x={h.x + h.w / 2 - 6} y={h.y - 16} width="12" height="16" rx="1.5" fill="#160f22" />
              {h.chim ? <g className="winter__smoke" style={{ '--sx': `${h.x + h.w * 0.68 + 4.5}px`, '--sy': `${h.y - h.h - h.roof * 0.75}px` }}>
                {[0, 1, 2, 3].map(k => <circle key={k} cx={h.x + h.w * 0.68 + 4.5} cy={h.y - h.h - h.roof * 0.75 - 4} r={5 + k} style={{ animationDelay: `${k * 1.1 + h.i * 0.4}s` }} />)}
              </g> : null}
            </g>
          ))}
          {/* poste de luz */}
          <g className="winter__lamp">
            <circle cx="1145" cy="296" r="34" fill="url(#w-glow)" className="winter__aura" />
            <rect x="1143" y="298" width="4" height="58" fill="#2a2236" />
            <rect x="1137" y="288" width="16" height="12" rx="2" fill="#ffe2a0" />
            <path d="M1135,289 L1145,281 L1155,289Z" fill="#2a2236" />
          </g>
        </g>

        <g data-depth="0.9">
          <path d={`M0,${VH} L0,392 C220,372 380,398 560,386 C760,372 900,396 1080,384 C1260,372 1420,394 ${VW},380 L${VW},${VH}Z`} fill="url(#w-snow)" />
          {g.sparks.map(([x, y, d], i) => <circle key={i} cx={x} cy={y} r="1.4" fill="#fff" className="winter__spark" style={{ animationDelay: `${d}s` }} />)}
          {g.front.map(([x, y, h], i) => (
            <g key={i}><path d={pinePath(x, y, h, rng(i + 90))} fill="#081a12" /><path d={pineSnow(x, y, h)} fill="#f1eeff" opacity=".9" /></g>
          ))}
        </g>
      </svg>
      <div className="winter__moon" />
    </div>
  )
}
