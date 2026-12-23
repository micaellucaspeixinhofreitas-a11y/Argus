import { useEffect, useRef } from 'react'

const WIDTH = 1100 // largura da "tela de computador" filmada
const HOLD = 1400 // parada no começo e no fim
const SPEED = 0.6 // telas roladas por segundo

// Demonstração que se comporta como um vídeo: rola o componente sozinha, em ciclo, e não aceita clique nem rolagem.
export default function Film({ children }) {
  const frame = useRef(null)
  const page = useRef(null)
  const bar = useRef(null)

  useEffect(() => {
    const box = frame.current
    const el = page.current
    const fit = () => {
      const k = box.clientWidth / WIDTH
      const height = Math.round(box.clientHeight / k)
      el.style.height = `${height}px`
      el.style.transform = `scale(${k})`
      el.style.setProperty('--tela', `${height}px`)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(box)

    // quem pede menos movimento vê uma cena parada do meio da rolagem
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.scrollTop = (el.scrollHeight - el.clientHeight) * 0.5
      bar.current.hidden = true
      return () => ro.disconnect()
    }

    let raf = 0
    let start = 0
    const tick = now => {
      start ||= now
      const max = el.scrollHeight - el.clientHeight
      const run = max / el.clientHeight / SPEED * 1000
      const total = run + HOLD * 2
      const t = (now - start) % total
      const p = Math.min(Math.max((t - HOLD) / run, 0), 1)
      el.scrollTop = max * p
      el.style.opacity = Math.min(1, t / 350, (total - t) / 350)
      bar.current.style.transform = `scaleX(${t / total})`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [])

  return (
    <div ref={frame} className="lib-film" inert>
      <div ref={page} className="lib-film__page">{children}</div>
      <i ref={bar} className="lib-film__bar" />
    </div>
  )
}
