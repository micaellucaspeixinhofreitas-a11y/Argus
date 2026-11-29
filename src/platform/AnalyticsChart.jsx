import { useEffect, useMemo, useRef, useState } from 'react'
import { fmtInt } from '../lib/api'

// Gráfico no estilo "analytics": abas com o total de cada métrica e a variação, área do período atual
// e linha tracejada do período anterior de mesmo tamanho, com mira e balão ao passar o mouse.
const METRICS = [
  { key: 'leads', label: 'Leads capturados', unit: ['lead', 'leads'] },
  { key: 'found', label: 'Empresas encontradas', unit: ['empresa', 'empresas'] },
  { key: 'runs', label: 'Mapeamentos', unit: ['mapeamento', 'mapeamentos'] },
]
const H = 260, PAD = { l: 40, r: 12, t: 16, b: 28 }

const fmtDay = (d, opts) => new Date(`${d}T12:00:00`).toLocaleDateString('pt-BR', opts)
const cap = t => t.charAt(0).toUpperCase() + t.slice(1)
const niceMax = v => {
  if (v <= 4) return 4
  const p = 10 ** Math.floor(Math.log10(v)); const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p
}
// curva monotônica (não passa abaixo de zero nem cria picos falsos)
function smooth(pts) {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : ''
  const n = pts.length, dx = [], m = [], t = []
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / dx[i] }
  t[0] = m[0]; t[n - 1] = m[n - 2]
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i])
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3
    d += `C${pts[i][0] + h},${pts[i][1] + t[i] * h} ${pts[i + 1][0] - h},${pts[i + 1][1] - t[i + 1] * h} ${pts[i + 1][0]},${pts[i + 1][1]}`
  }
  return d
}

function Delta({ now, before }) {
  if (!before) return <span className="ax-delta is-flat">{now ? 'novo' : '—'}</span>
  const d = Math.round(((now - before) / before) * 100)
  return <span className={`ax-delta ${d > 0 ? 'is-up' : d < 0 ? 'is-down' : 'is-flat'}`}>{d > 0 ? '↑' : d < 0 ? '↓' : ''} {Math.abs(d)}%</span>
}

export default function AnalyticsChart({ series, previous = [], days }) {
  const [metric, setMetric] = useState('leads')
  const [hover, setHover] = useState(null)
  const [w, setW] = useState(720)
  const box = useRef(null)
  useEffect(() => {
    const el = box.current; if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))))
    ro.observe(el); return () => ro.disconnect()
  }, [])

  const m = METRICS.find(x => x.key === metric)
  const totals = useMemo(() => Object.fromEntries(METRICS.map(x => [x.key, {
    now: series.reduce((s, d) => s + (d[x.key] || 0), 0), before: previous.reduce((s, d) => s + (d[x.key] || 0), 0),
  }])), [series, previous])

  const cur = series.map(d => d[metric] || 0)
  const prev = series.map((_, i) => previous[i]?.[metric] || 0)
  const max = niceMax(Math.max(1, ...cur, ...prev))
  const iw = w - PAD.l - PAD.r, ih = H - PAD.t - PAD.b
  const x = i => PAD.l + (series.length <= 1 ? iw / 2 : (i / (series.length - 1)) * iw)
  const y = v => PAD.t + ih - (v / max) * ih
  const curPts = cur.map((v, i) => [x(i), y(v)])
  const prevPts = prev.map((v, i) => [x(i), y(v)])
  const line = smooth(curPts)
  const area = line && `${line}L${x(cur.length - 1)},${PAD.t + ih}L${x(0)},${PAD.t + ih}Z`
  const ticks = [0, max / 2, max]
  const every = Math.max(1, Math.ceil(series.length / (w < 520 ? 3 : 7)))
  const unit = v => m.unit[v === 1 ? 0 : 1]

  const onMove = e => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * w
    const i = Math.round(((px - PAD.l) / iw) * (series.length - 1))
    setHover(Math.min(series.length - 1, Math.max(0, i)))
  }

  return (
    <div className="ax">
      <div className="ax-tabs" role="tablist" aria-label="Métrica do gráfico">
        {METRICS.map(x2 => (
          <button key={x2.key} role="tab" aria-selected={metric === x2.key} className={`ax-tab ${metric === x2.key ? 'is-on' : ''}`} onClick={() => setMetric(x2.key)}>
            <span className="ax-tab__label">{x2.label}</span>
            <span className="ax-tab__row"><strong>{fmtInt(totals[x2.key].now)}</strong><Delta now={totals[x2.key].now} before={totals[x2.key].before} /></span>
          </button>
        ))}
      </div>

      <div className="ax-legend" aria-hidden="true">
        <span><i className="ax-sw ax-sw--cur" />Últimos {days} dias</span>
        <span><i className="ax-sw ax-sw--prev" />{days} dias anteriores</span>
      </div>

      <div className="ax-plot" ref={box} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        <svg width="100%" height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label={`${m.label} por dia nos últimos ${days} dias: ${fmtInt(totals[metric].now)} no total`}>
          <defs>
            <linearGradient id="ax-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8b5cf6" stopOpacity=".38" />
              <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map(t => (
            <g key={t}>
              <line x1={PAD.l} x2={w - PAD.r} y1={y(t)} y2={y(t)} className={t ? 'ax-grid' : 'ax-base'} />
              <text x={PAD.l - 10} y={y(t) + 4} textAnchor="end" className="ax-tick">{fmtInt(t)}</text>
            </g>
          ))}
          {series.map((d, i) => (i % every === 0 || i === series.length - 1) && (i === series.length - 1 || series.length - 1 - i >= every * 0.8) && (
            <text key={d.day} x={x(i)} y={H - 8} textAnchor={i === 0 ? 'start' : i === series.length - 1 ? 'end' : 'middle'} className="ax-tick">{fmtDay(d.day, { day: '2-digit', month: 'short' }).replace('.', '')}</text>
          ))}
          <path d={smooth(prevPts)} className="ax-prev" />
          <g key={`${metric}-${days}`} className="ax-draw">
            <path d={area} fill="url(#ax-fill)" className="ax-area" />
            <path d={line} className="ax-line" pathLength="1" />
          </g>
          {hover != null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={PAD.t + ih} className="ax-cross" />
              <circle cx={x(hover)} cy={y(prev[hover])} r="4" className="ax-dot ax-dot--prev" />
              <circle cx={x(hover)} cy={y(cur[hover])} r="5" className="ax-dot" />
            </g>
          )}
        </svg>
        {hover != null && (
          <div className={`ax-tip ${x(hover) > w * 0.62 ? 'is-left' : ''}`} style={{ left: `${(x(hover) / w) * 100}%` }}>
            <small>{cap(fmtDay(series[hover].day, { weekday: 'long', day: '2-digit', month: 'long' }))}</small>
            <span><i className="ax-sw ax-sw--cur" /><strong>{fmtInt(cur[hover])}</strong> {unit(cur[hover])}</span>
            {previous[hover] && <span className="ax-tip__prev"><i className="ax-sw ax-sw--prev" />{fmtInt(prev[hover])} em {fmtDay(previous[hover].day, { day: '2-digit', month: 'short' }).replace('.', '')}</span>}
          </div>
        )}
      </div>

      <table className="sr-only">
        <caption>{m.label} por dia</caption>
        <thead><tr><th>Dia</th><th>Últimos {days} dias</th><th>Período anterior</th></tr></thead>
        <tbody>{series.map((d, i) => <tr key={d.day}><td>{d.day}</td><td>{cur[i]}</td><td>{prev[i]}</td></tr>)}</tbody>
      </table>
    </div>
  )
}
