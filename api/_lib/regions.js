// Regiões grandes (estado, região, país): o centro geográfico costuma cair em área rural,
// então a busca é feita nas maiores cidades da região.

// estados do Brasil: capital primeiro, depois as maiores cidades [nome, lat, lng]
const BR = {
  AC: ['Acre', [['Rio Branco', -9.9747, -67.81], ['Cruzeiro do Sul', -7.6311, -72.6703]]],
  AL: ['Alagoas', [['Maceió', -9.6658, -35.7353], ['Arapiraca', -9.752, -36.6612]]],
  AP: ['Amapá', [['Macapá', 0.0349, -51.0694], ['Santana', -0.0583, -51.1817]]],
  AM: ['Amazonas', [['Manaus', -3.119, -60.0217], ['Parintins', -2.6283, -56.7358]]],
  BA: ['Bahia', [['Salvador', -12.9777, -38.5016], ['Feira de Santana', -12.2664, -38.9663], ['Vitória da Conquista', -14.8619, -40.8444], ['Camaçari', -12.6996, -38.3263]]],
  CE: ['Ceará', [['Fortaleza', -3.7319, -38.5267], ['Caucaia', -3.7361, -38.6531], ['Juazeiro do Norte', -7.2131, -39.3151], ['Sobral', -3.6861, -40.3497]]],
  DF: ['Distrito Federal', [['Brasília', -15.7939, -47.8828], ['Taguatinga', -15.8333, -48.0564], ['Ceilândia', -15.819, -48.1083]]],
  ES: ['Espírito Santo', [['Vitória', -20.3155, -40.3128], ['Vila Velha', -20.3297, -40.2925], ['Serra', -20.1286, -40.3075], ['Cariacica', -20.2632, -40.4165]]],
  GO: ['Goiás', [['Goiânia', -16.6869, -49.2648], ['Aparecida de Goiânia', -16.8198, -49.2469], ['Anápolis', -16.3281, -48.9534]]],
  MA: ['Maranhão', [['São Luís', -2.5307, -44.3068], ['Imperatriz', -5.5185, -47.4777]]],
  MT: ['Mato Grosso', [['Cuiabá', -15.6014, -56.0979], ['Várzea Grande', -15.6458, -56.1325], ['Rondonópolis', -16.4673, -54.6372]]],
  MS: ['Mato Grosso do Sul', [['Campo Grande', -20.4697, -54.6201], ['Dourados', -22.2231, -54.812]]],
  MG: ['Minas Gerais', [['Belo Horizonte', -19.9167, -43.9345], ['Uberlândia', -18.9186, -48.2772], ['Contagem', -19.9317, -44.0536], ['Juiz de Fora', -21.7642, -43.3496], ['Montes Claros', -16.735, -43.8617]]],
  PA: ['Pará', [['Belém', -1.4558, -48.4902], ['Ananindeua', -1.3656, -48.3722], ['Santarém', -2.4385, -54.6996], ['Marabá', -5.3686, -49.1178]]],
  PB: ['Paraíba', [['João Pessoa', -7.1195, -34.845], ['Campina Grande', -7.2307, -35.8817]]],
  PR: ['Paraná', [['Curitiba', -25.4284, -49.2733], ['Londrina', -23.3045, -51.1696], ['Maringá', -23.4205, -51.9333], ['Ponta Grossa', -25.0945, -50.1633]]],
  PE: ['Pernambuco', [['Recife', -8.0476, -34.877], ['Jaboatão dos Guararapes', -8.1129, -35.0147], ['Olinda', -8.0089, -34.8553], ['Caruaru', -8.2828, -35.9761], ['Petrolina', -9.3891, -40.503]]],
  PI: ['Piauí', [['Teresina', -5.092, -42.8038], ['Parnaíba', -2.9055, -41.7734]]],
  RJ: ['Rio de Janeiro', [['Rio de Janeiro', -22.9068, -43.1729], ['São Gonçalo', -22.8268, -43.0634], ['Duque de Caxias', -22.7856, -43.3117], ['Nova Iguaçu', -22.7592, -43.4511], ['Niterói', -22.8832, -43.1034]]],
  RN: ['Rio Grande do Norte', [['Natal', -5.7945, -35.211], ['Mossoró', -5.1878, -37.3442]]],
  RS: ['Rio Grande do Sul', [['Porto Alegre', -30.0346, -51.2177], ['Caxias do Sul', -29.1678, -51.1794], ['Canoas', -29.9177, -51.1839], ['Pelotas', -31.7654, -52.3376]]],
  RO: ['Rondônia', [['Porto Velho', -8.7612, -63.9004], ['Ji-Paraná', -10.8853, -61.9517]]],
  RR: ['Roraima', [['Boa Vista', 2.8235, -60.6758]]],
  SC: ['Santa Catarina', [['Florianópolis', -27.5954, -48.548], ['Joinville', -26.3045, -48.8487], ['Blumenau', -26.9194, -49.0661], ['São José', -27.6136, -48.6366]]],
  SP: ['São Paulo', [['São Paulo', -23.5505, -46.6333], ['Guarulhos', -23.4538, -46.5333], ['Campinas', -22.9099, -47.0626], ['São Bernardo do Campo', -23.6914, -46.5646], ['Santo André', -23.6639, -46.5383]]],
  SE: ['Sergipe', [['Aracaju', -10.9472, -37.0731], ['Nossa Senhora do Socorro', -10.855, -37.126]]],
  TO: ['Tocantins', [['Palmas', -10.2491, -48.3243], ['Araguaína', -7.1906, -48.2073]]],
}

