import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import {
  LuX, LuMapPin, LuGlobe, LuClock, LuBookmark, LuLoader, LuCheck, LuRefreshCw, LuCrosshair, LuStethoscope, LuUtensils, LuCoffee, LuDumbbell, LuScissors, LuWrench, LuPill, LuPawPrint, LuBed, LuGraduationCap, LuScale, LuCalculator, LuCakeSlice, LuIceCreamCone, LuBeer, LuShirt, LuHouse, LuShoppingBag, LuBriefcase, LuStore,
} from 'react-icons/lu'
import { FaWhatsapp, FaInstagram, FaSquareFacebook, FaLinkedin, FaTooth, FaStar, FaPhone, FaEnvelope, FaLocationArrow, FaLocationDot, FaCircleInfo, FaLightbulb, FaBolt, FaGlobe } from 'react-icons/fa6'
import { catLabel } from '../lib/category'
import { waLink } from '../lib/whatsapp'
import { useAuth } from '../lib/auth'

const site = url => (url ? (/^https?:\/\//i.test(url) ? url : `https://${url}`) : null)
const SOCIAL = { instagram: [FaInstagram, h => `https://instagram.com/${h}`], facebook: [FaSquareFacebook, h => `https://facebook.com/${h}`], linkedin: [FaLinkedin, h => `https://linkedin.com/company/${h}`] }
const socialUrl = (k, v) => (/^https?:\/\//i.test(v) ? v : SOCIAL[k]?.[1](String(v).replace(/^@/, '')))

// ícone do "logo" pelo tipo de empresa (as fontes de dados não trazem o logo real)
const ICONS = [
  [/dent|odonto/i, FaTooth], [/restaur|food|lanch|pizz|fast_food/i, LuUtensils], [/caf[eé]|coffee/i, LuCoffee],
  [/gym|fitness|academ|sports/i, LuDumbbell], [/hair|beauty|barb|sal[aã]o|nail|est[eé]tic/i, LuScissors],
  [/car_repair|auto|oficina|mec[aâ]n|car_wash|tyre/i, LuWrench], [/pharm|farm[aá]/i, LuPill], [/vet|pet/i, LuPawPrint],
  [/hotel|pousad|hostel|guest_house|motel/i, LuBed], [/school|escola|curso|language|driving/i, LuGraduationCap],
  [/lawyer|advog|legal/i, LuScale], [/account|contab/i, LuCalculator], [/doctor|clinic|m[eé]dic|health|psych|physio/i, LuStethoscope],
  [/bakery|padar|confeit|pastry/i, LuCakeSlice], [/ice_cream|sorvet|a[cç]a[ií]/i, LuIceCreamCone], [/\bbar\b|pub|bebida/i, LuBeer],
  [/cloth|roupa|fashion|boutique/i, LuShirt], [/real_estate|imobili|estate_agent/i, LuHouse], [/office|escrit/i, LuBriefcase],
  [/shop|store|loja|mercad|supermarket/i, LuShoppingBag],
]
const iconFor = c => (ICONS.find(([re]) => re.test(`${c.category || ''} ${catLabel(c.category) || ''}`)) || [null, LuStore])[1]

const fitText = s => (s >= 80 ? 'Excelente compatibilidade com o seu segmento.' : s >= 60 ? 'Boa compatibilidade com os seus critérios.' : s >= 40 ? 'Compatibilidade moderada com os seus critérios.' : 'Baixa compatibilidade com os seus critérios.')

// oportunidade de venda mais evidente para esta empresa
function opportunity(c) {
  if (!c.has_website) return { title: 'Oportunidade de Negócio', text: 'Sem website: ideal para oferecer criação de sites!' }
  if (!c.has_social && !Object.keys(c.social || {}).length) return { title: 'Oportunidade de Negócio', text: 'Sem redes sociais: ideal para oferecer gestão de redes!' }
  if (!c.has_email && !c.email) return { title: 'Oportunidade de Negócio', text: 'Sem e-mail profissional: ofereça e-mail com domínio próprio!' }
  return null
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

  const root = typeof document !== 'undefined' ? document.querySelector('.pf.app') || document.body : null
  if (!root) return null
  const open = Boolean(c)
  const Icon = c ? iconFor(c) : LuStore
  const wa = c?.phone ? waLink(c.phone, user?.wa_template, c.name) : null
  const opp = c ? opportunity(c) : null
  const socials = Object.keys(SOCIAL).filter(k => c?.social?.[k]).map(k => [k, c.social[k]])
  const R = 34, C = 2 * Math.PI * R

  // desenhado na raiz da plataforma (fica acima da barra do topo e dos avisos)
  return createPortal(
    <>
      <div className={`ld-scrim ${open ? 'is-open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`ld ${open ? 'is-open' : ''}`} role="dialog" aria-modal="true" aria-label={c ? `Detalhes de ${c.name}` : 'Detalhes da empresa'} aria-hidden={!open}>
        {c && (
          <div className="ld__in" key={c.id}>
            <div className="ld__top">
              <span className="ld__brand"><LuCrosshair /> Argus Radar</span>
              <button type="button" className="ld__x" onClick={onClose} aria-label="Fechar"><LuX /><small>Esc</small></button>
            </div>

            <header className="ld__head">
              <span className="ld__logo" aria-hidden="true"><Icon /></span>
              <div className="ld__title">
                <h2>{c.name}</h2>
                <p><LuMapPin /> {catLabel(c.category)}{c.distance_m != null && <> <i>•</i> {(c.distance_m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km do centro</>}</p>
              </div>
              <div className="ld__side">
                {c.rating != null && <span className="ld__rating"><FaStar /> <b>{Number(c.rating).toLocaleString('pt-BR')}</b>{c.user_ratings ? <small>({c.user_ratings})</small> : null}</span>}
                {c.captured
                  ? <span className="ld__seen is-saved"><LuCheck /> Nos seus<br />leads</span>
                  : c.seen_before && <span className="ld__seen"><LuRefreshCw /> Já recebida<br />antes</span>}
              </div>
            </header>

            {(c.high_fit || c.score != null || !c.has_website) && (
              <div className="ld__chips">
                {c.high_fit && <span className="ld__chip ld__chip--fit"><FaBolt /> Alta aderência</span>}
                {c.score != null && <span className="ld__chip ld__chip--score"><span className="ld__bars" aria-hidden="true"><i /><i /><i /></span>{c.score}% aderência</span>}
                {!c.has_website && <span className="ld__chip ld__chip--off"><span className="ld__nosite" aria-hidden="true"><LuGlobe /></span>Sem website</span>}
              </div>
            )}

            {c.score != null && (
              <section className="ld__fit">
                <svg className="ld__ring" viewBox="0 0 84 84" aria-hidden="true">
                  <defs><linearGradient id="ld-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c4b5fd" /><stop offset="1" stopColor="#7c3aed" /></linearGradient></defs>
                  <circle cx="42" cy="42" r={R} className="ld__ring-track" />
                  <circle cx="42" cy="42" r={R} transform="rotate(-90 42 42)" className="ld__ring-val" stroke="url(#ld-ring)" strokeDasharray={C} style={{ '--off': C * (1 - c.score / 100), '--full': C }} />
                </svg>
                <span className="ld__ring-num">{c.score}%</span>
                <div className="ld__fit-txt"><strong>Aderência comercial</strong><span>{fitText(c.score)}</span></div>
                <img className="ld__fit-art" src="/icons/grafico-aderencia.webp" alt="" width="150" height="100" />
              </section>
            )}

            <div className="ld__acts">
              {wa && <a className="ld__act ld__act--wa" href={wa} target="_blank" rel="noreferrer"><FaWhatsapp /> WhatsApp</a>}
              {c.phone && <a className="ld__act" href={`tel:${c.phone}`}><FaPhone /> Ligar</a>}
              {c.email && <a className="ld__act" href={`mailto:${c.email}`}><FaEnvelope /> E-mail</a>}
              {c.website && <a className="ld__act" href={site(c.website)} target="_blank" rel="noreferrer"><FaGlobe /> Site</a>}
              <a className="ld__act" href={`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`} target="_blank" rel="noreferrer"><FaLocationArrow /> Rota</a>
            </div>

            <section className="ld__info">
              <h3><FaCircleInfo /> Informações</h3>
              <div className="ld__cols">
                <ul>
                  <li><FaPhone />{c.phone ? <a href={`tel:${c.phone}`}>{c.phone}</a> : <span className="muted">Telefone não informado</span>}</li>
                  <li><FaEnvelope />{c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : <span className="muted">E-mail não informado</span>}</li>
                  {c.website && <li><FaGlobe /><a href={site(c.website)} target="_blank" rel="noreferrer">{c.website.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')}</a></li>}
                  <li><FaLocationDot /><span>{c.address || <span className="muted">Endereço não informado</span>}{c.city && (!c.address || !c.address.includes(c.city)) ? <><br />{c.city}</> : null}</span></li>
                </ul>
                <div className="ld__col2">
                  <p className="ld__hours"><LuClock /><span>{c.opening_hours ? String(c.opening_hours).split(/\s*[·;|]\s*/).map((t, i) => <span key={i} className="ld__hl">{t}</span>) : <span className="muted">Horário não informado</span>}</span></p>
                  <p className="ld__soc-t">Redes sociais</p>
                  {socials.length ? (
                    <div className="ld__soc">
                      {socials.map(([k, v]) => { const I = SOCIAL[k][0]; return <a key={k} href={socialUrl(k, v)} target="_blank" rel="noreferrer" aria-label={k}><I /></a> })}
                    </div>
                  ) : <span className="muted ld__soc-none">Nenhuma encontrada</span>}
                </div>
              </div>
            </section>

            {opp && (
              <section className="ld__opp">
                <FaLightbulb className="ld__opp-ic" />
                <div><strong>{opp.title}</strong><span>{opp.text}</span></div>
                <em>Destaque</em>
              </section>
            )}

            <footer className="ld__foot">
              <span className="ld__free"><LuRefreshCw /> Salvar é grátis</span>
              {c.captured ? (
                <Link className="ld__save is-done" to="/app/leads"><LuCheck /> Já está nos seus leads</Link>
              ) : (
                <button type="button" className="ld__save btn--primary" onClick={() => onSave(c.id)} disabled={saving}>
                  {saving ? <><LuLoader className="spin" /> Salvando…</> : <><LuBookmark /> Salvar nos meus leads</>}
                </button>
              )}
            </footer>
          </div>
        )}
      </aside>
    </>,
    root,
  )
}
