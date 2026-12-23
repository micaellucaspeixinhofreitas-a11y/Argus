// Provedor OpenStreetMap: Nominatim (geocodificação) + Overpass (estabelecimentos).
// Dados reais e gratuitos. Respeita as políticas de uso: identificação no
// User-Agent, cache de geocodificação e consultas em lote.

const UA = 'ArgusProspeccao/1.0 (plataforma de prospeccao geolocalizada)'
const NOMINATIM = 'https://nominatim.openstreetmap.org'
// servidores públicos do Overpass: consultados ao mesmo tempo, vale o primeiro que responder
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter']
// respostas de servidor sobrecarregado: vale tentar de novo depois de uma pausa curta
const BUSY = new Set([429, 502, 503, 504])
const sleep = (ms, signal) => new Promise(resolve => { const t = setTimeout(resolve, ms); signal?.addEventListener('abort', () => { clearTimeout(t); resolve() }) })

export async function fetchJson(url, options = {}, timeoutMs = 20000, outer = null) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  const stop = () => ctrl.abort()
  outer?.addEventListener('abort', stop)
  try {
    const res = await fetch(url, {
      ...options,
      signal: ctrl.signal,
      headers: { 'User-Agent': UA, Accept: 'application/json', ...(options.headers || {}) },
    })
    if (!res.ok) {
      const err = new Error(`Provedor respondeu ${res.status}`)
      err.status = res.status
      throw err
    }
    return await res.json()
  } finally {
    clearTimeout(timer)
    outer?.removeEventListener('abort', stop)
  }
}

export const name = 'osm'

export async function geocode(q, country) {
  const params = new URLSearchParams({ q, format: 'jsonv2', addressdetails: '1', limit: '6', 'accept-language': 'pt-BR' })
  if (country) params.set('countrycodes', country.toLowerCase())
  const rows = await fetchJson(`${NOMINATIM}/search?${params}`)
  return rows.map(r => ({
    display_name: r.display_name,
    lat: Number(r.lat),
    lng: Number(r.lon),
    kind: r.addresstype || r.type,
    bbox: r.boundingbox ? r.boundingbox.map(Number) : null,
  }))
}

const esc = s => String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')

function selector([key, regex, name], segKeyword) {
  const keyword = segKeyword || name
  let sel = regex ? `["${key}"~"^(${regex})$"]` : `["${key}"]`
  sel += keyword ? `["name"~"${esc(keyword)}",i]` : `["name"]`
  return sel
}

// areas: [{lat,lng,radius_m}], segments: resolveSegments(), allBusiness: filtros padrão
export async function searchPlaces({ areas, segments, allBusiness, limit = 2500, deadlineMs = 40000 }) {
  const parts = []
  for (const a of areas) {
    const around = `(around:${Math.round(a.radius_m)},${a.lat.toFixed(6)},${a.lng.toFixed(6)})`
    const groups = segments.length ? segments : [{ filters: allBusiness }]
    for (const seg of groups) {
      const filters = seg.filters || allBusiness
      for (const f of filters) parts.push(`nwr${selector(f, seg.keyword)}${around};`)
    }
  }
  const serverTimeout = Math.max(5, Math.floor(deadlineMs / 1000) - 3)
  const ql = `[out:json][timeout:${serverTimeout}];(${parts.join('')});out center tags ${limit};`
  // todos os servidores ao mesmo tempo: o primeiro que responder vence e os outros são cancelados
  const race = new AbortController()
  const started = Date.now()
  const ask = async endpoint => {
    let data
    // até 3 tentativas por servidor quando ele responde "sobrecarregado", sem passar do prazo total
    for (let attempt = 0; ; attempt++) {
      const left = deadlineMs - (Date.now() - started)
      try {
        data = await fetchJson(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `data=${encodeURIComponent(ql)}`,
        }, left, race.signal)
        break
      } catch (err) {
        const pause = 800 * (attempt + 1) + Math.random() * 400
        if (!BUSY.has(err.status) || attempt >= 2 || race.signal.aborted || left - pause < 4000) throw err
        await sleep(pause, race.signal)
      }
    }
    if (data.remark && /error|timed out|timeout/i.test(data.remark) && !(data.elements || []).length) {
      throw new Error(`OpenStreetMap: ${data.remark.slice(0, 120)}`)
    }
    return data
  }
  try {
    const data = await Promise.any(OVERPASS.map(ask))
    return (data.elements || []).map(normalizePlace).filter(Boolean)
  } catch (err) {
    const reasons = err.errors || [err]
    const busy = reasons.find(e => BUSY.has(e.status))
    if (busy && reasons.every(e => BUSY.has(e.status) || e.name === 'AbortError')) throw new Error(`OpenStreetMap sobrecarregado no momento (erro ${busy.status})`)
    const msg = reasons.map(e => (e.name === 'AbortError' ? 'tempo esgotado' : e.message)).find(m => m && m !== 'tempo esgotado')
    throw new Error(msg || 'OpenStreetMap: tempo esgotado')
  } finally {
    race.abort()
  }
}

const first = (...v) => v.find(x => x && String(x).trim()) || null

function normalizePlace(el) {
  const t = el.tags || {}
  const lat = el.lat ?? el.center?.lat
  const lng = el.lon ?? el.center?.lon
  if (!t.name || lat == null || lng == null) return null
  const street = first(t['addr:street'])
  const address = street
    ? [street, t['addr:housenumber'], t['addr:suburb'] || t['addr:neighbourhood'], t['addr:city'], t['addr:postcode']].filter(Boolean).join(', ')
    : first(t['addr:full'])
  const social = {}
  for (const [k, label] of [['contact:instagram', 'instagram'], ['contact:facebook', 'facebook'], ['contact:whatsapp', 'whatsapp'], ['contact:linkedin', 'linkedin'], ['instagram', 'instagram'], ['facebook', 'facebook']]) {
    if (t[k] && !social[label]) social[label] = t[k]
  }
  const category = first(t.shop && `shop:${t.shop}`, t.amenity && `amenity:${t.amenity}`, t.office && `office:${t.office}`, t.craft && `craft:${t.craft}`, t.healthcare && `healthcare:${t.healthcare}`, t.leisure && `leisure:${t.leisure}`, t.tourism && `tourism:${t.tourism}`)
  return {
    source: 'osm',
    source_id: `${el.type}/${el.id}`,
    name: t.name,
    category,
    tags: t,
    phone: first(t.phone, t['contact:phone'], t['contact:mobile'], t.mobile),
    website: first(t.website, t['contact:website'], t.url),
    email: first(t.email, t['contact:email']),
    address,
    city: first(t['addr:city']),
    opening_hours: first(t.opening_hours),
    social,
    lat: Number(lat),
    lng: Number(lng),
  }
}
