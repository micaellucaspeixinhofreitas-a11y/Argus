import { useEffect, useRef } from 'react'
import SectionHead from './SectionHead'

// Vídeo de demonstração do produto (sem som, em loop). Só começa a baixar quando chega perto da tela.
export default function Showcase() {
  const ref = useRef(null)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        if (!v.src) v.src = '/argus-demo.mp4'
        if (!reduce) v.play().catch(() => {})
      } else v.pause()
    }, { rootMargin: '200px' })
    io.observe(v)
    return () => io.disconnect()
  }, [])
  return (
    <section className="section showcase" id="demonstracao">
      <div className="container">
        <SectionHead center eyebrow="// Veja funcionando" title={<>Do mapa ao lead <span className="grad">em segundos.</span></>}
          text="Escolha o segmento, marque o território e veja as empresas aparecerem — prontas para virar seus clientes." />
        <div className="showcase__frame" data-reveal>
          <video ref={ref} poster="/argus-demo.jpg" muted loop playsInline preload="none" controls={false} aria-label="Demonstração da plataforma Argus" />
        </div>
      </div>
    </section>
  )
}
