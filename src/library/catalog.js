import { authors, index } from './originals/indice.js'

// Catálogo da biblioteca de componentes.
//
// Para adicionar um componente:
//   1. crie o arquivo em src/library/items/<slug>.jsx (um arquivo só, com o estilo dentro e valores
//      padrão nas props, para a prévia funcionar sem configurar nada);
//   2. acrescente uma linha em "entries" com o mesmo slug.
// A prévia, a página, a busca, os filtros e o botão de copiar aparecem sozinhos.
//
// Só entram aqui componentes próprios ou com licença que permita redistribuir.

export const categories = [
  { id: 'botoes', label: 'Botões' },
  { id: 'menus', label: 'Menus' },
  { id: 'cards', label: 'Cards' },
  { id: 'heros', label: 'Heros' },
  { id: 'galerias', label: 'Galerias' },
  { id: 'textos', label: 'Textos' },
  { id: 'ia', label: 'Inteligência artificial' },
  { id: 'animacoes', label: 'Animações' },
  { id: 'fundos', label: 'Fundos' },
  { id: 'formularios', label: 'Formulários' },
]

export const styles = ['Minimalista', 'Vibrante', 'Luminoso']

// Componentes originais de outros autores ficam em originals/<autor>/, sem mudanças, com a licença junto.
// A ficha de cada um está em originals/indice.js e o exemplo que roda na prévia, em originals/entradas.js.
// O vídeo e a capa estão em public/videos/<slug>.mp4 e .webp.
//
// fill: a prévia ocupa o quadro inteiro (heros e fundos)
// zoom: encolhe a prévia na galeria quando o componente é mais alto que o quadro
const own = [
  { slug: 'fundo-pontos', name: 'Fundo de pontos', category: 'fundos', style: 'Minimalista', fill: true, text: 'Malha de pontos que acende perto do cursor.' },
  { slug: 'botao-borda-viva', name: 'Botão borda viva', category: 'botoes', style: 'Luminoso', text: 'Um feixe de luz percorre a borda sem parar.' },
  { slug: 'card-inclinado', name: 'Card inclinado', category: 'cards', style: 'Vibrante', zoom: 0.72, text: 'Inclina em 3D e reflete luz conforme o mouse.' },
  { slug: 'menu-dock', name: 'Menu dock', category: 'menus', style: 'Vibrante', text: 'Barra de ícones que crescem quando o cursor chega perto.' },
  { slug: 'hero-dividido', name: 'Hero dividido', category: 'heros', style: 'Vibrante', fill: true, text: 'Título forte de um lado, arte em movimento do outro.' },
  { slug: 'texto-embaralhado', name: 'Texto embaralhado', category: 'animacoes', style: 'Minimalista', text: 'As letras se embaralham até formar a frase.' },
  { slug: 'card-holofote', name: 'Card holofote', category: 'cards', style: 'Luminoso', text: 'Uma luz suave segue o cursor por dentro do card.' },
  { slug: 'menu-pilula', name: 'Menu pílula', category: 'menus', style: 'Minimalista', text: 'O marcador desliza até o item escolhido.' },
  { slug: 'fundo-aurora', name: 'Fundo aurora', category: 'fundos', style: 'Luminoso', fill: true, text: 'Manchas de cor que se movem devagar.' },
  { slug: 'botao-tecla', name: 'Botão tecla', category: 'botoes', style: 'Vibrante', text: 'Afunda como uma tecla de verdade ao apertar.' },
  { slug: 'letreiro', name: 'Letreiro', category: 'animacoes', style: 'Vibrante', text: 'Faixa que corre sem fim e pausa ao passar o mouse.' },
  { slug: 'hero-central', name: 'Hero central', category: 'heros', style: 'Luminoso', fill: true, text: 'Abertura clássica: título, texto e botão no centro.' },
  { slug: 'campo-flutuante', name: 'Campo flutuante', category: 'formularios', style: 'Minimalista', text: 'O rótulo sobe quando a pessoa começa a digitar.' },
  { slug: 'texto-revelado', name: 'Texto revelado', category: 'animacoes', style: 'Minimalista', text: 'As palavras sobem uma por uma. Clique para repetir.' },
]

// nome do componente dentro do arquivo: botao-tecla → BotaoTecla
const tagOf = slug => slug.split('-').map(p => p[0].toUpperCase() + p.slice(1)).join('')

const modules = import.meta.glob('./items/*.jsx', { eager: true, import: 'default' })
const sources = import.meta.glob(['./items/*.jsx', './originals/**/*.{ts,tsx,css}'], { query: '?raw', import: 'default' })

// arquivos mostrados na página do componente original, com o crédito no topo do primeiro
function originalFiles({ slug, lib, files, demo, css, url }) {
  const { name, repo } = authors[lib]
  const credit = `// ${name} (licença MIT): ${url || repo + files[0]}\n`
  const list = files.map((path, n) => {
    const load = sources[`./originals/${lib}/${path}`]
    return { name: path, label: path === demo ? 'exemplo.tsx' : path.split('/').pop(), load: n ? load : () => load().then(code => credit + code) }
  })
  if (css) list.splice(1, 0, { name: 'estilo.css', label: 'estilo.css', load: sources[`./originals/css/${slug}.css`] })
  return list
}

const entries = [
  ...index.map(e => ({ ...e, fill: true, original: { author: authors[e.lib].name, url: e.url || authors[e.lib].repo + e.files[0], needs: ['Tailwind CSS', ...(e.needs || [])], install: e.deps?.length ? `npm install ${e.deps.join(' ')}` : '' } })),
  ...own,
]

export const components = entries.map(e => ({
  ...e,
  categoryLabel: categories.find(c => c.id === e.category).label,
  Component: modules[`./items/${e.slug}.jsx`],
  files: e.original ? originalFiles(e) : [{ name: `${tagOf(e.slug)}.jsx`, load: sources[`./items/${e.slug}.jsx`] }],
}))

export const findComponent = slug => components.find(c => c.slug === slug)

const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function filterComponents({ q = '', category = '', style = '' }) {
  const words = plain(q).split(/\s+/).filter(Boolean)
  return components.filter(c => {
    if (category && c.category !== category) return false
    if (style && c.style !== style) return false
    const hay = plain(`${c.name} ${c.text} ${c.categoryLabel} ${c.style} ${c.original?.author || ''}`)
    return words.every(w => hay.includes(w))
  })
}
