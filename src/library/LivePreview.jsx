import { useEffect, useState } from 'react'

let page // previa.html, baixada uma vez só
const loadPage = () => (page ||= fetch('/previa.html').then(r => r.text()).catch(e => { page = null; throw e }))

// Componente original rodando de verdade em uma página isolada: a pessoa rola, clica e usa
export default function LivePreview({ item }) {
  const [html, setHtml] = useState('')

  useEffect(() => {
    let alive = true
    loadPage().then(t => alive && setHtml(t.replace('<html', `<html data-slug="${item.slug}"`))).catch(() => {})
    return () => { alive = false }
  }, [item.slug])

  return <div className="lib-live" style={{ '--zoom': item.zoom || 1 }}><iframe title={`Prévia de ${item.name}`} srcDoc={html || undefined} /></div>
}