const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim()
const STATE_BY_NAME = new Map()
for (const [uf, [name]] of Object.entries(BR)) {
  STATE_BY_NAME.set(fold(name), uf)
  STATE_BY_NAME.set(fold(`estado de ${name}`), uf)
  STATE_BY_NAME.set(fold(`estado do ${name}`), uf)
  STATE_BY_NAME.set(fold(`estado da ${name}`), uf)
  STATE_BY_NAME.set(uf.toLowerCase(), uf)
}

// "Minas Gerais", "minas", "MG", "Estado de Minas Gerais" → 'MG'
export function brState(text) {
  const t = fold(text).replace(/ brasil$/, '').replace(/ br$/, '')
  if (STATE_BY_NAME.has(t)) return STATE_BY_NAME.get(t)
  if (t === 'minas') return 'MG'
  return null
}

const BIG_KINDS = /^(state|region|province|country|countrysubdivision|country|state_district|county)$/i
const diagKm = bbox => {
  if (!Array.isArray(bbox) || bbox.length !== 4) return 0
  const [s, n, w, e] = bbox.map(Number)
  const dLat = (n - s) * 111, dLng = (e - w) * 111 * Math.cos(((s + n) / 2) * Math.PI / 180)
  return Math.sqrt(dLat * dLat + dLng * dLng)
}

// lugar grande demais para buscar só no ponto central?
export function isLargePlace(place) {
  if (!place) return false
  if (BIG_KINDS.test(String(place.kind || ''))) return true
  return diagKm(place.bbox) > 80
}

// cidades onde buscar para um estado ou região; null quando não há lista conhecida
export function citiesFor({ query, place, country }) {
  if ((country || 'BR').toUpperCase() === 'BR') {
    const uf = brState(query) || brState(String(place?.display_name || '').split(',')[0])
    if (uf) return { region: BR[uf][0], cities: BR[uf][1].map(([name, lat, lng]) => ({ name, lat, lng })) }
  }
  return null
}

// Fora da lista: pergunta ao OpenStreetMap quais são as maiores cidades dentro da região
export async function citiesFromOsm(place, fetchJson, endpoint = 'https://overpass-api.de/api/interpreter') {
  if (!Array.isArray(place?.bbox)) return null
  const [s, n, w, e] = place.bbox.map(Number)
  const ql = `[out:json][timeout:20];node["place"~"^(city|town)$"]["population"](${s},${w},${n},${e});out tags center 200;`
  const data = await fetchJson(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `data=${encodeURIComponent(ql)}`,
  }, 22000)
  const rows = (data.elements || [])
    .map(el => ({ name: el.tags?.name, lat: el.lat, lng: el.lon, pop: Number(String(el.tags?.population || '').replace(/\D/g, '')) || 0 }))
    .filter(c => c.name && Number.isFinite(c.lat))
    .sort((a, b) => b.pop - a.pop)
    .slice(0, 5)
  return rows.length ? { region: String(place.display_name || '').split(',')[0], cities: rows.map(({ name, lat, lng }) => ({ name, lat, lng })) } : null
}
