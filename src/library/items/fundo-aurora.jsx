const css = `
.fau { position: relative; overflow: hidden; isolation: isolate; width: 100%; height: 100%; min-height: 260px; background: #04121a; }
.fau i { position: absolute; z-index: -1; width: 75%; height: 85%; border-radius: 50%; filter: blur(46px); opacity: .75; animation: fau-vaga 15s ease-in-out infinite alternate; }
.fau i:nth-of-type(1) { left: -15%; top: -35%; background: #0d9488; }
.fau i:nth-of-type(2) { right: -20%; top: -15%; background: #2563eb; animation-duration: 19s; animation-delay: -6s; }
.fau i:nth-of-type(3) { left: 20%; bottom: -60%; background: #84cc16; opacity: .5; animation-duration: 23s; animation-delay: -11s; }
@keyframes fau-vaga { to { transform: translate(24%, 20%) scale(1.25); } }
@media (prefers-reduced-motion: reduce) { .fau i { animation: none; } }
`

export default function FundoAurora({ children }) {
  return (
    <div className="fau">
      <style>{css}</style>
      <i aria-hidden="true" /><i aria-hidden="true" /><i aria-hidden="true" />
      {children}
    </div>
  )
}
