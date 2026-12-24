import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { LuArrowLeft, LuCheck, LuCopy, LuMaximize, LuRotateCw, LuSparkles } from 'react-icons/lu'
import { components, findComponent } from '../../library/catalog'
import Preview, { ComponentCard } from '../../library/Preview'
import '../../library/library.css'

const FENCE = '`'.repeat(3)

const aiPrompt = (item, files) => [
  'Adicione este componente React ao meu projeto, no lugar em que ele fizer mais sentido.',
  `Componente: ${item.name}. ${item.text}`,
  [
    'Regras:',
    item.original
      ? `- Ele precisa de ${item.original.needs.join(', ')}. ${item.original.install ? `Rode "${item.original.install}" e instale o que mais faltar.` : "Instale o que faltar."}\n- Mantenha o crédito no topo do arquivo. O projeto usa o atalho "@/" para a pasta principal.`
      : '- Ele não precisa de nenhuma biblioteca além do React.',
    '- Crie os arquivos com os nomes indicados abaixo.',
    '- Adapte textos e cores ao meu projeto, sem mudar o comportamento.',
    '- Confira se funciona no celular e pelo teclado.',
  ].join('\n'),
  ...files.map(f => `${f.name}\n${FENCE}${f.name.split('.').pop()}\n${f.code.trim()}\n${FENCE}`),
].join('\n\n')

export default function ComponentDetail() {
  const { slug } = useParams()
  const item = findComponent(slug)
  return item ? <Detail key={slug} item={item} /> : <Navigate to="/app/componentes" replace />
}

function Detail({ item }) {
  const [files, setFiles] = useState([])
  const [tab, setTab] = useState(0)
  const [copied, setCopied] = useState('')
  const [run, setRun] = useState(0)
  const timer = useRef(0)
  const stage = useRef(null)

  useEffect(() => { document.title = `${item.name} · Componentes · Argus` }, [item])
  useEffect(() => {
    let alive = true
    Promise.all(item.files.map(async f => ({ name: f.name, code: await f.load() }))).then(l => alive && setFiles(l)).catch(() => alive && setCopied('load'))
    return () => { alive = false; clearTimeout(timer.current) }
  }, [item])

  const copy = async (what, text) => {
    let result = what
    try { await navigator.clipboard.writeText(text) } catch { result = 'error' }
    setCopied(result)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(''), 2500)
  }

  const code = files[tab]?.code || ''
  const related = components
    .filter(c => c.slug !== item.slug)
    .sort((a, b) => (b.category === item.category) - (a.category === item.category))
    .slice(0, 3)

  return (
    <div className="container detail">
      <Link className="detail__back" to="/app/componentes"><LuArrowLeft aria-hidden="true" /> Componentes</Link>
      <div className="detail__head">
        <div>
          <h1>{item.name}</h1>
          <p>{item.text}</p>
        </div>
        <dl>
          <div><dt>Categoria</dt><dd><Link to={`/app/componentes?categoria=${item.category}`}>{item.categoryLabel}</Link></dd></div>
          <div><dt>Estilo</dt><dd>{item.style}</dd></div>
          <div><dt>Precisa de</dt><dd>{item.original?.needs.join(', ') || 'Só React'}</dd></div>
          {item.original && <div><dt>Autor</dt><dd><a href={item.original.url} target="_blank" rel="noreferrer">{item.original.author}</a> (licença MIT)</dd></div>}
        </dl>
      </div>

      <div className="detail__stage" ref={stage}>
        <Preview key={run} item={item} large />
        <button type="button" className="detail__replay" onClick={() => setRun(r => r + 1)} aria-label="Recomeçar a prévia" title="Recomeçar"><LuRotateCw /></button>
        {item.original && document.fullscreenEnabled && <button type="button" className="detail__replay detail__full" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : stage.current.requestFullscreen())} aria-label="Tela cheia" title="Tela cheia"><LuMaximize /></button>}
      </div>

      <section className="detail__code" aria-label="Código">
        <div className="detail__bar">
          {item.files.length > 1
            ? <div className="detail__files" role="group" aria-label="Arquivos">{item.files.map((f, n) => <button key={f.name} type="button" aria-pressed={n === tab} onClick={() => setTab(n)}>{f.label}</button>)}</div>
            : <h2>{item.files[0].name}</h2>}
          <button type="button" disabled={!code} onClick={() => copy('ai', aiPrompt(item, files))}>
            {copied === 'ai' ? <LuCheck /> : <LuSparkles />} {copied === 'ai' ? 'Copiado' : 'Copiar para IA'}
          </button>
          <button type="button" disabled={!code} onClick={() => copy('code', code)}>
            {copied === 'code' ? <LuCheck /> : <LuCopy />} {copied === 'code' ? 'Copiado' : 'Copiar código'}
          </button>
        </div>
        {copied === 'error' && <p className="detail__error" role="alert">O navegador não deixou copiar. Selecione o código abaixo e use Ctrl + C.</p>}
        {copied === 'load' && <p className="detail__error" role="alert">Não foi possível carregar o código. Recarregue a página.</p>}
        <pre tabIndex={0}><code>{code}</code></pre>
      </section>

      <section className="detail__more">
        <h2>Veja também</h2>
        <div className="lib-grid">{related.map(c => <ComponentCard key={c.slug} item={c} />)}</div>
      </section>
    </div>
  )
}
