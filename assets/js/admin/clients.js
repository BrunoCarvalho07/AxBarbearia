/**
 * AX BARBEARIA · PAINEL: clientes e assinaturas
 */
(() => {
  const A = window.AXAdmin, S = window.AXStore, R = window.AXRules, U = window.AXUtils;
  const { $, esc, money } = U;
  const STATE = { active: ['ok', 'Assinante ativo'], pending: ['warn', 'Aguardando pagamento'], expired: ['bad', 'Vencida'], cancelled: ['bad', 'Inativa'], none: ['', 'Avulso'] };
  const button = (act, phone, label, kind = '') => `<button class="btn btn-sm ${kind}" data-act="${act}" data-phone="${esc(phone)}">${label}</button>`;
  const planOptions = selected => S.catalog().plans.filter(p => p.active).map(p => `<option value="${esc(p.id)}" ${p.id === selected ? 'selected' : ''}>${esc(p.name)} · ${money(p.price)}</option>`).join('');

  /** "Já agendou 2x em dezembro de 2026" e as datas. */
  function monthText(client) {
    const month = R.monthKey(R.toDateStr()), visits = R.monthVisits(S.appointments(), client.phone, month);
    if (!visits.length) return 'Ainda não utilizou este mês.';
    return `Já agendou ${visits.length}x em ${U.monthName(month + '-01')}: ${visits.map(v => `${U.dateBR(v.date).slice(0, 5)} ${v.time}`).join(', ')}.`;
  }

  function row(c) {
    const state = R.subscriptionState(c), [color, label] = STATE[state], plan = S.plan(c.planId);
    let detail = '';
    if (plan) {
      detail = esc(plan.name);
      if (c.paidUntil) detail += ` · vence em ${U.dateBR(c.paidUntil)}`;
      if (state === 'active' && plan.limit) detail += ` · ${R.usesInCycle({ client: c, appointments: S.appointments(), date: R.toDateStr() })} de ${plan.limit} usos`;
    }
    return `<article class="item">
      <header><h3>${esc(c.name)}</h3><div class="tags"><span class="badge badge-${color}">${label}</span>${c.demo ? '<span class="badge">Exemplo</span>' : ''}</div></header>
      <p>${esc(U.phoneBR(c.phone))}${c.document ? ` · ${esc(c.document)}` : ''}</p>
      ${detail ? `<p>${detail}</p>` : ''}
      <p>${monthText(c)}</p>
      <div class="actions">
        ${button('renew', c.phone, c.planId ? (state === 'active' ? 'Renovar +30 dias' : 'Ativar assinatura') : 'Tornar assinante', 'btn-gold')}
        ${c.planId ? button('change-plan', c.phone, 'Mudar plano') : ''}
        ${state === 'active' || state === 'pending' ? button('cancel-sub', c.phone, 'Cancelar assinatura', 'btn-danger') : ''}
        ${button('check-in', c.phone, 'Validar presença')}
        <a class="btn btn-sm" href="${esc(U.waLink('55' + c.phone))}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
      </div>
    </article>`;
  }

  function render() {
    const term = $('search').value.trim().toLowerCase(), digits = term.replace(/\D/g, '');
    const list = S.clients().filter(c => !term || c.name.toLowerCase().includes(term) || (digits && c.phone.includes(digits)));
    list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    $('clients').innerHTML = list.map(row).join('') || '<p class="empty">Nenhum cliente encontrado.</p>';
  }

  /** Escolha de plano usada para ativar ou trocar. */
  const choosePlan = (title, current, save) => A.modal(title, `<label>Plano<select name="planId">${planOptions(current)}</select></label>`, v => save(v.planId));

  Object.assign(A.actions, {
    renew({ phone }) {
      const c = S.clientByPhone(phone), plan = S.plan(c.planId);
      if (!plan) return choosePlan('Ativar assinatura', null, planId => S.renew(phone, planId));
      if (confirm(`Confirma o pagamento de ${money(plan.price)} (${plan.name}) de ${c.name}?`)) return S.renew(phone);
    },
    'change-plan': ({ phone }) => choosePlan('Mudar plano', S.clientByPhone(phone).planId, planId => S.changePlan(phone, planId)),
    'cancel-sub': ({ phone }) => confirm('Cancelar a assinatura deste cliente?') && S.cancelSubscription(phone),
    async 'check-in'({ phone }) {
      const today = R.toDateStr(), c = S.clientByPhone(phone);
      const open = S.appointments().some(a => a.date === today && a.phone === c.phone && ['pending', 'confirmed'].includes(a.status));
      if (open) { await S.checkIn(phone); return A.toast('Presença registrada no horário de hoje.'); }
      const services = S.catalog().services.filter(s => s.active);
      A.modal('Presença sem horário marcado', `<label>Serviço feito<select name="serviceId">${services.map(s => `<option value="${esc(s.id)}">${esc(U.serviceName(s))}</option>`).join('')}</select></label>`, v => S.checkIn(phone, v.serviceId));
    },
    'new-client'() {
      A.modal('Novo cliente', `<label>Nome<input name="name" required></label>
        <label>WhatsApp com DDD<input name="phone" type="tel" required></label>
        <label>Plano<select name="planId"><option value="">Avulso (sem plano)</option>${planOptions()}</select></label>
        <label class="check"><input type="checkbox" name="paid"> Pagamento recebido: ativar agora</label>`, async v => {
        if (!v.name.trim() || !R.validPhone(v.phone)) throw new Error('Informe nome e WhatsApp com DDD.');
        if (S.clientByPhone(v.phone)) throw new Error('Esse WhatsApp já está cadastrado.');
        await S.upsertClient({ name: v.name.trim(), phone: v.phone, planId: v.planId || null, subStatus: v.planId ? 'pending' : null, paidUntil: null });
        if (v.planId && v.paid) await S.renew(v.phone);
      });
    }
  });

  $('search').addEventListener('input', render);
  A.render.push(render);
})();
