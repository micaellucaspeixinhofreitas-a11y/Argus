import { Link } from 'react-router-dom'
import { LuArrowRight } from 'react-icons/lu'
import './InteractiveHoverButton.css'

// Botão que se preenche a partir de um ponto. Com "to" vira link; sem "to", botão comum.
export default function InteractiveHoverButton({ text = 'Continuar', to, className = '', ...rest }) {
  const Tag = to ? Link : 'button'
  return (
    <Tag className={`ihb ${className}`.trim()} {...(to ? { to } : { type: 'button' })} {...rest}>
      <span className="ihb__text">{text}</span>
      <span className="ihb__hover" aria-hidden="true">{text} <LuArrowRight size={20} /></span>
      <span className="ihb__dot" aria-hidden="true" />
    </Tag>
  )
}
