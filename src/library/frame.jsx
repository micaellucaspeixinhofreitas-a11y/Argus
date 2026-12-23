import { createRoot } from 'react-dom/client'
import { originals } from './originals/entradas.js'

// Página isolada onde roda o exemplo original do autor. O nome vem do atributo data-slug, colocado por LivePreview.jsx.
const css = import.meta.glob('./originals/*/estilo.css')
const root = document.documentElement
const entry = originals[root.dataset.slug]

if (entry) {
  root.classList.toggle('dark', entry.dark)
  // os exemplos do Fancy contam com um quadro de altura fixa, como no site do autor
  const box = entry.page && entry.lib !== 'fancy' ? undefined : entry.lib === 'fancy' ? 'previa-quadro' : 'previa-centro'
  Promise.all([entry.load(), css[`./originals/${entry.lib}/estilo.css`]()]).then(([m]) => {
    const Demo = m.default || Object.values(m).find(v => typeof v === 'function')
    createRoot(document.getElementById('root')).render(<div className={box}><Demo /></div>)
  })
}
