// Fundo das telas de login, cadastro e senha: o mesmo brilho roxo suave e a grade da página inicial
export default function AuthBackground() {
  return (
    <div className="auth__bg" aria-hidden="true">
      <i className="auth__glow auth__glow--a" />
      <i className="auth__glow auth__glow--b" />
      <i className="auth__grid" />
    </div>
  )
}
