/**
 * AX BARBEARIA · CAMADA DE SERVIÇO
 * Todas as ações do sistema passam por aqui. As regras ficam neste arquivo e
 * funcionam com qualquer "backend" (onde os dados são guardados):
 *
 *   backend.read(key, fallback)   lê uma coleção (appointments, clients, blocked_slots)
 *   backend.save(key, value)      grava a coleção inteira (pode ser async)
 *   backend.catalog()             devolve { services, plans, chemicals }
 *   backend.saveCatalog(data)     grava o catálogo
 *   backend.onExternal(fn)        avisa quando outra aba/aparelho mudou os dados
 *
 * Neste arquivo está o backend LOCAL (localStorage). O backend do Supabase
 * está em remote-store.js e reaproveita todas as regras daqui.
 */
window.AXStoreFactory = backend => {
  const R = window.AXRules, U = window.AXUtils, C = window.AX_CONFIG;
  const listeners = new Set();
  const emit = () => listeners.forEach(fn => fn());
  const save = async (key, value) => { await backend.save(key, value); emit(); };
  const read = (key, fallback) => backend.read(key, fallback);
  backend.onExternal?.(emit);

  /* ---------- Catálogo ---------- */

  const catalog = () => backend.catalog();
  const saveCatalog = async data => { await backend.saveCatalog(data); emit(); };
  const service = id => catalog().services.find(s => s.id === id);
  const plan = id => catalog().plans.find(p => p.id === id);

  /* ---------- Leitura ---------- */

  /** Converte registros da versão 1 do site (preço em texto, sem telefone). */
  const appointments = () => read('appointments', []).map(a => ({
    ...a,
    price: typeof a.price === 'number' ? a.price : Number(String(a.price || '').replace(/[^\d]/g, '')) || 0,
    status: ['pending', 'confirmed', 'done', 'cancelled'].includes(a.status) ? a.status : 'confirmed'
  }));
  const blocked = () => read('blocked_slots', []);
  const clients = () => read('clients', []);
  const clientByPhone = phone => R.validPhone(phone) ? clients().find(c => c.phone === R.phoneDigits(phone)) : undefined;

  /** Horários de demonstração nunca bloqueiam a agenda real. */
  const slotProblem = (date, time, ignoreId) =>
    R.slotProblem({ appointments: appointments().filter(a => !a.demo), blocked: blocked(), hours: C.hours, date, time, ignoreId });

  /* ---------- Clientes e assinaturas ---------- */

  async function upsertClient(data) {
    const list = clients(), phone = R.phoneDigits(data.phone);
    const found = list.find(c => c.phone === phone);
    if (found) Object.assign(found, data, { phone });
    else list.push({ id: U.uid('CLI'), createdAt: R.toDateStr(), ...data, phone });
    await save('clients', list);
    return list.find(c => c.phone === phone);
  }

  /**
   * Pedido de assinatura feito no site. Nasce "pending": o dono ativa depois
   * de receber o pagamento, para ninguém liberar atendimento grátis sozinho.
   */
  async function subscribe({ name, phone, document, planId }) {
    if (!plan(planId)?.active) throw new Error('Este plano não está disponível.');
    const current = clientByPhone(phone);
    if (current && R.subscriptionState(current) === 'active') throw new Error('Este WhatsApp já tem uma assinatura ativa. Fale com a barbearia para trocar de plano.');
    await upsertClient({ name, phone, document, planId, subStatus: 'pending', paidUntil: null });
  }

  /** Ativa ou renova por 30 dias, emendando no vencimento se ainda estiver em dia. */
  async function renew(phone, planId) {
    const client = clientByPhone(phone), today = R.toDateStr();
    if (!client) throw new Error('Cliente não encontrado.');
    const chosen = planId || client.planId;
    if (!plan(chosen)) throw new Error('Escolha um plano.');
    const running = R.subscriptionState(client) === 'active';
    await upsertClient({
      phone, planId: chosen, subStatus: 'active',
      since: running ? client.since : today,
      paidUntil: running ? R.addDays(client.paidUntil, R.PLAN_DAYS) : R.addDays(today, R.PLAN_DAYS - 1)
    });
  }

  async function changePlan(phone, planId) {
    if (!plan(planId)) throw new Error('Plano não encontrado.');
    await upsertClient({ phone, planId });
    await reprice(phone);
  }

  async function cancelSubscription(phone) {
    await upsertClient({ phone, subStatus: 'cancelled', paidUntil: null });
    await reprice(phone);
  }

  /** Recalcula, em ordem de data, os atendimentos futuros que usavam o benefício. */
  async function reprice(phone) {
    const client = clientByPhone(phone), today = R.toDateStr();
    const all = appointments();
    const pending = all
      .filter(a => a.covered && a.date >= today && a.status !== 'done' && a.status !== 'cancelled' && R.phoneDigits(a.phone) === client.phone)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    pending.forEach(a => { a.covered = false; });
    pending.forEach(a => {
      const q = R.quote({ client, plan: plan(client.planId), service: service(a.serviceId), date: a.date, appointments: all });
      Object.assign(a, { covered: q.covered, price: q.price, planId: q.covered ? client.planId : null });
    });
    await save('appointments', all);
  }

  /* ---------- Agendamentos ---------- */

  /**
   * Cria um agendamento.
   * fitIn = encaixe feito pelo dono: ignora grade e conflitos.
   */
  async function book({ serviceId, date, time, name, phone, notes = '', useBenefit = true, status = 'pending', fitIn = false }) {
    const item = service(serviceId);
    if (!item || !item.active) throw new Error('Serviço indisponível.');
    if (!fitIn && slotProblem(date, time)) throw new Error('Esse horário não está mais livre. Escolha outro.');
    const client = clientByPhone(phone);
    const q = R.quote({ client, plan: plan(client?.planId), service: item, date, useBenefit, appointments: appointments() });
    const appointment = {
      id: U.uid('AX'), serviceId, service: U.serviceName(item), date, time, clientName: name, phone: R.phoneDigits(phone), notes,
      includes: item.includes, fitIn, price: q.price, covered: q.covered, planId: q.covered ? client.planId : null, status, createdAt: new Date().toISOString()
    };
    await save('appointments', [...appointments(), appointment]);
    if (R.validPhone(phone) && !client) await upsertClient({ name, phone });
    return appointment;
  }

  const update = (id, changes) => save('appointments', appointments().map(a => a.id === id ? { ...a, ...changes } : a));

  async function setStatus(id, status) {
    const target = appointments().find(a => a.id === id);
    if (target?.status === 'cancelled' && status !== 'cancelled' && appointments().some(a => a.id !== id && !a.demo && a.status !== 'cancelled' && a.date === target.date && a.time === target.time)) {
      throw new Error('Esse horário já foi ocupado por outra pessoa.');
    }
    // Reativação: o benefício precisa caber de novo no limite do plano
    let changes = { status };
    if (target?.status === 'cancelled' && target.covered) {
      const client = clientByPhone(target.phone);
      const q = R.quote({ client, plan: plan(client?.planId), service: service(target.serviceId), date: target.date, appointments: appointments(), ignoreId: id });
      changes = { status, covered: q.covered, price: q.price, planId: q.covered ? client.planId : null };
    }
    await update(id, changes);
  }

  async function reschedule(id, date, time) {
    const a = appointments().find(x => x.id === id);
    const problem = slotProblem(date, time, id);
    if (problem) throw new Error({ closed: 'A barbearia não atende nesse horário.', past: 'Esse horário já passou.', blocked: 'Horário bloqueado.', taken: 'Horário ocupado.' }[problem]);
    const client = clientByPhone(a.phone);
    const q = a.covered
      ? R.quote({ client, plan: plan(client?.planId), service: service(a.serviceId), date, appointments: appointments(), ignoreId: id })
      : { price: a.price, covered: false };
    await update(id, { date, time, price: q.price, covered: q.covered, planId: q.covered ? client.planId : null, status: 'confirmed' });
  }

  /** Dá baixa na presença: conclui o horário de hoje ou registra a visita sem hora marcada. */
  async function checkIn(phone, serviceId) {
    const client = clientByPhone(phone), today = R.toDateStr();
    const open = appointments().find(a => a.date === today && a.phone === client.phone && ['pending', 'confirmed'].includes(a.status));
    if (open) return update(open.id, { status: 'done' });
    const time = new Date().toTimeString().slice(0, 5);
    await book({ serviceId, date: today, time, name: client.name, phone, status: 'done', fitIn: true, notes: 'Presença registrada no balcão' });
  }

  async function toggleBlock(date, time) {
    const rest = blocked().filter(b => !(b.date === date && b.time === time));
    await save('blocked_slots', rest.length < blocked().length ? rest : [...blocked(), { date, time }]);
  }

  async function removeDemo() {
    await save('clients', clients().filter(c => !c.demo));
    await save('appointments', appointments().filter(a => !a.demo));
  }

  /**
   * Situação do cliente para o formulário de agendamento: plano, usos, valor.
   * Devolve o mesmo formato da função ax_member_info do Supabase.
   */
  async function memberInfo({ phone, date, serviceId, useBenefit = true }) {
    const item = service(serviceId), client = clientByPhone(phone);
    const state = client ? R.subscriptionState(client, date) : 'none';
    const quote = R.quote({ client, plan: plan(client?.planId), service: item, date, useBenefit, appointments: appointments() });
    if (!client || state === 'none') return { found: false, quote };
    const p = plan(client.planId);
    return {
      found: true, state, planName: p?.name || null, maxUses: p?.limit || 0, paidUntil: client.paidUntil || null,
      uses: state === 'active' ? R.usesInCycle({ client, appointments: appointments(), date }) : 0,
      monthCount: R.monthVisits(appointments(), phone, R.monthKey(date)).length,
      coversService: R.covers(p, item), quote
    };
  }

  return {
    mode: 'local', ready: Promise.resolve(),
    catalog, saveCatalog, service, plan, appointments, blocked, clients, clientByPhone, slotProblem, upsertClient, memberInfo,
    subscribe, renew, changePlan, cancelSubscription, book, setStatus, reschedule, checkIn, toggleBlock, removeDemo,
    onChange: fn => listeners.add(fn), emit
  };
};

/* ---------- Backend local: tudo no localStorage deste navegador ---------- */
window.AXStore = window.AXStoreFactory((() => {
  const db = window.AXStorage;
  return {
    read: (key, fallback) => db.read(key, fallback),
    save: (key, value) => db.write(key, value),
    /** Usa a edição local do dono; um arquivo publicado mais novo tem prioridade. */
    catalog() {
      const local = db.read('catalog_v4', null), published = window.AX_CATALOG;
      return structuredClone(local && local.updatedAt >= published.updatedAt ? local : published);
    },
    saveCatalog: data => db.write('catalog_v4', { ...data, updatedAt: Date.now() }),
    onExternal: fn => db.onExternalChange(fn)
  };
})());
