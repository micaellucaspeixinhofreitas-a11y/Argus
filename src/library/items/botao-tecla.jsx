const css = `
.btk { border: 0; padding: 0; border-radius: 16px; background: #9a3412; cursor: pointer; font-family: inherit; }
.btk span { display: block; padding: 16px 30px; border-radius: 16px; background: #fb923c; color: #2a0f02; font-weight: 700; font-size: 16px; line-height: 1; transform: translateY(-7px); transition: transform .16s cubic-bezier(.3,.7,.4,1.5); }
.btk:hover span { transform: translateY(-9px); }
.btk:active span { transform: translateY(-2px); transition-duration: .04s; }
.btk:focus-visible { outline: 2px solid #fdba74; outline-offset: 5px; }
`

export default function BotaoTecla({ children = 'Aperte aqui', ...props }) {
  return (
    <button type="button" className="btk" {...props}>
      <style>{css}</style>
      <span>{children}</span>
    </button>
  )
}
