// Teste de ponta a ponta da API contra um Postgres local com PostGIS.
// Uso: DATABASE_URL=postgres://... node server/tests/api.test.js
// O provedor de lugares é substituído por um provedor de teste (só neste script).
import http from 'node:http'
import assert from 'node:assert/strict'
import { registerProvider } from '../../api/_lib/providers/index.js'

process.env.PLACES_PROVIDER = 'test'
// 4 lugares perto de (-23.55,-46.63); um fora do raio de 1 km; um duplicado (ponto + área)
const P = (id, name, lat, lng, extra = {}) => ({ source: 'osm', source_id: `node/${id}`, name, category: 'amenity:dentist', tags: {}, phone: null, website: null, email: null, address: null, city: 'São Paulo', opening_hours: null, social: {}, lat, lng, ...extra })
registerProvider({
  name: 'test',
  async geocode() { return [{ display_name: 'Pinheiros, São Paulo, Brasil', lat: -23.55, lng: -46.63, kind: 'suburb', bbox: null }] },
  async searchPlaces() {
    return [
      P(1, 'Clínica Sorriso', -23.551, -46.631, { phone: '+55 11 1111-1111', website: 'https://sorriso.example' }),
      P(2, 'Odonto Vida', -23.552, -46.632, { phone: '+55 11 2222-2222' }),
      P(3, 'Dente Feliz', -23.549, -46.629),
      P(4, 'Longe Demais', -23.60, -46.70, { phone: '1' }),
      P(5, 'Odonto Vida', -23.5521, -46.6321, { phone: '+55 11 2222-2222' }),
    ]
  },
})
const { default: handler } = await import('../../api/router.js')

const server = http.createServer(handler).listen(0)
const base = `http://127.0.0.1:${server.address().port}/api/`
let cookie = ''
async function api(method, path, body, c = cookie) {
  const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', Cookie: c }, body: body ? JSON.stringify(body) : undefined })
  const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0]
  const text = await res.text()
  let data; try { data = JSON.parse(text) } catch { data = text }
  return { status: res.status, data }
}

