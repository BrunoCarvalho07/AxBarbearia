/**
 * AX BARBEARIA · BACKEND SUPABASE
 * Troca o armazenamento local pelo banco online, reaproveitando todas as
 * regras de store.js. Só entra em ação quando AX_CONFIG.supabase está preenchido.
 *
 * Dois perfis usam este arquivo:
 *  - VISITANTE (site): lê catálogo e horários ocupados; agenda e pede assinatura
 *    pelas funções (RPC) do banco, que validam tudo no servidor.
 *  - BARBEIRO (painel, logado): lê e grava todas as tabelas; o banco só permite
 *    isso para o e-mail cadastrado em admin_emails.
 *
 * As leituras continuam síncronas porque vêm de um cache em memória, que é
 * recarregado a cada minuto, ao voltar para a aba e depois de cada gravação.
 */
(() => {
  const SB = window.AXSupabase;
  if (!SB.enabled) return;

  const R = window.AXRules, C = window.AX_CONFIG;
  const REFRESH_MS = 60000;

  /* ---------- Cache ---------- */
  const cache = {
    catalog: { ...structuredClone(window.AX_CATALOG) }, // enquanto o banco não responde, mostra o catálogo do arquivo
    appointments: [], clients: [], blocked: [], taken: [], isAdmin: false
  };

  /* ---------- Conversão entre colunas do banco e objetos do site ---------- */
  const map = {
    service: { from: r => ({ id: r.id, group: r.grp, name: r.name, desc: r.description, price: Number(r.price), includes: r.includes, active: r.active }),
               to: (s, i) => ({ id: s.id, grp: s.group, name: s.name, description: s.desc, price: s.price, includes: s.includes, active: s.active, sort: i + 1 }) },
    plan: { from: r => ({ id: r.id, name: r.name, desc: r.description, price: Number(r.price), covers: r.covers, limit: r.max_uses, featured: r.featured, active: r.active, benefits: r.benefits }),
            to: (p, i) => ({ id: p.id, name: p.name, description: p.desc, price: p.price, covers: p.covers, max_uses: p.limit, featured: p.featured, active: p.active, benefits: p.benefits, sort: i + 1 }) },
    client: { from: r => ({ id: r.id, name: r.name, phone: r.phone, document: r.document || undefined, planId: r.plan_id, subStatus: r.sub_status, paidUntil: r.paid_until, since: r.since, createdAt: r.created_at }),
              to: c => ({ id: c.id, name: c.name, phone: c.phone, document: c.document || null, plan_id: c.planId || null, sub_status: c.subStatus || null, paid_until: c.paidUntil || null, since: c.since || null }) },
    appointment: { from: r => ({ id: r.id, serviceId: r.service_id, service: r.service_name, date: r.date, time: r.time, clientName: r.client_name, phone: r.phone, notes: r.notes,
                                 price: Number(r.price), covered: r.covered, planId: r.plan_id, status: r.status, fitIn: r.fit_in, createdAt: r.created_at }),
                   to: a => ({ id: a.id, service_id: a.serviceId, service_name: a.service, date: a.date, time: a.time, client_name: a.clientName, phone: a.phone || '', notes: a.notes || '',
                               price: a.price, covered: !!a.covered, plan_id: a.planId || null, status: a.status, fit_in: !!a.fitIn }) }
  };

  /* ---------- Leitura ---------- */
  async function loadPublic() {
    const [services, plans, settings, hours, slots] = await Promise.all([
      SB.select('services', { order: 'sort' }), SB.select('plans', { order: 'sort' }),
      SB.select('settings'), SB.select('hours'), SB.rpc('ax_taken_slots', {})
    ]);
    const chemicals = settings.find(s => s.key === 'chemicals')?.value || [];
    cache.catalog = { services: services.map(map.service.from), plans: plans.map(map.plan.from), chemicals };
    C.hours = {};
    hours.forEach(h => { (C.hours[h.weekday] ||= []).push(h.slot); });
    Object.values(C.hours).forEach(list => list.sort());
    cache.taken = slots.taken;
    cache.blocked = slots.blocked;
  }

  async function loadAdmin() {
    const [appointments, clients, blocked] = await Promise.all([
      SB.select('appointments', { order: 'date,time' }), SB.select('clients'), SB.select('blocked_slots')
    ]);
    cache.appointments = appointments.map(map.appointment.from);
    cache.clients = clients.map(map.client.from);
    cache.blocked = blocked;
  }

  async function reload() {
    await loadPublic();
    if (cache.isAdmin) await loadAdmin();
    store.emit();
  }

  /* ---------- Gravação do barbeiro: compara o antes e o depois e envia só o que mudou ---------- */
  const collections = {
    appointments: { table: 'appointments', key: a => a.id, row: map.appointment.to, filter: a => ({ id: `eq.${a.id}` }), conflict: 'id' },
    clients: { table: 'clients', key: c => c.id, row: map.client.to, filter: c => ({ id: `eq.${c.id}` }), conflict: 'id' },
    blocked_slots: { table: 'blocked_slots', key: b => `${b.date}|${b.time}`, row: b => ({ date: b.date, time: b.time }), filter: b => ({ date: `eq.${b.date}`, time: `eq.${b.time}` }), conflict: 'date,time' }
  };
  const cacheKey = { appointments: 'appointments', clients: 'clients', blocked_slots: 'blocked' };

  async function saveCollection(name, next) {
    if (!cache.isAdmin) throw new Error('Entre no painel para fazer isso.');
    const spec = collections[name], before = new Map(cache[cacheKey[name]].map(x => [spec.key(x), JSON.stringify(spec.row(x))]));
    const rows = next.filter(x => before.get(spec.key(x)) !== JSON.stringify(spec.row(x)));
    const kept = new Set(next.map(spec.key));
    const removed = cache[cacheKey[name]].filter(x => !kept.has(spec.key(x)));
    try {
      for (const x of removed) await SB.remove(spec.table, spec.filter(x));
      if (rows.length) await SB.upsert(spec.table, rows.map(spec.row), spec.conflict);
    } catch (error) {
      await loadAdmin().catch(() => {}); // volta ao que está de fato no banco
      throw friendly(error);
    }
    await loadAdmin();
  }

  /** Mensagens do banco em português. */
  const MESSAGES = {
    'AX:taken': 'Esse horário acabou de ser ocupado. Escolha outro.', 'AX:blocked': 'Esse horário não está disponível.',
    'AX:closed': 'A barbearia não atende nesse horário.', 'AX:past': 'Esse horário já passou.', 'AX:far': 'Escolha uma data mais próxima.',
    'AX:name': 'Informe seu nome.', 'AX:phone': 'Informe o WhatsApp com DDD.', 'AX:service': 'Serviço indisponível.', 'AX:plan': 'Este plano não está disponível.',
    'AX:document': 'Informe um CPF válido ou um e-mail.', 'AX:too_many': 'Você já tem vários horários em aberto. Fale com a barbearia pelo WhatsApp.',
    'AX:already_active': 'Este WhatsApp já tem uma assinatura ativa. Fale com a barbearia para trocar de plano.'
  };
  function friendly(error) {
    const code = Object.keys(MESSAGES).find(c => error.message?.includes(c));
    if (code) return new Error(MESSAGES[code]);
    if (error.code === '23505' || /duplicate key|unique/i.test(error.message)) return new Error('Esse horário já está ocupado.');
    if (/failed to fetch|network/i.test(error.message)) return new Error('Sem conexão com o servidor. Tente de novo.');
    return error;
  }

  /* ---------- Backend ---------- */
  const backend = {
    read: (key, fallback) => {
      const name = { appointments: 'appointments', clients: 'clients', blocked_slots: 'blocked' }[key];
      // Visitante: "agendamentos" são só os horários ocupados (data e hora), sem dados de ninguém
      const list = key === 'appointments' && !cache.isAdmin ? cache.taken.map(t => ({ ...t, status: 'confirmed' })) : cache[name];
      return structuredClone(list ?? fallback);
    },
    save: (key, value) => saveCollection(key, value),
    catalog: () => structuredClone(cache.catalog),
    async saveCatalog(data) {
      if (!cache.isAdmin) throw new Error('Entre no painel para fazer isso.');
      try {
        await SB.upsert('services', data.services.map(map.service.to), 'id');
        await SB.upsert('plans', data.plans.map(map.plan.to), 'id');
      } catch (error) { throw friendly(error); }
      await loadPublic();
    }
  };

  const store = window.AXStoreFactory(backend);

  /* ---------- Funções que, para o visitante, passam pelo servidor ---------- */
  const guest = {
    async book(input) {
      if (cache.isAdmin) return base.book(input); // o barbeiro pode encaixar fora da grade
      try {
        const a = await SB.rpc('ax_book', { p_service: input.serviceId, p_date: input.date, p_time: input.time, p_name: input.name,
          p_phone: input.phone, p_notes: input.notes || '', p_use_benefit: input.useBenefit !== false });
        await loadPublic().catch(() => {});
        store.emit();
        return a;
      } catch (error) { loadPublic().then(store.emit).catch(() => {}); throw friendly(error); }
    },
    async subscribe({ name, phone, document, planId }) {
      try { await SB.rpc('ax_request_subscription', { p_name: name, p_phone: phone, p_document: document, p_plan: planId }); }
      catch (error) { throw friendly(error); }
    },
    async memberInfo({ phone, date, serviceId, useBenefit = true }) {
      if (cache.isAdmin) return base.memberInfo({ phone, date, serviceId, useBenefit });
      if (!R.validPhone(phone)) return { found: false, quote: R.quote({ service: store.service(serviceId) }) };
      try { return await SB.rpc('ax_member_info', { p_phone: phone, p_date: date, p_service: serviceId, p_use_benefit: useBenefit }); }
      catch { return { found: false, quote: R.quote({ service: store.service(serviceId) }) }; }
    }
  };
  const base = { book: store.book, memberInfo: store.memberInfo };

  /** Entra como barbeiro: confere o e-mail e carrega tudo. */
  async function adminLogin(email, password) {
    try { await SB.signIn(email, password); } catch (error) {
      throw new Error(/invalid|credentials/i.test(error.message) ? 'E-mail ou senha incorretos.' : friendly(error).message);
    }
    if (!(await SB.rpc('ax_is_admin'))) { SB.signOut(); throw new Error('Este e-mail não tem acesso ao painel.'); }
    cache.isAdmin = true;
    await loadAdmin();
    store.emit();
  }

  // O login do barbeiro só vale na página do painel (admin.html define AX_ADMIN_PAGE)
  const ready = (async () => {
    try {
      await loadPublic();
      if (window.AX_ADMIN_PAGE && SB.hasSession()) {
        if (await SB.rpc('ax_is_admin').catch(() => false)) { cache.isAdmin = true; await loadAdmin(); }
        else SB.signOut();
      }
    } catch (error) { console.error('Não foi possível carregar o banco de dados', error); }
    store.emit();
  })();

  setInterval(() => { if (!document.hidden) reload().catch(() => {}); }, REFRESH_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reload().catch(() => {}); });

  window.AXStore = Object.assign(store, guest, {
    mode: 'remote', ready, adminLogin, reload,
    isAdmin: () => cache.isAdmin,
    logout() { cache.isAdmin = false; SB.signOut(); },
    changePassword: SB.changePassword,
    async removeDemo() { /* sem dados de exemplo no banco */ }
  });
})();
