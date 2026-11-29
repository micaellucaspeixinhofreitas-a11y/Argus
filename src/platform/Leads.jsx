import { useEffect, useState } from 'react'
import { LuDownload, LuSearch, LuPhone, LuMail, LuMapPin, LuMessageCircle } from 'react-icons/lu'
import { api, fmtDateTime, fmtInt } from '../lib/api'
import { useAuth } from '../lib/auth'
import { waLink, DEFAULT_WA } from '../lib/whatsapp'
import { catLabel } from '../lib/category'
import { ListSkeleton } from './Skeleton'
import EmptyState from './EmptyState'
import { useNavigate } from 'react-router-dom'
import { useProspect, emptyConfig } from './Platform'

// funil do lead
export const STATUS = [
  { id: 'novo', label: 'Novo' },
  { id: 'contatado', label: 'Contatado' },
  { id: 'negociando', label: 'Negociando' },
  { id: 'cliente', label: 'Virou cliente' },
  { id: 'perdido', label: 'Perdido' },
]

// situação do lead; quando vira cliente, pede o valor fechado (soma nos Ganhos do Dashboard)
function StatusCell({ lead, onChange }) {
  const [deal, setDeal] = useState(lead.deal_cents != null ? (lead.deal_cents / 100).toFixed(2).replace('.', ',') : '')
  useEffect(() => { setDeal(lead.deal_cents != null ? (lead.deal_cents / 100).toFixed(2).replace('.', ',') : '') }, [lead.deal_cents])
  const parse = v => { const n = Number(String(v).replace(/\./g, '').replace(',', '.')); return Number.isFinite(n) && v !== '' ? n : null }
  return (
    <div className="lead-status">
      <select className={`lead-status__sel is-${lead.status}`} value={lead.status} aria-label="Situação do lead"
        onChange={e => onChange(lead, e.target.value, e.target.value === 'cliente' ? parse(deal) : null)}>
        {STATUS.map(st => <option key={st.id} value={st.id}>{st.label}</option>)}
      </select>
      {lead.status === 'cliente' && (
        <label className="lead-status__deal" title="Valor fechado com este cliente">
          <span>R$</span>
          <input inputMode="decimal" placeholder="valor" value={deal} aria-label="Valor fechado em reais"
            onChange={e => setDeal(e.target.value.replace(/[^\d.,]/g, ''))}
            onBlur={() => { const n = parse(deal); if ((n == null ? null : Math.round(n * 100)) !== lead.deal_cents) onChange(lead, 'cliente', n) }}
            onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} />
        </label>
      )}
    </div>
  )
}

// mensagem padrão que abre no WhatsApp ({empresa} vira o nome do lead)
function WhatsAppTemplate() {
  const { user, refresh } = useAuth()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState(user?.wa_template || DEFAULT_WA)
  const [state, setState] = useState('')
  const save = async () => {
    setState('saving')
    try { await api('account/whatsapp', { method: 'POST', body: { template: text } }); await refresh(); setState('saved'); setTimeout(() => setState(''), 1800) }
    catch (e) { setState(e.message) }
  }
  if (!open) return <button type="button" className="btn btn--ghost btn--sm" onClick={() => setOpen(true)}><LuMessageCircle /> Mensagem do WhatsApp</button>
  return (
    <div className="card wa-tpl">
      <div className="wa-tpl__head"><strong>Mensagem padrão do WhatsApp</strong><button type="button" className="wa-tpl__x" onClick={() => setOpen(false)} aria-label="Fechar">×</button></div>
      <p className="muted small">Abre pronta quando você clica em WhatsApp num lead. Use <code>{'{empresa}'}</code> para o nome da empresa.</p>
      <textarea rows={3} maxLength={600} value={text} onChange={e => setText(e.target.value)} aria-label="Mensagem padrão do WhatsApp" />
      <div className="wa-tpl__acts">
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setText(DEFAULT_WA)}>Usar a sugestão</button>
        <button type="button" className="btn btn--primary btn--sm" onClick={save} disabled={state === 'saving'}>{state === 'saving' ? 'Salvando…' : state === 'saved' ? 'Salvo ✓' : 'Salvar mensagem'}</button>
      </div>
      {state && !['saving', 'saved'].includes(state) && <p className="form-error">{state}</p>}
    </div>
  )
}

