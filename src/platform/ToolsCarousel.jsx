import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LuChevronRight } from 'react-icons/lu'
import LiquidDrag from '../components/LiquidDrag/LiquidDrag'

// Carrossel das ferramentas da plataforma: arraste, use as setas da tela ou do teclado
const TOOLS = [
  { title: 'Prospectar', image: '/icons/vazio-mapa.webp', background: '#cdc3f6', color: '#1d1140', imageScale: 1.15, to: '/app/prospectar', text: 'Marque uma área no mapa e encontre as empresas que estão nela.' },
  { title: 'Leads', image: '/icons/vazio-leads.webp', background: '#bcd3f5', color: '#0f1f3d', imageScale: 1.1, to: '/app/leads', text: 'As empresas que você capturou, com contato e etapa da venda.' },
  { title: 'Buscas salvas', image: '/icons/vazio-buscas.webp', background: '#efc9e6', color: '#3a1033', imageScale: 1.1, to: '/app/buscas', text: 'Repita uma prospecção que deu certo sem configurar tudo de novo.' },
  { title: 'Componentes', image: '/icons/codigo.webp', background: '#c3e6e4', color: '#0c2f33', imageScale: 0.95, to: '/app/componentes', text: 'Peças prontas para criar sites, funcionando na tela.' },
]

export default function ToolsCarousel() {
  const [index, setIndex] = useState(0)
  const tool = TOOLS[index]
  return (
    <section className="tools" aria-label="Ferramentas da Argus">
      <div className="tools__stage">
        <LiquidDrag items={TOOLS} onIndexChange={setIndex} fontFamily="Sora, Helvetica Neue, Arial, sans-serif" fontWeight={600} ariaLabel="Ferramentas da Argus" />
      </div>
      <div className="tools__bar">
        <p>{tool.text}</p>
        <Link to={tool.to} viewTransition className="btn btn--primary btn--sm">Abrir {tool.title} <LuChevronRight aria-hidden="true" /></Link>
      </div>
    </section>
  )
}
