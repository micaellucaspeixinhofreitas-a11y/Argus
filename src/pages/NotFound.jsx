import { useEffect } from 'react'
import { Link } from 'react-router-dom'

// Página para endereços que não existem (antes voltava para o início sem avisar)
export default function NotFound() {
  useEffect(() => { document.title = 'Página não encontrada · Argus' }, [])
  return (
    <main className="notfound">
      <div className="legal__glow" aria-hidden="true" />
      <div className="notfound__box">
        <img className="notfound__art" src="/icons/vazio-mapa.webp" alt="" width="486" height="389" />
        <p className="notfound__code">404</p>
        <h1>Este endereço não está no mapa.</h1>
        <p className="notfound__text">A página que você procura não existe ou mudou de lugar.</p>
        <div className="notfound__acts">
          <Link className="btn btn--primary" to="/">Ir para a página inicial</Link>
          <Link className="btn btn--ghost" to="/app">Abrir a plataforma</Link>
        </div>
      </div>
    </main>
  )
}