export default function Leads() {
  const [q, setQ] = useState('')
  const [leads, setLeads] = useState(null)
  const [total, setTotal] = useState(0)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('todos')
  const { user } = useAuth()
  const navigate = useNavigate()
  const { setConfig, setResult } = useProspect()
  const newProspect = () => { setConfig(emptyConfig()); setResult(null); navigate('/app/prospectar') }

  const setStatus = async (lead, status, deal) => {
    const before = leads
    setLeads(ls => ls.map(l => (l.id === lead.id ? { ...l, status, deal_cents: status === 'cliente' && deal != null ? Math.round(deal * 100) : null } : l)))
    try { await api('leads/status', { method: 'POST', body: { id: lead.id, status, deal } }) }
    catch (e) { setLeads(before); setError(e.message) }
  }
  const counts = (leads || []).reduce((acc, l) => ({ ...acc, [l.status || 'novo']: (acc[l.status || 'novo'] || 0) + 1 }), {})
  const shown = (leads || []).filter(l => filter === 'todos' || (l.status || 'novo') === filter)

  useEffect(() => {
    const t = setTimeout(() => {
      api(`leads?q=${encodeURIComponent(q)}`).then(d => { setLeads(d.leads); setTotal(d.total ?? d.leads.length) }).catch(e => setError(e.message))
    }, 250)
    return () => clearTimeout(t)
  }, [q])

  return (
    <div className="page">
      <header className="page__head">
        <div>
          <img className="page__icon" src="/icons/chat.webp" alt="" width="56" height="56" /><p className="eyebrow">// Leads</p><h1>Leads <span className="grad">capturados</span></h1>
          <p className="muted">Empresas que você capturou nos mapeamentos, com os contatos encontrados.</p>
        </div>
        <div className="leads__acts">
          <WhatsAppTemplate />
          <a className="btn btn--ghost btn--sm" href="/api/leads/export" download><LuDownload /> Exportar CSV</a>
        </div>
      </header>
      <div className="search-box card">
        <LuSearch aria-hidden="true" />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Filtrar por nome, categoria ou cidade" aria-label="Filtrar leads" />
      </div>
      {error && <p className="form-error">{error}</p>}
      {leads === null ? <ListSkeleton rows={6} /> : leads.length === 0 ? (
        q ? (
          <EmptyState art="leads" badge="Leads" title="Nenhum lead neste filtro" text="Nenhum lead combina com a sua busca. Tente outro nome, categoria ou cidade."
            action={<button className="btn btn--ghost btn--sm" onClick={() => setQ('')}>Limpar filtro</button>} />
        ) : (
          <EmptyState art="leads" badge="Leads" title="Nenhum lead ainda" text="Mapeie uma região e capture as empresas que interessam: os contatos encontrados aparecem aqui, prontos para prospectar."
            action={<button className="btn btn--primary btn--sm" onClick={newProspect}>+ Buscar leads</button>} />
        )
      ) : (
        <>
          <div className="status-chips" role="group" aria-label="Filtrar por situação">
            <button type="button" className={filter === 'todos' ? 'is-on' : ''} onClick={() => setFilter('todos')}>Todos <b>{fmtInt(leads.length)}</b></button>
            {STATUS.map(st => (
              <button type="button" key={st.id} className={`is-${st.id} ${filter === st.id ? 'is-on' : ''}`} onClick={() => setFilter(st.id)}>{st.label} <b>{fmtInt(counts[st.id] || 0)}</b></button>
            ))}
          </div>
          <p className="hint">{fmtInt(total)} lead(s){q && ' no filtro'}{total > leads.length && ` · mostrando os ${fmtInt(leads.length)} mais recentes (use o filtro ou exporte o CSV para ver todos)`}</p>
          <div className="table-wrap card">
            <table className="table table--cards">
              <thead>
                <tr><th>Empresa</th><th>Situação</th><th>Contato</th><th>Endereço</th><th>Aderência</th><th>Capturado em</th></tr>
              </thead>
              <tbody>
                {shown.length === 0 && <tr><td colSpan={6} className="muted">Nenhum lead com esta situação.</td></tr>}
                {shown.map(l => (
                  <tr key={l.id}>
                    <td data-label="Empresa">
                      <strong>{l.name}</strong>
                      <small className="muted block">{catLabel(l.category)}</small>
                    </td>
                    <td data-label="Situação"><StatusCell lead={l} onChange={setStatus} /></td>
                    <td className="contacts" data-label="Contato">
                      {l.phone && <a href={`tel:${l.phone}`}><LuPhone /> {l.phone}</a>}
                      {l.phone && waLink(l.phone) && <a href={waLink(l.phone, user?.wa_template, l.name)} target="_blank" rel="noreferrer" onClick={() => (l.status || 'novo') === 'novo' && setStatus(l, 'contatado', null)}>WhatsApp</a>}
                      {l.email && <a href={`mailto:${l.email}`}><LuMail /> {l.email}</a>}
                      {l.website
                        ? <a href={l.website.startsWith('http') ? l.website : `https://${l.website}`} target="_blank" rel="noreferrer"><img className="ic3d-sm" src="/icons/corrente.webp" alt="" width="16" height="16" /> site</a>
                        : <span className="flag flag--noweb">Sem website</span>}
                      {Object.entries(l.social || {}).map(([k, v]) => <span key={k} className="flag">{k}: {v}</span>)}
                      {!l.phone && !l.email && !l.website && <span className="muted">Sem contatos cadastrados</span>}
                    </td>
                    <td data-label="Endereço">
                      {l.address || <span className="muted">—</span>}
                      <a className="block small" href={`https://www.openstreetmap.org/?mlat=${l.lat}&mlon=${l.lng}#map=18/${l.lat}/${l.lng}`} target="_blank" rel="noreferrer"><LuMapPin /> ver no mapa</a>
                    </td>
                    <td data-label="Aderência">{l.score != null ? `${l.score}%` : '—'}{l.high_fit && <span className="flag flag--fit block">Alta</span>}</td>
                    <td data-label="Capturado em">{fmtDateTime(l.captured_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
