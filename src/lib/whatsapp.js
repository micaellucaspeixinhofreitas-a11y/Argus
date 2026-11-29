// Link do WhatsApp (o número precisa do código do país: Brasil = 55 quando vier só DDD + número)
export function waLink(phone) {
  let d = String(phone || '').replace(/\D/g, '').replace(/^0+/, '')
  if (d.length === 10 || d.length === 11) d = '55' + d
  return d.length >= 12 ? `https://wa.me/${d}` : null
}
