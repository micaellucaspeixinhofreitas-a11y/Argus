import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  LuSearch, LuX, LuTrash2, LuRefreshCw, LuPlay, LuSave, LuCrosshair,
  LuPhone, LuMail, LuMapPin, LuCheck, LuLoader, LuLocateFixed, LuChevronDown, LuClock, LuStore, LuGlobe as LuGlobeIc, LuTarget, LuHistory,
} from 'react-icons/lu'
import { FaInstagram, FaSquareFacebook, FaLinkedin } from 'react-icons/fa6'

const SOCIAL = { instagram: [FaInstagram, h => `https://instagram.com/${h}`], facebook: [FaSquareFacebook, h => `https://facebook.com/${h}`], linkedin: [FaLinkedin, h => `https://linkedin.com/company/${h}`] }
const socialUrl = (k, v) => (/^https?:\/\//i.test(v) ? v : SOCIAL[k][1](String(v).replace(/^@/, '')))
const siteUrl = u => (/^https?:\/\//i.test(u) ? u : `https://${u}`)
import MapView from './MapView'
import CategoryPicker from './CategoryPicker'
import CountUp from '../components/CountUp'
import EmptyState from './EmptyState'
import ProLock from './ProLock'
import { TIERS } from '../lib/tiers'
import { burst } from './fx'

// mensagens que aparecem sobre o mapa enquanto a busca roda
const SCAN_STEPS = ['Varrendo o território…', 'Consultando as fontes de empresas…', 'Removendo duplicadas…', 'Calculando a aderência…', 'Organizando os resultados…']
import { useProspect, storedRunId } from './Platform'
import { useAuth } from '../lib/auth'
import { api, fmtInt } from '../lib/api'
import { COUNTRIES, countryByCode } from '../lib/countries'
import { catLabel } from '../lib/category'




export default function Prospect() {
  const { config, setConfig, result, setResult, meta, pendingRun, setPendingRun } = useProspect()
  const { credits, setCredits, pro, user } = useAuth()
  const [segInput, setSegInput] = useState('')
  const [geo, setGeo] = useState({ q: '', results: [], busy: false, error: '' })
  const [flyTo, setFlyTo] = useState(null)
  const [fitKey, setFitKey] = useState(0)
  const [syncedAreas, setSyncedAreas] = useState(() => JSON.stringify(config.areas))
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState(new Set())
  const [focusId, setFocusId] = useState(null)
  const [openId, setOpenId] = useState(null)
  const [capturing, setCapturing] = useState(false)
  const [scanStep, setScanStep] = useState(0)
  const [savedSearchId, setSavedSearchId] = useState(null)
  const listRef = useRef(null)
  const mapView = useRef(null)
  const [locating, setLocating] = useState(false)
  // aviso de créditos esgotados (só no plano grátis)
  const [lockClosed, setLockClosed] = useState(false)
  // com resultados na tela, o aviso só aparece quando a pessoa tenta buscar de novo
  const [lockForced, setLockForced] = useState(false)
  const outOfCredits = !pro && credits && credits.can_search === false
  const showLock = outOfCredits && !lockClosed && (!result || lockForced)
  const tiers = credits?.tiers || TIERS
  const qty = (tiers.find(t => (config.maxResults || 100) <= t.max) || tiers[tiers.length - 1]).max
  const price = (tiers.find(t => t.max === qty) || {}).cost || 0
  const short = credits && !user?.is_admin ? credits.available < price : false
  // quantidade que o saldo não cobre: escolhe sozinha a maior que cabe
  // (no plano grátis, a menor: o teste é de 2 buscas de 20 empresas)
  useEffect(() => {
    if (!short || user?.is_admin) return
    const fit = pro ? [...tiers].reverse().find(t => t.cost <= credits.available) : tiers.find(t => t.cost <= credits.available)
    if (fit && fit.max !== qty) update({ maxResults: fit.max })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [short, credits?.available])

  // troca a mensagem do radar enquanto a busca roda
  useEffect(() => {
    if (!running) { setScanStep(0); return }
    const t = setInterval(() => setScanStep(n => n + 1), 1800)
    return () => clearInterval(t)
  }, [running])

  useEffect(() => {
    if (!notice || error) return
    const t = setTimeout(() => setNotice(''), 15000)
    return () => clearTimeout(t)
  }, [notice, error])

  const country = countryByCode(config.country)
  const view = useMemo(() => ({ lat: country.lat, lng: country.lng, zoom: country.zoom }), [country])
  const update = patch => setConfig(c => ({ ...c, ...patch }))
  const updateQ = patch => setConfig(c => ({ ...c, qualification: { ...c.qualification, ...patch } }))
  const limits = meta.limits

  // ---------- alvo ----------
  const addSegment = raw => {
    const terms = String(raw).split(',').map(s => s.trim()).filter(Boolean)
    if (!terms.length) return
    setConfig(c => ({ ...c, segments: [...new Set([...c.segments, ...terms])].slice(0, 8) }))
    setSegInput('')
  }

  // ---------- geolocalização ----------
  const searchPlace = async q => {
    const term = (q ?? geo.q).trim()
    if (term.length < 2) return
    setGeo(g => ({ ...g, q: term, busy: true, error: '', results: [] }))
    try {
      const { results } = await api(`geo/search?q=${encodeURIComponent(term)}&country=${config.country}`)
      setGeo(g => ({ ...g, busy: false, results, error: results.length ? '' : 'Nenhum local encontrado neste país.' }))
      if (results[0]) setFlyTo({ ...results[0] })
    } catch (err) {
      setGeo(g => ({ ...g, busy: false, error: err.message }))
    }
  }

  // ---------- território ----------
  // estado/região: marca uma área em cada cidade principal
  const addCities = r => {
    const max = meta.limits?.maxAreas || 10
    const room = Math.max(0, max - config.areas.length)
    const list = r.cities.slice(0, room)
    if (!list.length) { setError(`Você já marcou o máximo de ${max} áreas. Remova alguma para adicionar outras.`); return }
    update({ areas: [...config.areas, ...list.map(c => ({ lat: c.lat, lng: c.lng, radiusKm: Math.max(config.radiusKm, 6), label: c.name }))] })
    setFitKey(k => k + 1)
    setNotice(`${r.region || 'Região'}: ${list.length} área(s) marcada(s) nas maiores cidades (${list.map(c => c.name).join(', ')}).`)
  }

  const addArea = (latlng, label) => {
    setConfig(c => {
      if (c.areas.length >= limits.maxAreas) {
        setNotice(`Limite de ${limits.maxAreas} áreas por operação.`)
        return c
      }
      return { ...c, areas: [...c.areas, { lat: +latlng.lat.toFixed(6), lng: +latlng.lng.toFixed(6), radiusKm: c.radiusKm, label: label || `Área ${c.areas.length + 1}` }] }
    })
  }
  const moveArea = (i, latlng) =>
    setConfig(c => ({ ...c, areas: c.areas.map((a, j) => (j === i ? { ...a, lat: +latlng.lat.toFixed(6), lng: +latlng.lng.toFixed(6) } : a)) }))
  const setAreaRadius = (i, radiusKm) => setConfig(c => ({ ...c, areas: c.areas.map((a, j) => (j === i ? { ...a, radiusKm } : a)) }))
  const removeArea = i => setConfig(c => ({ ...c, areas: c.areas.filter((_, j) => j !== i) }))
  const applyRadiusToAll = () => setConfig(c => ({ ...c, areas: c.areas.map(a => ({ ...a, radiusKm: c.radiusKm })) }))
  const useMyLocation = () => {
    if (!navigator.geolocation) return setError('Seu navegador não permite obter a localização.')
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLocating(false)
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        addArea(p, 'Minha localização')
        setFlyTo({ ...p })
      },
      () => { setLocating(false); setError('Não foi possível obter sua localização. Verifique a permissão do navegador.') },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const sync = () => {
    setSyncedAreas(JSON.stringify(config.areas))
    setFitKey(k => k + 1)
  }
  const synced = syncedAreas === JSON.stringify(config.areas)

  // ---------- mapeamento ----------
  const payload = () => ({
    segments: config.segments,
    country: config.country,
    locality: config.locality,
    radiusKm: config.radiusKm,
    maxResults: config.maxResults || 100,
    areas: config.areas,
    qualification: config.qualification.enabled ? config.qualification : { criteria: [] },
    savedSearchId,
  })

  const keyOf = (areas = config.areas) => JSON.stringify({ ...payload(), areas, savedSearchId: null })

  // depois de recarregar a página, reabre a última busca feita (os resultados ficam no servidor)
  const restored = useRef(false)
  useEffect(() => {
    if (restored.current || result || !user?.id) return
    restored.current = true
    const id = storedRunId(user.id)
    if (!id) return
    api(`mapping/result?run=${id}`)
      .then(data => { if (data?.run?.status === 'done') setResult(r => r || { ...data, configKey: keyOf() }) })
      .catch(() => {})
  }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const run = async () => {
    setError('')
    setNotice('')
    let body = payload()
    const pending = segInput.split(',').map(t => t.trim()).filter(Boolean)
    if (pending.length) {
      const segments = [...new Set([...config.segments, ...pending])].slice(0, 8)
      body = { ...body, segments }
      update({ segments })
      setSegInput('')
    }
    if (!config.areas.length && !config.locality.trim()) {
      // sem área nem localidade: usa o centro do mapa, se estiver aproximado o suficiente
      const v = mapView.current
      if (!v || v.zoom < 11) {
        setError('Defina onde prospectar: informe uma localidade, toque no mapa para marcar uma área ou use sua localização.')
        return
      }
      const area = { lat: +v.lat.toFixed(6), lng: +v.lng.toFixed(6), radiusKm: config.radiusKm, label: 'Centro do mapa' }
      update({ areas: [area] })
      body = { ...body, areas: [area] }
    }
    setRunning(true)
    sync()
    try {
      const data = await api('mapping/run', { method: 'POST', body })
      let areas = body.areas
      if (!areas.length && data.areas?.length) {
        areas = data.areas.map(a => ({ lat: a.lat, lng: a.lng, radiusKm: a.radius_m / 1000, label: a.label }))
        update({ areas })
        setSyncedAreas(JSON.stringify(areas))
        setFitKey(k => k + 1)
      }
      setResult({ ...data, configKey: keyOf(areas) })
      if (data.credits) setCredits(data.credits)
      setSelected(new Set())
      // empresas que já são seus leads ficam na aba Capturadas; a lista abre nas novas
      setFilter(data.coverage?.alreadyLeads && data.coverage?.fresh ? 'open' : 'all')
      const failed = Object.keys(data.sourceErrors || {}).filter(k => k !== 'osm')
      if (!data.run.total && failed.length) {
        setError(`A fonte de empresas (${failed.join(', ')}) não respondeu: ${Object.values(data.sourceErrors).find(Boolean)}. Tente novamente em instantes.`)
      } else {
        if (data.run.total) {
          const cv = data.coverage || {}
          const parts = [`${fmtInt(cv.fresh ?? data.run.total)} empresa(s) nova(s) mapeada(s)`]
          if (data.region) parts.unshift(`${data.region.name} é uma região grande: a busca foi feita nas maiores cidades (${data.region.cities.join(', ')})`)
          if (cv.alreadyLeads) parts.push(`${fmtInt(cv.alreadyLeads)} você já tinha recebido antes (vêm junto, sem custo)`)
          parts.push(data.charged ? `${fmtInt(data.charged)} créditos usados` : 'nenhum crédito usado')
          if (cv.requested && cv.fresh < cv.requested) {
            parts.push(`você pediu ${fmtInt(cv.requested)}, mas a área marcada só tem ${fmtInt(cv.fresh)} empresa(s) nova(s) desse tipo — aumente o raio, adicione áreas ou mude o segmento para encontrar mais`)
          }
          setNotice(parts.join(' · ') + '.')
        }
        else if (data.hint) {
          const km = (data.hint.distance_m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })
          setError(`Nenhuma empresa de "${data.hint.segment}" num raio de ${data.hint.radius_km} km desta área. A mais próxima fica a ${km} km${data.hint.city ? `, em ${data.hint.city}` : ''}. Aumente o raio, mova a área ou pesquise outra cidade.`)
          setFlyTo({ lat: data.hint.lat, lng: data.hint.lng })
        } else setNotice('Nenhuma empresa encontrada nesta área. Tente aumentar o raio, mudar o segmento ou marcar outra região.')
      }
      setTimeout(() => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
    } catch (err) {
      setError(err.message)
      if (!pro && (err.code === 'DAILY_LIMIT' || err.code === 'NO_CREDITS') && credits && !credits.can_search) { setLockClosed(false); setLockForced(true) }
    } finally {
      setRunning(false)
      setSavedSearchId(null)
    }
  }

  // execução vinda de "Buscas salvas"
  useEffect(() => {
    if (!pendingRun) return
    setSavedSearchId(pendingRun.savedSearchId)
    setPendingRun(null)
    setSyncedAreas('')
    setTimeout(() => document.getElementById('run-btn')?.click(), 50)
  }, [pendingRun, setPendingRun])

  const saveSearch = async () => {
    setError('')
    const name = window.prompt('Nome da busca:', [config.segments.join(', ') || 'Todos os segmentos', config.locality].filter(Boolean).join(' — '))
    if (name === null) return
    try {
      await api('searches', { method: 'POST', body: { name, config: payload() } })
      setNotice('Busca salva. Você pode recuperá-la em "Buscas salvas".')
    } catch (err) {
      setError(err.message)
    }
  }

  // ---------- resultados ----------
  const results = result?.results || []
  const stale = result && result.configKey && result.configKey !== keyOf()
  const visible = useMemo(() => {
    if (filter === 'fit') return results.filter(r => r.high_fit)
    if (filter === 'noweb') return results.filter(r => !r.has_website)
    if (filter === 'open') return results.filter(r => !r.captured && !r.seen_before)
    if (filter === 'captured') return results.filter(r => r.captured)
    return results
  }, [results, filter])

  const toggle = id => setSelected(s => {
    const n = new Set(s)
    n.has(id) ? n.delete(id) : n.add(id)
    return n
  })
  const selectVisible = () => setSelected(new Set(visible.filter(r => !r.captured).map(r => r.id)))

  const capture = async ids => {
    const fresh = ids.filter(id => !results.find(r => r.id === id)?.captured)
    if (!fresh.length) return
    setCapturing(true)
    setError('')
    try {
      const data = await api('leads/capture', { method: 'POST', body: { runId: result.run.id, companyIds: fresh } })
      setCredits(data.credits)
      const refreshed = await api(`mapping/result?run=${result.run.id}`)
      setResult(r => ({ ...r, ...refreshed }))
      setSelected(new Set())
      if (data.captured) {
        const b = document.querySelector('.results__bar')?.getBoundingClientRect()
        burst(b ? b.right - 90 : undefined, b ? b.top + 20 : undefined, 22)
      }
      setNotice(
        `${fmtInt(data.captured)} empresa(s) salva(s) nos seus leads` +
          (data.already_captured ? ` · ${data.already_captured} já eram seus` : '')
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setCapturing(false)
    }
  }

  const freshSelected = [...selected].filter(id => !results.find(r => r.id === id)?.captured)

  return (
    <div className={`pros ${showLock ? 'is-locked' : ''}`}>
      {showLock && <ProLock daily={credits.available >= (tiers[0]?.cost || 150)} onClose={() => { setLockClosed(true); setLockForced(false) }} />}
      {/* ===== painel de configuração ===== */}
      <aside className="pros__panel">
        <section className="step card">
          <header className="step__head"><img className="step__icon" src="/icons/lupa.webp" alt="" width="40" height="40" /> <h2>Defina o alvo</h2><span className="step__n">01</span></header>
          <div className="field">
            <span>Segmentos <em>(opcional)</em></span>
            <div className="chips-input">
              {config.segments.map(s => (
                <span key={s} className="chip is-on">
                  {s}
                  <button aria-label={`Remover ${s}`} onClick={() => update({ segments: config.segments.filter(x => x !== s) })}><LuX /></button>
                </span>
              ))}
              <input
                list="segment-list"
                value={segInput}
                placeholder={config.segments.length ? 'Adicionar outro…' : 'Ex.: clínicas, academias, pizzaria'}
                onChange={e => setSegInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addSegment(segInput) }
                  if (e.key === 'Backspace' && !segInput && config.segments.length) update({ segments: config.segments.slice(0, -1) })
                }}
                onBlur={() => addSegment(segInput)}
              />
              <datalist id="segment-list">
                {meta.segments.map(s => <option key={s.key} value={s.label} />)}
              </datalist>
            </div>
            <CategoryPicker
              catalog={meta.segments}
              selected={config.segments}
              onToggle={(label, on) => on
                ? update({ segments: config.segments.filter(x => x.toLowerCase() !== label.toLowerCase()) })
                : addSegment(label)}
            />
            <small className="hint">Vazio = todo tipo de comércio da região. Aceita as categorias da lista e qualquer palavra-chave (ex.: "sushi", "chaveiro 24h").</small>
          </div>
          <div className="row2">
            <label className="field">
              <span>País</span>
              <select value={config.country} onChange={e => update({ country: e.target.value })}>
                {COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Localidade <em>(opcional)</em></span>
              <input
                value={config.locality}
                onChange={e => update({ locality: e.target.value })}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); searchPlace(config.locality) } }}
                placeholder="Cidade, bairro ou estado"
              />
            </label>
          </div>
          <div className="field">
            <span>Quantidade de empresas: <strong>até {qty}</strong> · <strong>até {fmtInt(price)} créditos</strong></span>
            <div className="qty qty--tiers">
              {tiers.map(t => (
                <button key={t.max} type="button" className={`chip chip--tier ${qty === t.max ? 'is-on' : ''}`} onClick={() => update({ maxResults: t.max })}
                  disabled={credits && !user?.is_admin ? credits.available < t.cost && qty !== t.max : false} title={`Até ${t.max} empresas por até ${fmtInt(t.cost)} créditos`}>
                  <b>{t.max}</b><small>{fmtInt(t.cost)} cr</small>
                </button>
              ))}
            </div>
            <small className="hint">
              Máximo de 100 empresas por busca. Você paga só pelas empresas novas que vierem (proporcional à tabela) — empresas que você já recebeu antes vêm junto sem custo, e se não vier nenhuma nova, não paga nada. Capturar os leads é grátis.
              {credits && <> Você tem <strong>{fmtInt(credits.available)}</strong> créditos.</>}
            </small>
          </div>
          {config.locality.trim().length > 1 && (
            <div className="btn-row">
              <button className="btn-mini" onClick={() => searchPlace(config.locality)}><LuLocateFixed /> Localizar no mapa</button>
              {config.areas.length > 0 && (
                <button className="btn-mini" onClick={() => { update({ areas: [] }); setNotice('Áreas removidas. A busca vai usar a localidade informada.') }}>
                  Usar só a localidade
                </button>
              )}
            </div>
          )}
          {config.locality.trim().length > 1 && config.areas.length > 0 && (
            <small className="hint">Você tem {config.areas.length} área(s) marcada(s) no mapa — elas têm prioridade sobre a localidade.</small>
          )}
        </section>

        <section className="step card">
          <header className="step__head">
            <img className="step__icon" src="/icons/escudo.webp" alt="" width="40" height="40" /> <h2>Qualificação</h2><span className="step__n">02</span>
            <label className="switch">
              <input type="checkbox" checked={config.qualification.enabled} onChange={e => updateQ({ enabled: e.target.checked })} />
              <span aria-hidden="true" /> <small>{config.qualification.enabled ? 'Ativa' : 'Sem filtros'}</small>
            </label>
          </header>
          {config.qualification.enabled ? (
            <>
              <div className="criteria">
                {meta.criteria.map(c => {
                  const on = config.qualification.criteria.includes(c.key)
                  return (
                    <button key={c.key} type="button" className={`chip ${on ? 'is-on' : ''}`} aria-pressed={on}
                      onClick={() => updateQ({ criteria: on ? config.qualification.criteria.filter(k => k !== c.key) : [...config.qualification.criteria, c.key] })}>
                      {on && <LuCheck />} {c.label}
                    </button>
                  )
                })}
              </div>
              <label className="field">
                <span>Aderência mínima para "alta aderência": <strong>{config.qualification.minScore}%</strong></span>
                <input type="range" min="25" max="100" step="25" value={config.qualification.minScore}
                  onChange={e => updateQ({ minScore: Number(e.target.value) })} />
              </label>
              <small className="hint">Cada empresa recebe uma nota pela % de critérios atendidos com os dados encontrados.</small>
            </>
          ) : (
            <p className="hint">Pesquise sem filtros ou ative para destacar as empresas com maior aderência ao que você vende.</p>
          )}
        </section>

        <section className="step card">
          <header className="step__head"><img className="step__icon" src="/icons/pino.webp" alt="" width="40" height="40" /> <h2>Território</h2><span className="step__n">03</span></header>
          <label className="field">
            <span>Raio das novas áreas: <strong>{config.radiusKm.toLocaleString('pt-BR')} km</strong></span>
            <input type="range" min={limits.minRadiusKm} max={limits.maxRadiusKm} step="0.1" value={config.radiusKm}
              onChange={e => update({ radiusKm: Number(e.target.value) })} />
          </label>
          <p className="hint"><LuCrosshair /> Aproxime o mapa na cidade desejada e toque para adicionar uma área. Arraste o número para mover.</p>
          {config.areas.length > 0 && (
            <ul className="areas">
              {config.areas.map((a, i) => (
                <li key={i}>
                  <span className="areas__n">{i + 1}</span>
                  <span className="areas__label" title={`${a.lat}, ${a.lng}`}>{a.label}<small>{a.lat.toFixed(4)}, {a.lng.toFixed(4)}</small></span>
                  <label className="areas__r">
                    <input type="number" min={limits.minRadiusKm} max={limits.maxRadiusKm} step="0.1" value={a.radiusKm}
                      onChange={e => setAreaRadius(i, Math.min(limits.maxRadiusKm, Math.max(limits.minRadiusKm, Number(e.target.value) || limits.minRadiusKm)))} />
                    km
                  </label>
                  <button className="pf-icon-btn" onClick={() => removeArea(i)} aria-label={`Remover área ${i + 1}`}><LuTrash2 /></button>
                </li>
              ))}
            </ul>
          )}
          <div className="btn-row">
            <button className="btn-mini" onClick={useMyLocation} disabled={locating}><LuLocateFixed /> {locating ? 'Localizando…' : 'Usar minha localização'}</button>
            <button className="btn-mini" onClick={sync} disabled={!config.areas.length}><LuRefreshCw /> Sincronizar com o mapa</button>
            {config.areas.length > 1 && <button className="btn-mini" onClick={applyRadiusToAll}>Aplicar raio a todas</button>}
            {config.areas.length > 0 && <button className="btn-mini btn-mini--danger" onClick={() => update({ areas: [] })}><LuTrash2 /> Limpar áreas</button>}
          </div>
        </section>

        <div className="pros__actions">
          <button id="run-btn" className="btn btn--primary btn--block" onClick={run} disabled={running || short}>
            {running ? <><LuLoader className="spin" /> Mapeando oportunidades…</> : <><LuPlay /> Mapear oportunidades · até {fmtInt(price)} créditos</>}
          </button>
          <button className="btn-mini" onClick={saveSearch}><LuSave /> Salvar busca</button>
        </div>
        {short && <p className="hint hint--warn">Créditos insuficientes para {qty} empresas ({fmtInt(price)} créditos; você tem {fmtInt(credits.available)}). Escolha uma quantidade menor{pro ? '' : ' ou assine um plano'}.</p>}
      </aside>
      {(error || notice) && (
        <div className={`toast ${error ? 'toast--error' : ''}`} role={error ? 'alert' : 'status'}>
          <span>{error || notice}</span>
          {!error && <i className="toast__timer" key={notice} aria-hidden="true" />}
          <button onClick={() => { setError(''); setNotice('') }} aria-label="Fechar aviso"><LuX /></button>
        </div>
      )}

      {/* ===== mapa + resultados ===== */}
      <section className="pros__work">
        <div className={`map-wrap card ${running ? 'is-scanning' : ''}`}>
          {running && (
            <div className="scan" aria-hidden="true">
              <div className="scan__sweep" />
              <span className="scan__ring" /><span className="scan__ring" /><span className="scan__ring" />
            </div>
          )}
          {running && <div className="scan__msg" role="status"><LuLoader className="spin" /> <span key={scanStep}>{SCAN_STEPS[scanStep % SCAN_STEPS.length]}</span></div>}
          <form className="map-search" onSubmit={e => { e.preventDefault(); searchPlace() }}>
            <LuSearch aria-hidden="true" />
            <input value={geo.q} onChange={e => setGeo(g => ({ ...g, q: e.target.value }))} placeholder={`Pesquisar cidade, bairro ou endereço em ${country.name}`} aria-label="Pesquisar local" />
            {geo.busy && <LuLoader className="spin" />}
          </form>
          {(geo.results.length > 0 || geo.error) && (
            <ul className="map-results">
              {geo.error && <li className="muted">{geo.error}</li>}
              {geo.results.map((r, i) => (
                <li key={i}>
                  <button onClick={() => setFlyTo({ ...r })}><LuMapPin /> {r.display_name}</button>
                  {r.cities?.length
                    ? <button className="btn-mini" title={`Marca uma área em cada cidade principal: ${r.cities.map(c => c.name).join(', ')}`} onClick={() => { addCities(r); setGeo(g => ({ ...g, results: [] })) }}>+ {r.cities.length} cidades</button>
                    : <button className="btn-mini" onClick={() => { addArea({ lat: r.lat, lng: r.lng }, r.display_name.split(',').slice(0, 2).join(',')); if (r.large) setNotice('Esta região é grande e a área fica no centro dela, que pode ter poucas empresas. Para resultados melhores, pesquise e marque cidades.'); setGeo(g => ({ ...g, results: [] })) }}>+ Área</button>}
                </li>
              ))}
              <li><button className="link" onClick={() => setGeo(g => ({ ...g, results: [], error: '' }))}>Fechar</button></li>
            </ul>
          )}
          <div className="map-badge">
            <strong>{config.areas.length}</strong> área(s) selecionada(s)
            {config.areas.length > 0 && <span className={synced ? 'ok' : 'warn'}>{synced ? 'sincronizadas' : 'não sincronizadas'}</span>}
          </div>
          <MapView
            basemapKey={meta.basemapKey}
            view={view}
            areas={config.areas}
            results={results}
            selectedId={focusId}
            onViewChange={v => { mapView.current = v }}
            onAddArea={latlng => {
              if ((mapView.current?.zoom ?? 0) < 10) {
                setError('Aproxime o mapa (ou pesquise a cidade/bairro) antes de marcar uma área — assim ela fica exatamente onde você quer.')
                return
              }
              addArea(latlng)
            }}
            onMoveArea={moveArea}
            onSelect={id => { setFocusId(id); setOpenId(id); setTimeout(() => document.getElementById(`r-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 380) }}
            fitKey={fitKey}
            flyTo={flyTo}
            addMode
          />
          <div className="map-legend">
            <span><i className="lg lg--fit" /> Alta aderência</span>
            <span><i className="lg lg--noweb" /> Sem website</span>
            <span><i className="lg lg--base" /> Demais</span>
            <span><i className="lg lg--cap" /> Capturado</span>
          </div>
        </div>

        <div ref={listRef} className="radar">
          <p className="eyebrow">// Radar</p>
          <h2 className="radar__title">Radar de <span className="grad">oportunidades</span></h2>
          {stale && <p className="form-notice">Você alterou os critérios. Clique em <strong>Mapear oportunidades</strong> para atualizar os resultados.</p>}
          <div className="radar__cards">
            <button className={`radar-card ${filter === 'all' ? 'is-on' : ''}`} onClick={() => setFilter('all')}>
              <span className="radar-card__ic radar-card__ic--3d"><img src="/icons/pino.webp" alt="" width="40" height="40" /></span><small>Mapeadas</small><strong><CountUp value={result?.run.total ?? 0} /></strong>
            </button>
            <button className={`radar-card radar-card--fit ${filter === 'fit' ? 'is-on' : ''}`} onClick={() => setFilter('fit')}>
              <span className="radar-card__ic radar-card__ic--3d"><img src="/icons/estrela.webp" alt="" width="40" height="40" /></span><small>Alta aderência</small><strong>{result && !result.run.config.qualification.criteria.length ? '—' : <CountUp value={result?.run.high_fit ?? 0} />}</strong>
            </button>
            <button className={`radar-card radar-card--noweb ${filter === 'noweb' ? 'is-on' : ''}`} onClick={() => setFilter('noweb')}>
              <span className="radar-card__ic radar-card__ic--3d"><img src="/icons/nuvem.webp" alt="" width="40" height="40" /></span><small>Sem website</small><strong><CountUp value={result?.run.no_website ?? 0} /></strong>
            </button>
          </div>
          {result && !result.run.config.qualification.criteria.length && (
            <p className="hint">Ative a <strong>Qualificação</strong> para calcular a alta aderência.</p>
          )}
        </div>

        {result ? (
          <div className="results card">
            <div className="results__bar">
              <div className="seg-tabs">
                {[['all', 'Todas'], ['fit', 'Alta aderência'], ['noweb', 'Sem website'], ['open', 'Novas'], ['captured', 'Salvas']].map(([k, l]) => (
                  <button key={k} className={filter === k ? 'is-on' : ''} onClick={() => setFilter(k)}>{l}</button>
                ))}
              </div>
              <div className="results__actions">
                <button className="btn-mini" onClick={selectVisible} disabled={!visible.some(r => !r.captured)}>Selecionar visíveis</button>
                <button className="btn btn--primary btn--sm" disabled={!freshSelected.length || capturing} onClick={() => capture(freshSelected)}>
                  {capturing ? 'Salvando…' : `Salvar ${fmtInt(freshSelected.length)} nos leads`}
                </button>
              </div>
            </div>
            <p className="hint">Toque numa empresa para ver todos os dados e entrar em contato. Salvar guarda a empresa em Leads (para acompanhar, registrar o fechamento e exportar) e não consome créditos.</p>
            {visible.length === 0 ? (
              <p className="muted empty">Nenhuma empresa neste filtro. Tente aumentar o raio, adicionar áreas ou mudar o segmento.</p>
            ) : (
              <ul className="results__list">
                {visible.slice(0, 1000).map((r, i) => (
                  <li key={r.id} id={`r-${r.id}`} style={{ '--i': Math.min(i, 20) }} className={`res ${focusId === r.id ? 'is-focus' : ''} ${r.captured ? 'is-captured' : ''} ${openId === r.id ? 'is-open' : ''}`} onClick={() => { setFocusId(r.id); setOpenId(o => (o === r.id ? null : r.id)) }} role="button" tabIndex={0} aria-expanded={openId === r.id} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget && (e.preventDefault(), setFocusId(r.id), setOpenId(o => (o === r.id ? null : r.id)))}>
                    <input type="checkbox" checked={selected.has(r.id) || r.captured} disabled={r.captured} onChange={() => toggle(r.id)} onClick={e => e.stopPropagation()} aria-label={`Selecionar ${r.name}`} />
                    <div className="res__main">
                      <strong>{r.name}</strong>
                      <small>{catLabel(r.category)}{r.distance_m != null && ` · ${(r.distance_m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km do centro`}</small>
                      <div className="res__flags">
                        {r.seen_before && !r.captured && <span className="flag">Já recebida antes</span>}
                        {r.high_fit && <span className="flag flag--fit">Alta aderência</span>}
                        {r.score != null && <span className="flag">{r.score}% aderência</span>}
                        {!r.has_website && <span className="flag flag--noweb">Sem website</span>}
                        {r.has_phone && !r.phone && <span className="flag"><LuPhone /> telefone</span>}
                        {r.has_email && !r.email && <span className="flag"><LuMail /> e-mail</span>}
                        {r.rating != null && <span className="flag">★ {Number(r.rating).toLocaleString('pt-BR')}{r.user_ratings ? ` (${r.user_ratings})` : ''}</span>}
                      </div>
                      {openId !== r.id && (r.phone || r.website || r.email || r.address) && (
                        <div className="res__contact" onClick={e => e.stopPropagation()}>
                          {r.phone && <a href={`tel:${r.phone}`}><LuPhone /> {r.phone}</a>}
                          {r.website && <a href={r.website.startsWith('http') ? r.website : `https://${r.website}`} target="_blank" rel="noreferrer"><img className="ic3d-sm" src="/icons/corrente.webp" alt="" width="16" height="16" /> site</a>}
                          {r.email && <a href={`mailto:${r.email}`}><LuMail /> {r.email}</a>}
                          {r.address && <span><LuMapPin /> {r.address}</span>}
                        </div>
                      )}
                    </div>
                    {r.captured
                      ? <span className="res__done"><LuCheck /> Salvo</span>
                      : <button className="btn-mini" onClick={e => { e.stopPropagation(); capture([r.id]) }} disabled={capturing}>Salvar</button>}
                    <LuChevronDown className="res__chev" aria-hidden="true" />
                    <div className="res__more" onClick={e => e.stopPropagation()} aria-hidden={openId !== r.id}>
                      {openId === r.id && <LeadDetails r={r} runId={result.run.id} />}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {visible.length > 1000 && <p className="hint">Mostrando 1.000 de {fmtInt(visible.length)}. Use os filtros para refinar.</p>}
            <p className="hint">
              Fontes: {results.some(r => r.source === 'google') && 'Google Maps · '}{results.some(r => r.source === 'tomtom') && 'TomTom · '}© colaboradores do OpenStreetMap.
              Salve as empresas que interessam para guardá-las em <Link to="/app/leads">Leads</Link> e exportar.
            </p>
          </div>
        ) : (
          <EmptyState className="results" art="map" badge="Mapeamentos" title="Nenhum mapeamento ainda"
            text="Defina o alvo, marque áreas no mapa e clique em Mapear oportunidades para a Argus encontrar as empresas da região." />
        )}
      </section>
    </div>
  )
}

// ficha completa da empresa, aberta logo abaixo da linha
const LEAD_STATUS = { novo: 'Novo', contatado: 'Contatado', negociando: 'Negociando', cliente: 'Virou cliente', perdido: 'Perdido' }
const fmtDate = d => (d ? new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/\./g, '') : '—')
const detailCache = new Map()

function Row({ k, children }) {
  return <div className="rd__row"><dt>{k}</dt><dd>{children}</dd></div>
}

function LeadDetails({ r, runId }) {
  const key = `${runId}:${r.id}`
  const [d, setD] = useState(() => detailCache.get(key) || null)
  const [err, setErr] = useState(false)
  useEffect(() => {
    if (detailCache.has(key)) return
    let live = true
    api(`mapping/company?run=${runId}&id=${r.id}`).then(x => { detailCache.set(key, x); live && setD(x) }).catch(() => live && setErr(true))
    return () => { live = false }
  }, [key, runId, r.id])

  const socials = Object.keys(SOCIAL).filter(k => r.social?.[k])
  const km = r.distance_m != null ? `${(r.distance_m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} km do centro da área` : null
  const hours = r.opening_hours ? String(r.opening_hours).split(/\s*[;|]\s*/) : []
  const a = d?.address || {}
  const none = <span className="muted">Não informado</span>

  return (
    <div className="rd">
      <section className="rd__sec">
        <h4><LuPhone /> Contato</h4>
        <dl>
          <Row k="Telefone">{r.phone ? <a href={`tel:${r.phone}`}>{r.phone}</a> : none}</Row>
          {d?.extraPhones?.length > 0 && <Row k="Outros números">{d.extraPhones.map(p => <a key={p} href={`tel:${p}`} className="rd__ln">{p}</a>)}</Row>}
          <Row k="E-mail">{r.email ? <a href={`mailto:${r.email}`}>{r.email}</a> : none}</Row>
          <Row k="Site">{r.website ? <a href={siteUrl(r.website)} target="_blank" rel="noreferrer">{r.website.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')}</a> : <span className="rd__bad">Não tem site</span>}</Row>
          <Row k="Redes sociais">{socials.length ? socials.map(k => { const I = SOCIAL[k][0]; return <a key={k} className="rd__ln rd__soc" href={socialUrl(k, r.social[k])} target="_blank" rel="noreferrer"><I /> {String(r.social[k]).replace(/^https?:\/\/(www\.)?[^/]+\//i, '@').replace(/\/$/, '')}</a> }) : <span className="rd__bad">Nenhuma encontrada</span>}</Row>
        </dl>
      </section>

      <section className="rd__sec">
        <h4><LuMapPin /> Localização</h4>
        <dl>
          <Row k="Endereço">{a.street || r.address || none}{a.unit ? ` · ${a.unit}` : ''}</Row>
          {a.suburb && <Row k="Bairro">{a.suburb}</Row>}
          <Row k="Cidade">{[a.city || r.city, a.state].filter(Boolean).join(' - ') || none}</Row>
          {a.postcode && <Row k="CEP">{a.postcode}</Row>}
          {km && <Row k="Distância">{km}</Row>}
          <Row k="Coordenadas">{r.lat?.toFixed(5)}, {r.lng?.toFixed(5)}</Row>
          <Row k="Mapas"><a className="rd__ln" href={`https://www.google.com/maps/search/?api=1&query=${r.lat},${r.lng}`} target="_blank" rel="noreferrer">Google Maps</a><a className="rd__ln" href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${r.lat},${r.lng}`} target="_blank" rel="noreferrer">Street View</a><a className="rd__ln" href={`https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lng}`} target="_blank" rel="noreferrer">Como chegar</a></Row>
        </dl>
      </section>

      <section className="rd__sec">
        <h4><LuClock /> Funcionamento</h4>
        {hours.length ? <ul className="rd__hours">{hours.map((h, i) => <li key={i}>{h}</li>)}</ul> : <p className="muted rd__p">Horário não informado</p>}
      </section>

      <section className="rd__sec">
        <h4><LuStore /> Sobre o negócio</h4>
        <dl>
          <Row k="Categoria">{catLabel(r.category)}</Row>
          {r.rating != null && <Row k="Avaliação">★ {Number(r.rating).toLocaleString('pt-BR')}{r.user_ratings ? ` · ${fmtInt(r.user_ratings)} avaliações` : ''}</Row>}
          {d?.attrs?.map(x => <Row key={x.label} k={x.label}>{x.value}</Row>)}
          {d?.payments?.length > 0 && <Row k="Pagamento">{d.payments.join(', ')}</Row>}
          {d?.diets?.length > 0 && <Row k="Opções">{d.diets.join(', ')}</Row>}
          {d && !d.attrs.length && !d.payments.length && <p className="muted rd__p">Sem outros detalhes nas fontes.</p>}
        </dl>
      </section>

      <section className="rd__sec">
        <h4><LuGlobeIc /> Presença digital {d && <b className="rd__pct">{d.presenceScore}%</b>}</h4>
        {d ? (
          <>
            <div className="rd__bar"><i style={{ width: `${d.presenceScore}%` }} /></div>
            <ul className="rd__checks">{d.presence.map(p => <li key={p.key} className={p.ok ? 'is-ok' : 'is-no'}>{p.ok ? <LuCheck /> : <LuX />} {p.label}</li>)}</ul>
          </>
        ) : <p className="muted rd__p">{err ? 'Não foi possível carregar.' : 'Carregando…'}</p>}
      </section>

      <section className="rd__sec">
        <h4><LuTarget /> Aderência {r.score != null && <b className="rd__pct">{r.score}%</b>}</h4>
        {d?.criteria?.length ? (
          <ul className="rd__checks">{d.criteria.map(c => <li key={c.label} className={c.ok ? 'is-ok' : 'is-no'}>{c.ok ? <LuCheck /> : <LuX />} {c.label}</li>)}</ul>
        ) : <p className="muted rd__p">{d ? 'Nenhum critério de qualificação nesta busca.' : 'Carregando…'}</p>}
      </section>

      <section className="rd__sec rd__sec--wide">
        <h4><LuHistory /> Histórico</h4>
        <dl className="rd__cols">
          <Row k="Nos seus leads">{d?.history.lead ? `Sim, desde ${fmtDate(d.history.lead.capturedAt)}` : r.captured ? 'Sim' : 'Não'}</Row>
          {d?.history.lead && <Row k="Situação">{LEAD_STATUS[d.history.lead.status] || d.history.lead.status}{d.history.lead.value != null ? ` · ${d.history.lead.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}` : ''}</Row>}
          <Row k="Apareceu em">{d ? `${d.history.times} ${d.history.times === 1 ? 'busca sua' : 'buscas suas'}` : '—'}</Row>
          <Row k="Vista pela 1ª vez">{d ? fmtDate(d.history.firstSeen) : '—'}</Row>
          <Row k="Fonte">{d ? (d.source.url ? <a href={d.source.url} target="_blank" rel="noreferrer">{d.source.name}</a> : d.source.name) : '—'}</Row>
          <Row k="Dados atualizados">{d ? fmtDate(d.source.updatedAt) : '—'}</Row>
        </dl>
      </section>
    </div>
  )
}
