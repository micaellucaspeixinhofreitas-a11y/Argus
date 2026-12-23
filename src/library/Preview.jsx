import { Component as ReactComponent, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import LivePreview from './LivePreview'
import VideoPreview from './VideoPreview'

// um componente com defeito mostra um aviso só no quadro dele, sem derrubar a página
class Guard extends ReactComponent {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <p className="lib-stage__fail">Esta prévia não abriu.</p> : this.props.children }
}

// Quadro onde o componente roda de verdade. Só liga quando está na tela, para a galeria ficar leve.
export default function Preview({ item, large = false }) {
  const ref = useRef(null)
  const [on, setOn] = useState(false)
  const { Component } = item

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: '160px' })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={ref} className={`lib-stage ${item.fill ? 'is-fill' : ''} ${large ? 'is-large' : ''}`}>
      {on && <Guard>{item.original ? (large ? <LivePreview item={item} /> : <VideoPreview item={item} />) : item.zoom && !large ? <div className="lib-stage__zoom" style={{ zoom: item.zoom }}><Component /></div> : <Component />}</Guard>}
    </div>
  )
}

// Cartão da galeria: prévia + link para a página do componente
export function ComponentCard({ item }) {
  return (
    <article className="lib-card">
      <Preview item={item} />
      <Link className="lib-card__info" to={`/app/componentes/${item.slug}`}>
        <h3>{item.name}</h3>
        <span>{item.categoryLabel}</span>
      </Link>
    </article>
  )
}
