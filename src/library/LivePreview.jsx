import { useEffect, useRef, useState } from 'react'

const WIDTH = 1280 // largura da "tela de computador" mostrada no cartão
const HOLD = 700 // parada no começo e no fim, em milissegundos
const SPEED = 0.55 // telas roladas por segundo

let page // previa.html, baixada uma vez só
const loadPage = () => (page ||= fetch('/previa.html').then(r => r.text()).catch(e => { page = null; throw e }))

// Componente original em uma página isolada.
// Na galeria: parado, e toca como um vídeo com o mouse em cima (no celular, quando está na tela).
// Na página do componente (large): a pessoa rola e usa de verdade.
export default function LivePreview({ item, large = false }) {
  const box = useRef(null)
  const frame = useRef(null)
  const [html, setHtml] = useState('')

  useEffect(() => {
    let alive = true
    loadPage().then(t => alive && setHtml(t.replace('<html', `<html data-slug="${item.slug}"`))).catch(() => {})
    return () => { alive = false }
  }, [item.slug])

  useEffect(() => {
    if (large) return
    const el = box.current
    const fit = () => {
      const k = el.clientWidth / WIDTH
      Object.assign(frame.current.style, { width: `${WIDTH}px`, height: `${el.clientHeight / k}px`, transform: `scale(${k})` })
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)

    let raf = 0
    const stop = () => {
      cancelAnimationFrame(raf)
      raf = 0
      frame.current?.contentWindow?.scrollTo({ top: 0, behavior: 'instant' })
    }
    const play = () => {
      if (raf || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      let start = 0
      const tick = now => {
        start ||= now
        const win = frame.current?.contentWindow
        const max = (win?.document.documentElement.scrollHeight || 0) - (win?.innerHeight || 0)
        if (max > 0) {
          const run = max / win.innerHeight / SPEED * 1000
          const t = (now - start) % (run + HOLD * 2)
          win.scrollTo({ top: max * Math.min(Math.max((t - HOLD) / run, 0), 1), behavior: 'instant' })
        }
        raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }

    const card = el.closest('.lib-card') || el
    if (matchMedia('(hover: hover)').matches) {
      card.addEventListener('pointerenter', play)
      card.addEventListener('pointerleave', stop)
      card.addEventListener('focusin', play)
      card.addEventListener('focusout', stop)
      return () => {
        ro.disconnect(); cancelAnimationFrame(raf)
        card.removeEventListener('pointerenter', play)
        card.removeEventListener('pointerleave', stop)
        card.removeEventListener('focusin', play)
        card.removeEventListener('focusout', stop)
      }
    }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? play() : stop()), { threshold: 0.7 })
    io.observe(el)
    return () => { ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf) }
  }, [large])

  return (
    <div ref={box} className={`lib-live ${large ? 'is-large' : ''}`} inert={!large}>
      <iframe ref={frame} title={`Prévia de ${item.name}`} srcDoc={html || undefined} />
    </div>
  )
}
