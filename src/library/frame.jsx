import { createRoot } from 'react-dom/client'
import './frame.css'

// Página isolada onde roda um componente original. O nome vem do atributo data-slug, colocado por LivePreview.jsx.
const originals = import.meta.glob('./originals/*.tsx', { import: 'default' })
const load = originals[`./originals/${document.documentElement.dataset.slug}.tsx`]

load?.().then(Component => createRoot(document.getElementById('root')).render(<Component />))
