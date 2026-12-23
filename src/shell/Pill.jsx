import { Link } from 'react-router-dom'
import { LuArrowUpRight } from 'react-icons/lu'

// Botão largo com a seta dentro do círculo. Com "to" vira link; sem, é um botão comum.
export default function Pill({ to, children, ...props }) {
  const inside = <><span>{children}</span><i aria-hidden="true"><LuArrowUpRight /></i></>
  return to ? <Link className="pill" to={to} {...props}>{inside}</Link> : <button type="button" className="pill" {...props}>{inside}</button>
}
