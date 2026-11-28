// Estados vazios ilustrados da plataforma (leads, buscas salvas e mapeamentos)
const ART = {
  leads: (
    <svg viewBox="0 0 380 200" aria-hidden="true">
      <rect x="60" y="20" width="260" height="160" rx="14" className="es-ln es-dim" fill="#0f0b1d" />
      <g opacity=".9"><circle cx="88" cy="56" r="12" className="es-sk" /><rect x="108" y="48" width="110" height="7" rx="3.5" className="es-sk" /><rect x="108" y="60" width="70" height="6" rx="3" className="es-sk" opacity=".6" /><rect x="262" y="50" width="38" height="14" rx="7" className="es-sk" /></g>
      <g opacity=".55"><circle cx="88" cy="100" r="12" className="es-sk" /><rect x="108" y="92" width="90" height="7" rx="3.5" className="es-sk" /><rect x="108" y="104" width="60" height="6" rx="3" className="es-sk" opacity=".6" /><rect x="262" y="94" width="38" height="14" rx="7" className="es-sk" /></g>
      <g opacity=".25"><circle cx="88" cy="144" r="12" className="es-sk" /><rect x="108" y="136" width="100" height="7" rx="3.5" className="es-sk" /><rect x="108" y="148" width="50" height="6" rx="3" className="es-sk" opacity=".6" /></g>
      <g className="es-glow es-float">
        <rect x="230" y="118" width="110" height="58" rx="12" fill="#1a1236" className="es-ln" /><circle cx="254" cy="140" r="9" className="es-ln" /><path d="M240 166c3-8 8-11 14-11s11 3 14 11" className="es-ln" /><rect x="278" y="134" width="46" height="6" rx="3" className="es-ac" /><rect x="278" y="146" width="30" height="5" rx="2.5" className="es-ac" opacity=".5" />
        <circle cx="340" cy="118" r="11" fill="#7c3aed" /><path d="M340 113v10M335 118h10" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  ),
  searches: (
    <svg viewBox="0 0 380 200" aria-hidden="true">
      <rect x="50" y="34" width="280" height="44" rx="12" className="es-ln es-dim" fill="#0f0b1d" />
      <circle cx="76" cy="56" r="8" className="es-ln" /><path d="M82 62l6 6" className="es-ln" />
      <rect x="98" y="52" width="120" height="8" rx="4" className="es-sk" /><rect x="290" y="46" width="28" height="20" rx="6" className="es-sk" />
      <g opacity=".7"><rect x="50" y="94" width="88" height="26" rx="13" className="es-ln es-dim" fill="#130e24" /><rect x="64" y="104" width="60" height="6" rx="3" className="es-sk" />
        <rect x="146" y="94" width="110" height="26" rx="13" className="es-ln es-dim" fill="#130e24" /><rect x="160" y="104" width="82" height="6" rx="3" className="es-sk" /></g>
      <g opacity=".35"><rect x="50" y="130" width="120" height="26" rx="13" className="es-ln es-dim" /><rect x="178" y="130" width="76" height="26" rx="13" className="es-ln es-dim" /></g>
      <g className="es-glow es-float"><path d="M278 98h44a8 8 0 018 8v62l-30-16-30 16v-62a8 8 0 018-8z" fill="#1a1236" className="es-ln" /><path d="M300 114l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" className="es-ln" fill="#a78bfa55" /></g>
    </svg>
  ),
  map: (
    <svg viewBox="0 0 380 200" aria-hidden="true">
      <defs>
        <clipPath id="es-map-clip"><rect x="40" y="18" width="300" height="164" rx="14" /></clipPath>
        <radialGradient id="es-map-glow"><stop offset="0" stopColor="#8b5cf6" stopOpacity=".45" /><stop offset="1" stopColor="#8b5cf6" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x="40" y="18" width="300" height="164" rx="14" fill="#0f0b1d" className="es-ln es-dim" />
      <g clipPath="url(#es-map-clip)" className="es-ln es-dim" opacity=".7"><path d="M20 70c60 20 100-30 170-10s120 30 170 0" /><path d="M20 130c80-10 120 30 200 10s90-40 150-20" /><path d="M120 0l30 200M250 0l-20 200" /></g>
      <circle cx="190" cy="98" r="70" fill="url(#es-map-glow)" />
      <circle cx="190" cy="98" r="58" className="es-ln es-spin" strokeDasharray="3 6" opacity=".8" /><circle cx="190" cy="98" r="32" className="es-ln" opacity=".5" />
      <g opacity=".5"><circle cx="110" cy="60" r="3" className="es-ac" /><circle cx="272" cy="140" r="3" className="es-ac" /><circle cx="292" cy="58" r="3" className="es-ac" /></g>
      <g className="es-glow es-float"><path d="M190 108s-20-17-20-32a20 20 0 0140 0c0 15-20 32-20 32z" fill="#1a1236" className="es-ln" /><circle cx="190" cy="76" r="7" className="es-ln" fill="#a78bfa55" /></g>
      <rect x="54" y="150" width="96" height="20" rx="10" fill="#1a1236" className="es-ln es-dim" /><rect x="66" y="158" width="72" height="5" rx="2.5" className="es-sk" />
    </svg>
  ),
}

export default function EmptyState({ art, badge, title, text, action, className = '' }) {
  return (
    <div className={`es card ${className}`}>
      <div className="es__stage">{ART[art]}</div>
      <span className="es__badge"><i />{badge}</span>
      <h3 className="es__title">{title}</h3>
      <p className="es__text">{text}</p>
      {action && <div className="es__acts">{action}</div>}
    </div>
  )
}
