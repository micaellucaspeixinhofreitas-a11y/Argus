import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { LuX, LuPhone, LuMail, LuMapPin, LuGlobe, LuClock, LuNavigation, LuCheck, LuBookmarkPlus, LuLoader, LuMessageCircle } from 'react-icons/lu'
import { catLabel } from '../lib/category'
import { waLink } from '../lib/whatsapp'
import { useAuth } from '../lib/auth'

const site = url => (url ? (/^https?:\/\//i.test(url) ? url : `https://${url}`) : null)
const shortUrl = url => url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')
const socialUrl = (k, v) => {
  if (/^https?:\/\//i.test(v)) return v
  const h = String(v).replace(/^@/, '')
  return { instagram: `https://instagram.com/${h}`, facebook: `https://facebook.com/${h}`, linkedin: `https://linkedin.com/company/${h}` }[k] || null
}

// Painel com todos os dados da empresa: abre ao tocar na lista ou num pino do mapa
export default function LeadDrawer({ company: c, onClose, onSave, saving }) {
  const { user } = useAuth()
  useEffect(() => {
    if (!c) return
    const onKey = e => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [c, onClose])

  const open = Boolean(c)
  const wa = c?.phone ? waLink(c.phone, user?.wa_template, c.name) : null
  const maps = c ? `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}` : null
  const socials = Object.entries(c?.social || {})

  // desenhado na raiz da plataforma (fica acima da barra do topo e dos avisos)
  const root = typeof document !== 'undefined' ? document.querySelector('.pf.app') || document.body : null
  if (!root) return null
  return createPortal(
    <>
      <div className={`ld-scrim ${open ? 'is-open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`ld ${open ? 'is-open' : ''}`} role="dialog" aria-modal="true" aria-label={c ? `Detalhes de ${c.name}` : 'Detalhes da empresa'} aria-hidden={!open}>
        {c && (
          <>
            <header className="ld__head">
              <div className="ld__title">
                <small>{catLabel(c.category)}{c.distance_m != null && ` · ${(c.distance_m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km do centro`}</small>
                <h2>{c.name}</h2>
                <div className="ld__flags">
                  {c.captured && <span className="flag flag--ok"><LuCheck /> Nos seus leads</span>}
                  {c.high_fit && <span className="flag flag--fit">Alta aderência</span>}
                  {c.score != null && <span className="flag">{c.score}% aderência</span>}
                  {!c.has_website && <span className="flag flag--noweb">Sem website</span>}
                  {c.rating != null && <span className="flag">★ {Number(c.rating).toLocaleString('pt-BR')}{c.user_ratings ? ` (${c.user_ratings})` : ''}</span>}
                  {c.seen_before && !c.captured && <span className="flag">Já recebida antes</span>}
                </div>
              </div>
              <button type="button" className="ld__x" onClick={onClose} aria-label="Fechar"><LuX /></button>
            </header>

            <div className="ld__acts">
              {wa && <a className="ld__act ld__act--wa" href={wa} target="_blank" rel="noreferrer"><LuMessageCircle /><span>WhatsApp</span></a>}
              {c.phone && <a className="ld__act" href={`tel:${c.phone}`}><LuPhone /><span>Ligar</span></a>}
              {c.email && <a className="ld__act" href={`mailto:${c.email}`}><LuMail /><span>E-mail</span></a>}
              {c.website && <a className="ld__act" href={site(c.website)} target="_blank" rel="noreferrer"><LuGlobe /><span>Site</span></a>}
              <a className="ld__act" href={maps} target="_blank" rel="noreferrer"><LuNavigation /><span>Rota</span></a>
            </div>

            <dl className="ld__info">
              <div><dt><LuPhone /> Telefone</dt><dd>{c.phone ? <a href={`tel:${c.phone}`}>{c.phone}</a> : <span className="muted">Não informado</span>}</dd></div>
              <div><dt><LuGlobe /> Site</dt><dd>{c.website ? <a href={site(c.website)} target="_blank" rel="noreferrer">{shortUrl(c.website)}</a> : <span className="muted">Não tem site</span>}</dd></div>
              <div><dt><LuMail /> E-mail</dt><dd>{c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : <span className="muted">Não informado</span>}</dd></div>
              <div><dt><LuMapPin /> Endereço</dt><dd>{c.address || c.city || <span className="muted">Não informado</span>}{c.address && c.city && !c.address.includes(c.city) ? ` · ${c.city}` : ''}</dd></div>
              {c.opening_hours && <div><dt><LuClock /> Horário</dt><dd>{c.opening_hours}</dd></div>}
              {socials.length > 0 && (
                <div><dt>Redes</dt><dd className="ld__socials">
                  {socials.map(([k, v]) => { const u = socialUrl(k, v); return u ? <a key={k} href={u} target="_blank" rel="noreferrer">{k}</a> : <span key={k}>{k}: {v}</span> })}
                </dd></div>
              )}
            </dl>

            <footer className="ld__foot">
              {c.captured ? (
                <Link className="btn btn--ghost btn--block" to="/app/leads"><LuCheck /> Já está nos seus leads · ver em Leads</Link>
              ) : (
                <button type="button" className="btn btn--primary btn--block" onClick={() => onSave(c.id)} disabled={saving}>
                  {saving ? <><LuLoader className="spin" /> Salvando…</> : <><LuBookmarkPlus /> Salvar nos meus leads</>}
                </button>
              )}
              <p className="ld__hint">Salvar não consome créditos. Nos leads você acompanha a situação, registra o valor fechado e exporta.</p>
            </footer>
          </>
        )}
      </aside>
    </>,
    root,
  )
}
