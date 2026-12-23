import { useSearchParams } from 'react-router-dom'
import { LuSearch } from 'react-icons/lu'
import { categories, components, filterComponents, styles } from '../../library/catalog'
import { ComponentCard } from '../../library/Preview'
import '../../library/library.css'

// Galeria: busca, categoria e estilo ficam no endereço, para poder compartilhar o filtro
export default function Components() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const category = params.get('categoria') || ''
  const style = params.get('estilo') || ''
  const found = filterComponents({ q, category, style })

  const set = (key, value) => setParams(prev => {
    const next = new URLSearchParams(prev)
    if (value) next.set(key, value)
    else next.delete(key)
    return next
  }, { replace: true, preventScrollReset: true })

  const title = categories.find(c => c.id === category)?.label || 'Componentes'

  return (
    <div className="stack">
      <header className="glow lib-hero">
        <h1>{title}</h1>
        <p>Mexa nas prévias à vontade: elas são os componentes de verdade. Abra um deles para ver em tamanho grande e copiar o código.</p>
      </header>
      <div className="lib">
      <aside className="lib-side" aria-label="Categorias">
        <button type="button" aria-pressed={!category} onClick={() => set('categoria', '')}>Todos <small>{components.length}</small></button>
        {categories.map(c => (
          <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => set('categoria', c.id)}>
            {c.label} <small>{components.filter(i => i.category === c.id).length}</small>
          </button>
        ))}
      </aside>

      <div className="lib-main">
        <div className="lib-tools">
          <label className="lib-search">
            <LuSearch aria-hidden="true" />
            <input type="search" value={q} onChange={e => set('q', e.target.value)} placeholder="Buscar componente" aria-label="Buscar componente" />
          </label>
          <div className="lib-styles" role="group" aria-label="Estilo">
            {styles.map(s => (
              <button key={s} type="button" aria-pressed={style === s} onClick={() => set('estilo', style === s ? '' : s)}>{s}</button>
            ))}
          </div>
        </div>
        <p className="sr-only" role="status">{found.length} componentes encontrados</p>
        {found.length > 0
          ? <div className="lib-grid">{found.map(item => <ComponentCard key={item.slug} item={item} />)}</div>
          : (
            <div className="lib-empty">
              <h2>Nenhum componente com esses filtros</h2>
              <p>Tente outra palavra ou volte para a lista completa.</p>
              <button type="button" className="shell-btn" onClick={() => setParams({}, { replace: true })}>Limpar filtros</button>
            </div>
          )}
      </div>
      </div>
    </div>
  )
}
