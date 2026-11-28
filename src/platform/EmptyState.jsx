// Estados vazios ilustrados da plataforma (leads, buscas salvas e mapeamentos)
const ART = {
  leads: { src: '/icons/vazio-leads.webp', width: 416, height: 365 },
  searches: { src: '/icons/vazio-buscas.webp', width: 449, height: 338 },
  map: { src: '/icons/vazio-mapa.webp', width: 486, height: 389 },
}

export default function EmptyState({ art, badge, title, text, action, className = '' }) {
  const img = ART[art]
  return (
    <div className={`es ${className}`}>
      {img && <img className="es__art" src={img.src} alt="" width={img.width} height={img.height} />}
      <span className="es__badge"><i />{badge}</span>
      <h3 className="es__title">{title}</h3>
      <p className="es__text">{text}</p>
      {action && <div className="es__acts">{action}</div>}
    </div>
  )
}
