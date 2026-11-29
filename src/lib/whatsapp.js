// Link do WhatsApp com a mensagem padrão do usuário ({empresa} vira o nome do lead)
export const DEFAULT_WA = 'Olá, {empresa}! Tudo bem? Encontrei vocês e gostaria de apresentar uma solução que pode ajudar o seu negócio. Posso te explicar em 2 minutos?'

export function waLink(phone, template, company) {
  let d = String(phone || '').replace(/\D/g, '').replace(/^0+/, '')
  // WhatsApp exige o número com código do país (Brasil = 55 quando vier só DDD + número)
  if (d.length === 10 || d.length === 11) d = '55' + d
  if (d.length < 12) return null
  const text = (template || DEFAULT_WA).replaceAll('{empresa}', company || '').replace(/\s+!/g, '!').trim()
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`
}
