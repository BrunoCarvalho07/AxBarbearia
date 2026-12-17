/**
 * AX BARBEARIA · REGRAS DE NEGÓCIO
 * Funções puras (sem tela e sem armazenamento), usadas pelo site, pelo painel e pelos testes.
 */
(root => {
  const pad = n => String(n).padStart(2, '0');

  /** Data "AAAA-MM-DD" no fuso do aparelho (toISOString usaria UTC e erraria à noite). */
  const toDateStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDate = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  const monthKey = date => String(date).slice(0, 7);

  /** Soma (ou subtrai) dias de uma data "AAAA-MM-DD". */
  function addDays(date, days) {
    const d = parseDate(date);
    d.setDate(d.getDate() + days);
    return toDateStr(d);
  }

  /** Duração de uma assinatura, em dias ("válido por 30 dias"). */
  const PLAN_DAYS = 30;

  /** Só os dígitos do telefone, sem o código do país. */
  function phoneDigits(value) {
    const d = String(value || '').replace(/\D/g, '');
    return d.length >= 12 && d.startsWith('55') ? d.slice(2) : d;
  }
  const validPhone = v => /^\d{10,11}$/.test(phoneDigits(v));

  /**
   * Situação da assinatura em uma data:
   * 'none' (avulso) | 'pending' (aguardando pagamento) | 'active' | 'expired' | 'cancelled'
   */
  function subscriptionState(client, date = toDateStr()) {
    if (!client?.planId) return 'none';
    if (client.subStatus !== 'active') return client.subStatus || 'none';
    return client.paidUntil >= date ? 'active' : 'expired';
  }

  /** O plano cobre o serviço só se cobrir TUDO o que o serviço entrega. */
  const covers = (plan, service) => !!plan && !!service?.includes?.length && service.includes.every(i => plan.covers.includes(i));

  /**
   * Período de 30 dias em que a data cai. Renovações formam blocos seguidos,
   * contados de trás para frente a partir do vencimento.
   */
  function cycleOf(paidUntil, date) {
    let end = paidUntil;
    while (date <= addDays(end, -PLAN_DAYS)) end = addDays(end, -PLAN_DAYS);
    return { start: addDays(end, 1 - PLAN_DAYS), end };
  }

  /** Quantas vezes o plano já foi usado no período da data. */
  function usesInCycle({ client, appointments, date, ignoreId }) {
    if (!client?.paidUntil) return 0;
    const { start, end } = cycleOf(client.paidUntil, date);
    return appointments.filter(a => a.covered && a.status !== 'cancelled' && (!ignoreId || a.id !== ignoreId)
      && phoneDigits(a.phone) === client.phone && a.date >= start && a.date <= end).length;
  }

  /**
   * Preço do atendimento na data escolhida.
   * reason explica por que o plano não foi usado: 'not-covered' | 'limit' | null
   */
  function quote({ client, plan, service, date, useBenefit = true, appointments = [], ignoreId }) {
    const full = reason => ({ covered: false, price: service?.price || 0, reason });
    if (subscriptionState(client, date) !== 'active' || (client.since && date < client.since)) return full(null);
    if (!covers(plan, service)) return full('not-covered');
    if (plan.limit && usesInCycle({ client, appointments, date, ignoreId }) >= plan.limit) return full('limit');
    return useBenefit ? { covered: true, price: 0, reason: null } : full(null);
  }

  /** Atendimentos do telefone no mês (cancelados não contam). */
  function monthVisits(appointments, phone, month = monthKey(toDateStr())) {
    const p = phoneDigits(phone);
    if (!p) return [];
    return appointments
      .filter(a => a.status !== 'cancelled' && monthKey(a.date) === month && phoneDigits(a.phone) === p)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }

  /** Motivo pelo qual um horário não pode ser marcado, ou null se está livre. */
  function slotProblem({ appointments, blocked, hours, date, time, now = new Date(), ignoreId }) {
    const slots = date ? hours[parseDate(date).getDay()] || [] : [];
    if (!slots.includes(time)) return 'closed';
    const today = toDateStr(now), current = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    if (date < today || (date === today && time <= current)) return 'past';
    if (blocked.some(b => b.date === date && b.time === time)) return 'blocked';
    if (appointments.some(a => (!ignoreId || a.id !== ignoreId) && a.status !== 'cancelled' && a.date === date && a.time === time)) return 'taken';
    return null;
  }

  /** Receita recorrente mensal: soma dos planos com assinatura em dia. */
  const mrr = (clients, plans, date = toDateStr()) => clients
    .filter(c => subscriptionState(c, date) === 'active')
    .reduce((sum, c) => sum + (plans.find(p => p.id === c.planId)?.price || 0), 0);

  root.AXRules = { toDateStr, parseDate, monthKey, addDays, PLAN_DAYS, cycleOf, usesInCycle, phoneDigits, validPhone, subscriptionState, covers, quote, monthVisits, slotProblem, mrr };
})(typeof window !== 'undefined' ? window : globalThis);
