import { useId } from 'react'

const css = `
.cfl { position: relative; width: 100%; max-width: 290px; }
.cfl input { width: 100%; box-sizing: border-box; padding: 26px 16px 10px; border-radius: 12px; border: 1px solid #ffffff33; background: #110e19; color: #f4f2fa; font-family: inherit; font-weight: 400; font-size: 16px; line-height: 1.3; transition: border-color .2s, box-shadow .2s; }
.cfl input:focus { outline: none; border-color: #a78bfa; box-shadow: 0 0 0 4px #a78bfa33; }
.cfl label { position: absolute; left: 17px; top: 18px; line-height: 1.3; color: #b1abc2; pointer-events: none; transform-origin: 0 0; transition: transform .2s cubic-bezier(.16,1,.3,1), color .2s; }
.cfl input:focus + label, .cfl input:not(:placeholder-shown) + label { transform: translateY(-10px) scale(.76); color: #c4b5fd; }
@media (prefers-reduced-motion: reduce) { .cfl label { transition: none; } }
`

export default function CampoFlutuante({ rotulo = 'Seu e-mail', type = 'email', ...props }) {
  const id = useId()
  return (
    <div className="cfl">
      <style>{css}</style>
      <input id={id} type={type} placeholder=" " autoComplete="off" {...props} />
      <label htmlFor={id}>{rotulo}</label>
    </div>
  )
}
