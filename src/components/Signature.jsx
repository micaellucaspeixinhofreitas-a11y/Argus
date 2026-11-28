// Assinatura do criador da Argus (crédito no rodapé)
export default function Signature({ className = '' }) {
  return (
    <span className={`signature ${className}`}>
      <span className="signature__label">Criado por</span>
      <img src="/assinatura.webp" alt="Micael Peixinho" width="409" height="154" loading="lazy" />
    </span>
  )
}
