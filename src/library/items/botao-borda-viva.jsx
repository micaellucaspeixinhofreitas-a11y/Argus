const css = `
.bbv { position: relative; isolation: isolate; overflow: hidden; border: 0; border-radius: 14px; padding: 2px; background: #2b2638; color: #fff; font-family: inherit; font-weight: 600; font-size: 16px; line-height: 1; cursor: pointer; }
.bbv::before { content: ''; position: absolute; z-index: -1; left: 50%; top: 50%; width: 140%; aspect-ratio: 1; translate: -50% -50%; background: conic-gradient(transparent 55%, var(--cor), #fff 92%, transparent); animation: bbv-gira 2.8s linear infinite; }
.bbv span { display: block; padding: 16px 28px; border-radius: 12px; background: #0e0b16; transition: background .25s; }
.bbv:hover span { background: #1b1528; }
.bbv:focus-visible { outline: 2px solid var(--cor); outline-offset: 4px; }
@keyframes bbv-gira { to { rotate: 360deg; } }
@media (prefers-reduced-motion: reduce) { .bbv::before { animation: none; } }
`

export default function BotaoBordaViva({ children = 'Publicar site', cor = '#a78bfa', ...props }) {
  return (
    <button type="button" className="bbv" style={{ '--cor': cor }} {...props}>
      <style>{css}</style>
      <span>{children}</span>
    </button>
  )
}
