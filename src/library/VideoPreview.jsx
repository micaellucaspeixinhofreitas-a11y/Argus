import { useEffect, useRef } from 'react'

// Cartão dos componentes originais: capa parada, e o vídeo toca com o mouse em cima (no celular, quando está na tela)
export default function VideoPreview({ item }) {
  const ref = useRef(null)

  useEffect(() => {
    const video = ref.current
    const card = video.closest('.lib-card') || video
    const play = () => { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) video.play().catch(() => {}) }
    const stop = () => { video.pause(); video.load() } // load() volta para a capa
    if (matchMedia('(hover: hover)').matches) {
      const on = ['pointerenter', 'focusin']
      const off = ['pointerleave', 'focusout']
      on.forEach(t => card.addEventListener(t, play))
      off.forEach(t => card.addEventListener(t, stop))
      if (card.matches(':hover')) play() // o mouse já estava em cima quando o cartão apareceu
      return () => { on.forEach(t => card.removeEventListener(t, play)); off.forEach(t => card.removeEventListener(t, stop)) }
    }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? play() : video.pause()), { threshold: 0.7 })
    io.observe(video)
    return () => io.disconnect()
  }, [])

  return (
    <video
      ref={ref} className="lib-video" src={`/videos/${item.slug}.mp4`} poster={`/videos/${item.slug}.webp`}
      muted loop playsInline preload="none" aria-label={`Demonstração de ${item.name}`}
    />
  )
}