try {
  assert.equal((await api('GET', 'health')).data.db, 'ok')
  assert.equal((await api('POST', 'mapping/run', {})).status, 401, 'exige login')

  const email = `t${Date.now()}@ex.com`
  let r = await api('POST', 'auth/register', { name: 'Teste', email, password: 'senha-forte-1' })
  assert.equal(r.status, 400, 'exige aceitar os termos')
  r = await api('POST', 'auth/register', { name: 'Teste', email, password: 'senha-forte-1', acceptTerms: true })
  assert.equal(r.status, 201); const firstIsAdmin = r.data.user.is_admin
  assert.equal((await api('POST', 'auth/register', { name: 'X', email, password: 'senha-forte-1', acceptTerms: true })).status, 409)
  r = await api('GET', 'auth/me'); assert.equal(r.data.user.email, email)

  // redefinição de senha: resposta genérica, token de uso único, sessões antigas encerradas
  const { query: dbq } = await import('../../api/_lib/db.js')
  const { hashToken } = await import('../../api/_lib/auth.js')
  r = await api('POST', 'auth/forgot', { email }); assert.equal(r.status, 503, 'sem e-mail configurado não finge que enviou')
  // com e-mail configurado (envio simulado)
  process.env.RESEND_API_KEY = 'teste'; process.env.MAIL_FROM = 'Argus <a@ex.com>'
  const fetchBefore = globalThis.fetch; let sent = 0
  globalThis.fetch = async (u, o) => String(u).includes('resend.com') ? (sent++, new Response('{}', { status: 200 })) : fetchBefore(u, o)
  r = await api('POST', 'auth/forgot', { email: 'ninguem@ex.com' }); assert.equal(r.status, 200)
  r = await api('POST', 'auth/forgot', { email }); assert.equal(r.status, 200)
  assert.equal(sent, 1, 'só envia para conta existente')
  globalThis.fetch = fetchBefore; delete process.env.RESEND_API_KEY; delete process.env.MAIL_FROM
  const { rows: [pr] } = await dbq('select count(*)::int as n from password_resets'); assert.equal(pr.n, 1, 'só cria token para conta existente')
  const oldCookie = cookie
  await dbq(`insert into password_resets (user_id, token_hash, expires_at) select id, $1, now() + interval '1 hour' from users where email = $2`, [hashToken('tok-teste'), email])
  assert.equal((await api('POST', 'auth/reset', { token: 'errado', password: 'nova-senha-123' })).status, 400)
  r = await api('POST', 'auth/reset', { token: 'tok-teste', password: 'nova-senha-123' }, '')
  assert.equal(r.status, 200); const newCookie = cookie
  assert.equal((await api('GET', 'auth/me', null, oldCookie)).data.user, null, 'sessão antiga encerrada')
  assert.equal((await api('POST', 'auth/reset', { token: 'tok-teste', password: 'outra-senha-123' })).status, 400, 'token de uso único')
  assert.equal((await api('POST', 'auth/login', { email, password: 'senha-forte-1' })).status, 401)
  r = await api('POST', 'auth/login', { email, password: 'nova-senha-123' }); assert.equal(r.status, 200)
  r = await api('GET', 'auth/me'); assert.equal(r.data.user.email, email, 'nova sessão vale')
  void newCookie
  assert.equal(r.data.credits.monthly_credits, 300); assert.equal(r.data.credits.daily_limit, 1)

  // mapeamento com 1 área de 1 km e qualificação "tem telefone" + "sem website"
  const config = { segments: ['dentistas'], country: 'BR', locality: 'Pinheiros', radiusKm: 1,
    areas: [{ lat: -23.55, lng: -46.63, radiusKm: 1, label: 'Centro' }],
    qualification: { criteria: ['has_phone', 'no_website'], minScore: 100 } }
  assert.equal((await api('GET', 'auth/me')).data.pro, true, 'admin tem acesso Pro')
  r = await api('POST', 'mapping/run', config)
  assert.equal(r.status, 200, JSON.stringify(r.data))
  const names = r.data.results.map(x => x.name).sort()
  assert.deepEqual(names, ['Clínica Sorriso', 'Dente Feliz', 'Odonto Vida'], 'respeita o raio e remove duplicata')
  assert.equal(r.data.run.total, 3); assert.equal(r.data.run.no_website, 2); assert.equal(r.data.run.high_fit, 1)
  assert.equal(r.data.results[0].name, 'Odonto Vida', 'alta aderência primeiro')
  assert.ok(r.data.results.find(x => x.name === 'Odonto Vida').phone, 'a busca foi paga: contatos vêm junto')
  assert.equal(r.data.charged, 23, 'pediu 100, vieram 3 novas: paga proporcional (3 × 150/20 = 23)')
  assert.equal(r.data.credits.available, 277); assert.equal(r.data.credits.today_used, 1, '1 busca hoje')
  const runId = r.data.run.id
  const ids = r.data.results.map(x => x.id)

  // limite de frequência
  assert.equal((await api('POST', 'mapping/run', config)).status, 429)

  // captura não consome créditos; recapturar não duplica
  r = await api('POST', 'leads/capture', { runId, companyIds: ids.slice(0, 2) })
  assert.equal(r.data.captured, 2); assert.equal(r.data.credits_spent, 0); assert.equal(r.data.credits.available, 277)
  r = await api('POST', 'leads/capture', { runId, companyIds: ids })
  assert.equal(r.data.captured, 1); assert.equal(r.data.already_captured, 2); assert.equal(r.data.credits.available, 277)
  r = await api('GET', `mapping/result?run=${runId}`)
  assert.ok(r.data.results.find(x => x.name === 'Odonto Vida').phone, 'contato revelado após captura')

  // radar
  r = await api('GET', `radar?run=${runId}`)
  assert.equal(r.data.all.mapped, 3); assert.equal(r.data.leads.captured, 3); assert.equal(r.data.run.no_website, 2)

  // leads e exportação
  r = await api('GET', 'leads'); assert.equal(r.data.leads.length, 3)
  r = await api('GET', 'leads/export'); assert.ok(String(r.data).includes('Odonto Vida'))
  {
    const lid = (await api('GET', 'leads')).data.leads.find(l => l.name === 'Dente Feliz').id
    assert.equal((await api('DELETE', `leads?id=${lid}`)).status, 200, 'exclui o lead')
    assert.equal((await api('DELETE', `leads?id=${lid}`)).status, 404, 'lead já excluído')
    assert.equal((await api('GET', 'leads')).data.leads.length, 2)
    await api('POST', 'leads/capture', { runId, companyIds: ids })
  }

  // buscas salvas
  r = await api('POST', 'searches', { config }); assert.equal(r.status, 201)
  const sid = r.data.search.id
  r = await api('GET', 'searches'); assert.equal(r.data.searches[0].config.areas[0].lat, -23.55)
  await new Promise(res => setTimeout(res, 8200))
  r = await api('POST', 'mapping/run', { ...r.data.searches[0].config, savedSearchId: sid }); assert.equal(r.status, 200)
  assert.equal(r.data.charged, 0, 'mesma área de novo: empresas já recebidas não são cobradas de novo')
  r = await api('GET', 'searches'); assert.ok(r.data.searches[0].last_run_at, 'registra nova execução')
  assert.equal((await api('DELETE', `searches?id=${sid}`)).status, 200)

  // sem áreas: usa a localidade geocodificada
  await new Promise(res => setTimeout(res, 8200))
  r = await api('POST', 'mapping/run', { ...config, areas: [], maxResults: 2 }); assert.equal(r.status, 200); assert.equal(r.data.areas.length, 1)
  assert.ok(r.data.coverage.fresh <= 2, 'respeita a quantidade pedida (empresas novas)')
  assert.equal(r.data.coverage.fresh + r.data.coverage.alreadyLeads, 3, 'todas as empresas da área entram: novas até o limite + as que já são leads')
  assert.equal(r.data.run.total, r.data.coverage.fresh + r.data.coverage.alreadyLeads, 'leads já capturados vêm à parte, sem ocupar vaga')
  assert.ok(r.data.coverage.alreadyLeads >= 1, 'empresas já capturadas são identificadas')
  assert.equal(r.data.run.config?.maxResults ?? 20, 20, 'quantidade vai para a faixa de 20')
  assert.equal(r.data.charged, 0, 'busca sem empresas novas não cobra')

  // créditos e planos
  r = await api('GET', 'credits'); assert.equal(r.data.credits.month_used, 23); assert.equal(r.data.history[0].used, 23)
  r = await api('GET', 'plans'); assert.ok(r.data.plans.find(p => p.id === 'pro' && p.monthly_credits === 22500 && p.daily_limit === 10) && r.data.plans.find(p => p.id === 'gratuito' && p.monthly_credits === 300 && p.daily_limit === 1))
  r = await api('POST', 'subscription', { planId: 'pro', period: 'quarterly', paymentMethod: 'pix' })
  assert.equal(r.status, 201); assert.equal(r.data.subscription.status, 'pending_payment')

  // dashboard
  // funil do lead: situação, valor fechado e Ganhos do Dashboard
  r = await api('GET', 'leads'); const leadId = r.data.leads[0].id; assert.equal(r.data.leads[0].status, 'novo')
  r = await api('POST', 'leads/status', { id: leadId, status: 'xyz' }); assert.equal(r.status, 400)
  r = await api('POST', 'leads/status', { id: leadId, status: 'negociando', deal: 99 }); assert.equal(r.data.lead.deal_cents, null, 'valor só vale para cliente')
  r = await api('POST', 'leads/status', { id: leadId, status: 'cliente', deal: 1234.56 }); assert.equal(r.data.lead.deal_cents, 123456)
  r = await api('GET', 'dashboard?dias=7'); assert.equal(r.data.earnings.cents, 123456); assert.equal(r.data.earnings.clients, 1)
  r = await api('POST', 'account/whatsapp', { template: 'Olá, {empresa}!' }); assert.equal(r.data.wa_template, 'Olá, {empresa}!')
  r = await api('GET', 'auth/me'); assert.equal(r.data.user.wa_template, 'Olá, {empresa}!')
  r = await api('GET', 'dashboard?dias=7')
  assert.equal(r.status, 200); assert.equal(r.data.series.length, 7); assert.equal(r.data.previousSeries.length, 7); assert.ok(r.data.series.some(d => d.found > 0), 'empresas encontradas por dia'); assert.ok(r.data.totals.leads >= 1); assert.ok(r.data.totals.runs >= 1)
  assert.ok(r.data.recentLeads.length >= 1 && r.data.segments.find(x => x.label === 'dentistas'))

  // isolamento entre usuários
  const myCookie = cookie
  await api('POST', 'auth/register', { name: 'Outro', email: `o${Date.now()}@ex.com`, password: 'senha-forte-2', acceptTerms: true }, '')
  assert.equal((await api('GET', `mapping/result?run=${runId}`)).status, 404, 'outro usuário não vê o mapeamento')
  assert.equal((await api('GET', 'leads')).data.leads.length, 0)
  r = await api('POST', 'leads/capture', { companyIds: ids })
  assert.equal(r.status, 200); assert.equal(r.data.captured, 0, 'não captura empresas de mapeamentos de outro usuário')
  r = await api('POST', 'mapping/run', { ...config, maxResults: 20 })
  assert.equal(r.status, 200, 'plano grátis também mapeia (amostra de 20 empresas)'); assert.ok(r.data.run.total > 0)
  const freeIds = r.data.results.slice(0, 3).map(x => x.id)
  r = await api('POST', 'leads/capture', { companyIds: freeIds })
  assert.equal(r.data.captured, freeIds.length, 'plano grátis captura dentro dos créditos')
  assert.equal((await api('GET', 'auth/me')).data.pro, false)
  // saldo insuficiente para a quantidade pedida: recusa antes de buscar
  await new Promise(res => setTimeout(res, 8200))
  r = await api('POST', 'mapping/run', { ...config, maxResults: 1000 })
  assert.equal(r.status, 429); assert.equal(r.data.code, 'DAILY_LIMIT', 'grátis: 1 busca por dia')
  {
    const { query: q4 } = await import('../../api/_lib/db.js')
    await q4(`update mapping_runs set created_at = created_at - interval '1 day' where user_id = (select id from users where email = $1)`, [(await api('GET', 'auth/me')).data.user.email])
    r = await api('POST', 'mapping/run', { ...config, maxResults: 1000 })
    assert.equal(r.status, 402); assert.equal(r.data.code, 'NO_CREDITS', 'pedido acima de 100 vira 100 (450) e o saldo não cobre')
    const { searchCost } = await import('../../api/_lib/credits.js')
    assert.deepEqual([1, 20, 21, 30, 50, 60, 100, 1000].map(searchCost), [8, 150, 155, 200, 300, 330, 450, 450], 'preço proporcional entre as faixas, máximo 100 empresas')
  }
  // pagamento por Pix: gera BR Code e registra o aviso
  process.env.PIX_KEY = 'contato@argus.dev'; process.env.PIX_NAME = 'Argus Teste'; process.env.PIX_CITY = 'Sao Paulo'
  let pay = await api('POST', 'payment/pix', { planId: 'pro', period: 'monthly' })
  assert.equal(pay.status, 200, JSON.stringify(pay.data)); assert.ok(pay.data.payload.startsWith('000201')); assert.equal(pay.data.amount_cents, 19700)
  assert.ok(pay.data.payload.includes('5406197.00') && pay.data.payload.includes(pay.data.subscription.payment_reference))
  const again = await api('POST', 'payment/pix', { planId: 'pro', period: 'monthly' })
  assert.equal(again.data.subscription.id, pay.data.subscription.id, 'reaproveita o pedido pendente')
  assert.ok((await api('POST', 'payment/reported', { subscriptionId: pay.data.subscription.id })).data.subscription.payment_reported_at)
  const otherEmail = (await api('GET', 'auth/me')).data.user.email
  assert.equal((await api('GET', 'admin/overview')).status, 403)
  assert.equal((await api('POST', 'admin/coupons', { code: 'HACK', percent_off: 100 })).status, 403, 'só admin cria cupom')
  const otherCookie = cookie
  cookie = myCookie

  // admin: ativar Pro e conceder créditos
  if (firstIsAdmin) {
    r = await api('GET', 'admin/overview'); const me = r.data.users.find(u => u.email === email)
    const other = r.data.users.find(u => u.email === otherEmail)
    assert.ok(other.subscription.payment_reported_at, 'admin vê o Pix informado')
    assert.ok((await api('GET', 'admin/runs')).data.runs.length >= 3)
    await api('POST', 'admin/subscription', { userId: me.id, action: 'activate', planId: 'pro', period: 'monthly' })
    r = await api('GET', 'auth/me'); assert.equal(r.data.credits.monthly_credits, 22500); assert.equal(r.data.credits.daily_limit, 10)
    await api('POST', 'admin/credits', { userId: me.id, amount: 100 })
    r = await api('GET', 'auth/me'); assert.equal(r.data.credits.available, 22500 + 100, 'plano pago começa um ciclo novo de créditos na ativação')
    assert.ok(Math.abs(new Date(r.data.credits.renews_at) - Date.now() - 30 * 86400000) < 3 * 86400000, 'renova um mês depois da ativação')
    {
      const { creditCycle } = await import('../../api/_lib/credits.js')
      const c1 = creditCycle({ subscription_id: 1, current_period_start: '2026-01-28T15:00:00Z' }, new Date('2026-03-05T12:00:00Z'))
      assert.equal(c1.start.toISOString(), '2026-02-28T15:00:00.000Z'); assert.equal(c1.end.toISOString(), '2026-03-28T15:00:00.000Z')
      const c2 = creditCycle({ subscription_id: 1, current_period_start: '2026-01-31T10:00:00Z' }, new Date('2026-02-15T00:00:00Z'))
      assert.equal(c2.end.toISOString(), '2026-02-28T10:00:00.000Z', '31/01 + 1 mês = 28/02')
      const c3 = creditCycle({ subscription_id: 1, current_period_start: '2026-06-10T10:00:00Z' }, new Date('2026-05-20T00:00:00Z'))
      assert.equal(c3.start.toISOString(), '2026-05-10T10:00:00.000Z', 'renovação antecipada (início no futuro) mantém o aniversário')
      assert.equal(creditCycle({ subscription_id: null }), null, 'grátis: dia 1º')
    }
    // renovar o mesmo plano antes do vencimento soma os dias; plano vencido vira "expirada"
    const { query: q3 } = await import('../../api/_lib/db.js')
    const endOf = async () => (await q3(`select current_period_end from subscriptions where user_id = $1 and status = 'active'`, [me.id])).rows[0]?.current_period_end
    const end1 = await endOf()
    await api('POST', 'admin/subscription', { userId: me.id, action: 'activate', planId: 'pro', period: 'monthly' })
    const end2 = await endOf()
    assert.ok(end2 - end1 > 25 * 86400000, 'renovação antecipada soma o período ao vencimento atual')
    await q3(`update subscriptions set current_period_end = now() - interval '1 day' where user_id = $1 and status = 'active'`, [me.id])
    r = await api('GET', 'subscription'); assert.equal(r.data.subscriptions[0].status, 'expired', 'assinatura vencida é marcada como expirada')
    assert.equal(r.data.current.id, 'gratuito', 'volta para o plano grátis')
    await api('POST', 'admin/subscription', { userId: me.id, action: 'activate', planId: 'pro', period: 'monthly' })
    const end3 = await endOf()
    assert.ok(Math.abs(end3 - Date.now() - 30 * 86400000) < 3 * 86400000, 'depois de vencida, o novo período começa agora')
  }
  // cupons de desconto
  if (firstIsAdmin) {
    r = await api('POST', 'admin/coupons', { code: 'promo50', kind: 'percent', percent_off: 50, max_redemptions: 10, description: 'Lançamento' })
    assert.ok(r.data.coupons.find(c => c.code === 'PROMO50'))
    await api('POST', 'admin/coupons', { code: 'TRI20', kind: 'amount', amount_off_cents: 2000, period: 'quarterly' })
    await api('POST', 'admin/coupons', { code: 'VELHO', kind: 'percent', percent_off: 10, expires_at: '2020-01-01' })
    await api('POST', 'admin/coupons', { code: 'CORTESIA', kind: 'percent', percent_off: 100 })
    cookie = otherCookie
    r = await api('POST', 'coupons/check', { code: 'promo50', planId: 'pro', period: 'monthly' })
    assert.equal(r.data.amount_cents, 9850); assert.equal(r.data.discount_cents, 9850)
    assert.equal((await api('POST', 'coupons/check', { code: 'NAOEXISTE', planId: 'pro', period: 'monthly' })).status, 404)
    assert.equal((await api('POST', 'coupons/check', { code: 'VELHO', planId: 'pro', period: 'monthly' })).status, 400, 'cupom expirado')
    assert.equal((await api('POST', 'coupons/check', { code: 'TRI20', planId: 'pro', period: 'monthly' })).status, 400, 'cupom só trimestral')
    assert.equal((await api('POST', 'coupons/check', { code: 'TRI20', planId: 'pro', period: 'quarterly' })).data.amount_cents, 53100 - 2000)
    r = await api('POST', 'payment/pix', { planId: 'pro', period: 'monthly', couponCode: 'PROMO50' })
    assert.equal(r.data.amount_cents, 9850); assert.ok(r.data.payload.includes('540598.50'), 'valor com desconto no Pix')
    const couponSub = r.data.subscription.id
    assert.equal((await api('POST', 'payment/pix', { planId: 'pro', period: 'monthly', couponCode: 'PROMO50' })).data.subscription.id, couponSub, 'reaproveita o pedido com cupom')
    cookie = myCookie
    r = await api('GET', 'admin/overview'); const otherUser = r.data.users.find(u => u.email === otherEmail)
    await api('POST', 'admin/subscription', { userId: otherUser.id, action: 'activate', planId: 'pro', period: 'monthly' })
    r = await api('GET', 'admin/coupons'); assert.equal(r.data.coupons.find(c => c.code === 'PROMO50').paid, 1, 'ativação mantém o pedido com cupom')
    cookie = otherCookie
    assert.equal((await api('POST', 'coupons/check', { code: 'PROMO50', planId: 'pro', period: 'monthly' })).status, 400, 'um uso por pessoa')
    r = await api('POST', 'payment/pix', { planId: 'pro', period: 'quarterly', couponCode: 'CORTESIA' })
    assert.equal(r.data.activated, true, 'cupom de 100% libera na hora')
    assert.equal((await api('GET', 'subscription')).data.subscriptions[0].payment_provider, 'coupon')
    cookie = myCookie
    await api('POST', 'admin/coupons/toggle', { code: 'TRI20' })
    cookie = otherCookie
    assert.equal((await api('POST', 'coupons/check', { code: 'TRI20', planId: 'pro', period: 'quarterly' })).status, 404, 'cupom desativado')
    cookie = myCookie
  }

  // minha conta: perfil, senha e exclusão
  r = await api('GET', 'account'); assert.equal(r.data.user.has_password, true); assert.equal(r.data.user.google, false)
  r = await api('POST', 'account/profile', { name: 'Novo Nome', email }); assert.equal(r.data.user.name, 'Novo Nome')
  const email2 = `n${Date.now()}@ex.com`
  assert.equal((await api('POST', 'account/profile', { name: 'Novo Nome', email: email2 })).status, 401, 'trocar e-mail exige a senha')
  r = await api('POST', 'account/profile', { name: 'Novo Nome', email: email2, currentPassword: 'nova-senha-123' }); assert.equal(r.data.user.email, email2)
  assert.equal((await api('POST', 'account/password', { currentPassword: 'errada', newPassword: 'senha-nova-999' })).status, 401)
  const beforePw = cookie
  r = await api('POST', 'account/password', { currentPassword: 'nova-senha-123', newPassword: 'senha-nova-999' }); assert.equal(r.status, 200)
  assert.equal((await api('GET', 'auth/me')).data.user.email, email2, 'sessão atual continua')
  assert.equal((await api('GET', 'auth/me', null, beforePw)).data.user, null, 'outras sessões encerradas')
  if (firstIsAdmin) assert.equal((await api('POST', 'account/delete', { confirm: 'EXCLUIR', currentPassword: 'senha-nova-999' })).status, 400, 'único admin não se exclui')

  // login com Google (respostas do Google simuladas)
  process.env.GOOGLE_CLIENT_ID = 'cid'; process.env.GOOGLE_CLIENT_SECRET = 'csecret'; process.env.APP_URL = base.replace('/api/', '')
  assert.equal((await api('GET', 'meta')).data.googleAuth, true)
  const realFetch = globalThis.fetch
  const gEmail = `g${Date.now()}@gmail.com`
  globalThis.fetch = async (u, o) => {
    const s = String(u)
    if (s.startsWith('https://oauth2.googleapis.com/token')) return new Response(JSON.stringify({ access_token: 'at' }), { status: 200 })
    if (s.startsWith('https://openidconnect.googleapis.com/')) return new Response(JSON.stringify({ sub: 'g-123', email: gEmail, email_verified: true, name: 'Gui' }), { status: 200 })
    return realFetch(u, o)
  }
  let res = await realFetch(base + 'auth/google?next=/app/leads', { redirect: 'manual' })
  assert.equal(res.status, 302); const loc = new URL(res.headers.get('location'))
  assert.equal(loc.host, 'accounts.google.com'); const st = loc.searchParams.get('state')
  const oc = res.headers.getSetCookie()[0].split(';')[0]
  res = await realFetch(base + `auth/google/callback?code=x&state=errado`, { redirect: 'manual', headers: { Cookie: oc } })
  assert.match(res.headers.get('location'), /erro=google_falhou/, 'estado inválido é recusado')
  res = await realFetch(base + `auth/google/callback?code=x&state=${st}`, { redirect: 'manual', headers: { Cookie: oc } })
  assert.equal(res.headers.get('location'), '/app/leads')
  const gc = res.headers.getSetCookie().map(c => c.split(';')[0]).find(c => c.startsWith('argus_session=') && c.length > 16)
  globalThis.fetch = realFetch
  r = await api('GET', 'account', null, gc); assert.equal(r.data.user.email, gEmail); assert.equal(r.data.user.has_password, false); assert.equal(r.data.user.google, true)
  assert.equal((await api('POST', 'auth/login', { email: gEmail, password: 'qualquer-coisa' })).status, 400, 'conta Google sem senha')
  cookie = gc
  assert.equal((await api('POST', 'account/delete', { confirm: 'nao' })).status, 400)
  r = await api('POST', 'account/delete', { confirm: 'EXCLUIR' }); assert.equal(r.status, 200)
  assert.equal((await api('GET', 'auth/me', null, gc)).data.user, null, 'conta excluída')
  delete process.env.GOOGLE_CLIENT_ID
  cookie = beforePw; await api('POST', 'auth/login', { email: email2, password: 'senha-nova-999' })

  // excluir planos (admin)
  if (firstIsAdmin) {
    await api('POST', 'admin/plans', { id: 'temp', name: 'Temporário', monthly_credits: 10, daily_limit: 5, price_monthly_cents: 1000, price_quarterly_cents: 2500 })
    assert.equal((await api('POST', 'admin/plans/delete', { id: 'gratuito' })).status, 400, 'plano padrão não pode ser excluído')
    r = await api('POST', 'admin/plans/delete', { id: 'temp' }); assert.equal(r.data.result, 'excluido')
    assert.ok(!(await api('GET', 'plans')).data.plans.find(p => p.id === 'temp'))
    assert.equal((await api('POST', 'admin/plans/delete', { id: 'pro' })).status, 409, 'plano com assinatura ativa não é excluído')
    await api('POST', 'admin/plans', { id: 'velho', name: 'Velho', monthly_credits: 10, daily_limit: 5, price_monthly_cents: 1000, price_quarterly_cents: 2500 })
    const { query: q4 } = await import('../../api/_lib/db.js')
    await q4(`insert into subscriptions (user_id, plan_id, period, status) select id, 'velho', 'monthly', 'canceled' from users limit 1`)
    r = await api('POST', 'admin/plans/delete', { id: 'velho' }); assert.equal(r.data.result, 'arquivado', 'com histórico, arquiva')
    assert.ok(!r.data.plans.find(p => p.id === 'velho'))
  }

  // controle do site: manutenção, cadastros, pagamentos e mapeamentos
  if (firstIsAdmin) {
    assert.equal((await api('GET', 'site/status', null, '')).data.maintenance.enabled, false)
    assert.equal((await api('POST', 'admin/settings', { maintenance: { enabled: true } }, otherCookie)).status, 403, 'só admin altera')
    r = await api('POST', 'admin/settings', { maintenance: { enabled: true, scope: 'platform', message: 'Voltamos já', eta: '2099-01-01T12:00:00Z' }, announcement: { enabled: true, text: 'Novidade!', tone: 'success' } })
    assert.equal(r.data.settings.maintenance.enabled, true)
    const st = (await api('GET', 'site/status', null, '')).data
    assert.equal(st.maintenance.message, 'Voltamos já'); assert.equal(st.announcement.text, 'Novidade!')
    const blocked = await api('GET', 'leads', null, otherCookie)
    assert.equal(blocked.status, 503); assert.equal(blocked.data.code, 'MAINTENANCE')
    assert.equal((await api('GET', 'auth/me', null, otherCookie)).status, 200, 'login/status continuam liberados')
    assert.equal((await api('GET', 'leads')).status, 200, 'admin continua usando')
    await api('POST', 'admin/settings', { maintenance: { enabled: false }, announcement: { enabled: false, text: '' }, registrationsOpen: false, paymentsEnabled: false, mappingEnabled: false })
    assert.equal((await api('GET', 'leads', null, otherCookie)).status, 200, 'manutenção desligada')
    assert.equal((await api('POST', 'auth/register', { name: 'Z', email: `z${Date.now()}@ex.com`, password: 'senha-forte-9', acceptTerms: true }, '')).data.code, 'REGISTRATIONS_CLOSED')
    assert.equal((await api('POST', 'payment/pix', { planId: 'pro', period: 'monthly' }, otherCookie)).data.code, 'PAYMENTS_PAUSED')
    assert.equal((await api('POST', 'mapping/run', config, otherCookie)).data.code, 'MAPPING_PAUSED')
    await api('POST', 'admin/settings', { registrationsOpen: true, paymentsEnabled: true, mappingEnabled: true })
    assert.equal((await api('GET', 'site/status', null, '')).data.registrationsOpen, true)
  }

  // ===== proteções (revisão de segurança) =====
  const raw = (path, init) => fetch(base + path, init).then(async r => ({ status: r.status, text: await r.text() }))
  // diagnóstico das APIs pagas só para admin
  assert.equal((await raw('health?source=1')).status, 403, 'diagnóstico exige admin')
  assert.equal((await raw('health')).status, 200)
  // CSRF: origem de outro site, navegador marcando cross-site e corpo que não é JSON são recusados
  assert.equal((await raw('searches', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://site-malicioso.example', Cookie: cookie }, body: '{}' })).status, 403)
  assert.equal((await raw('searches', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'cross-site', Cookie: cookie }, body: '{}' })).status, 403)
  assert.equal((await raw('searches', { method: 'POST', headers: { 'Content-Type': 'text/plain', Cookie: cookie }, body: '{}' })).status, 415)
  // rotas de admin recusam quem não é admin; sem login, 401
  assert.equal((await raw('admin/security')).status, 401)
  // senha gigante é recusada (evita custo alto de hash)
  assert.equal((await api('POST', 'account/password', { currentPassword: 'senha-nova-999', newPassword: 'x'.repeat(201) })).status, 400)
  // CSV: valores que começam com =, +, - ou @ não viram fórmula
  {
    const { query: q2 } = await import('../../api/_lib/db.js')
    const me2 = (await api('GET', 'auth/me')).data.user
    await q2(`update companies set name = '=HYPERLINK("http://mal.example")' where id = (select company_id from leads where user_id = $1 limit 1)`, [me2.id])
    const csv = (await raw('leads/export', { headers: { Cookie: cookie } })).text
    assert.ok(!/(^|,)"?=HYPERLINK/m.test(csv) && csv.includes("'=HYPERLINK"), 'fórmula neutralizada no CSV')
    assert.ok(!csv.includes("'+55"), 'telefones (+55 ...) não recebem apóstrofo')
  }
  // limite de tentativas de cupom
  {
    let last = 0
    for (let i = 0; i < 16; i++) last = (await api('POST', 'coupons/check', { code: `CHUTE${i}`, planId: 'pro', period: 'monthly' })).status
    assert.equal(last, 429, 'força bruta de cupom bloqueada')
  }
  // limite de pesquisas de endereço
  {
    let last = 0
    for (let i = 0; i < 41; i++) last = (await api('GET', 'geo/search?q=Pinheiros&country=BR')).status
    assert.equal(last, 429, 'pesquisa de endereço limitada')
  }
  // link de redefinição expirado não funciona
  {
    const { query: q3 } = await import('../../api/_lib/db.js')
    const { hashToken: ht } = await import('../../api/_lib/auth.js')
    await q3(`insert into password_resets (user_id, token_hash, expires_at) select id, $1, now() - interval '1 minute' from users where email = $2`, [ht('tok-vencido'), email2])
    assert.equal((await api('POST', 'auth/reset', { token: 'tok-vencido', password: 'qualquer-123' }, '')).status, 400, 'link vencido recusado')
  }
  // painel de atividade suspeita (admin) mostra falhas de login e bloqueios
  if (firstIsAdmin) {
    for (let i = 0; i < 3; i++) await api('POST', 'auth/login', { email: 'alvo@ex.com', password: 'errada' }, '')
    cookie = beforePw; await api('POST', 'auth/login', { email: email2, password: 'senha-nova-999' })
    r = await api('GET', 'admin/security')
    assert.equal(r.status, 200); assert.ok(r.data.failedLogins.find(f => f.email === 'alvo@ex.com' && f.n === 3))
    assert.ok(r.data.rateLimited.find(x => x.kind === 'coupon_check'))
  }

  // Pix automático (Mercado Pago simulado): gera cobrança, aviso confere na API, libera; estorno cancela
  {
    process.env.MP_ACCESS_TOKEN = 'TEST-token'
    const fetchBefore = globalThis.fetch
    let mpStatus = 'pending', created = 0, lastBody = null, refuse = true
    globalThis.fetch = async (u, o = {}) => {
      const url = String(u)
      if (!url.startsWith('https://api.mercadopago.com')) return fetchBefore(u, o)
      assert.equal(o.headers.Authorization, 'Bearer TEST-token')
      if (o.method === 'POST' && refuse) return new Response(JSON.stringify({ message: 'Unauthorized use of live credentials', status: 401 }), { status: 401 })
      if (o.method === 'POST') {
        created++; lastBody = JSON.parse(o.body)
        return new Response(JSON.stringify({ id: 777001, status: 'pending', date_of_expiration: new Date(Date.now() + 86400000).toISOString(),
          point_of_interaction: { transaction_data: { qr_code: '00020126MERCADOPAGO', ticket_url: 'https://mp.example/t' } } }), { status: 201 })
      }
      return new Response(JSON.stringify({ id: 777001, status: mpStatus, external_reference: lastBody.external_reference, transaction_amount: lastBody.transaction_amount, payment_method_id: 'pix' }), { status: 200 })
    }
    let p = await api('POST', 'payment/pix', { planId: 'pro', period: 'quarterly' }, otherCookie)
    assert.equal(p.status, 200, 'Mercado Pago recusou: cai para o Pix com a chave'); assert.ok(p.data.payload.startsWith('000201') && !p.data.automatic)
    refuse = false
    p = await api('POST', 'payment/pix', { planId: 'pro', period: 'quarterly' }, otherCookie)
    assert.equal(p.status, 200, JSON.stringify(p.data)); assert.equal(p.data.automatic, true); assert.equal(p.data.payload, '00020126MERCADOPAGO')
    assert.equal(lastBody.payment_method_id, 'pix'); assert.equal(lastBody.transaction_amount, 531); assert.equal(lastBody.external_reference, p.data.subscription.payment_reference)
    p = await api('POST', 'payment/pix', { planId: 'pro', period: 'quarterly' }, otherCookie)
    assert.equal(created, 1, 'reaproveita a cobrança Pix ainda válida')
    const subId = p.data.subscription.id
    assert.equal((await api('POST', 'payment/check', { subscriptionId: subId }, otherCookie)).data.status, 'pending_payment')
    assert.equal((await api('POST', 'payment/webhook', { type: 'payment', data: { id: 'abc' } }, '')).status, 200, 'id inválido é ignorado')
    mpStatus = 'approved'
    r = await api('POST', 'payment/webhook', { type: 'payment', data: { id: '777001' } }, '')
    assert.equal(r.status, 200); assert.equal(r.data.status, 'active', 'pagamento aprovado libera o plano')
    assert.equal((await api('GET', 'auth/me', null, otherCookie)).data.pro, true)
    r = await api('POST', 'payment/webhook', { type: 'payment', data: { id: '777001' } }, ''); assert.equal(r.data.status, 'active', 'aviso repetido não muda nada')
    const raw2 = await fetch(base + 'payment/webhook?type=payment&data.id=777001', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'x' })
    assert.equal(raw2.status, 200, 'aviso em outro formato também é aceito')
    mpStatus = 'refunded'
    r = await api('POST', 'payment/webhook', { type: 'payment', data: { id: '777001' } }, ''); assert.equal(r.data.status, 'canceled', 'estorno cancela o plano')
    assert.equal((await api('GET', 'auth/me', null, otherCookie)).data.pro, false)
    globalThis.fetch = fetchBefore; delete process.env.MP_ACCESS_TOKEN
  }

  // logout
  await api('POST', 'auth/logout'); assert.equal((await api('GET', 'auth/me')).data.user, null)
  console.log('OK — todos os testes da API passaram' + (firstIsAdmin ? ' (incluindo admin)' : ''))
} catch (err) {
  console.error('FALHOU:', err.message, err.stack?.split('\n').slice(1,3).join(' | '))
  process.exitCode = 1
} finally {
  server.close()
  process.exit(process.exitCode || 0)
}
