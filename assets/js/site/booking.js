/**
 * AX BARBEARIA · AGENDAMENTO
 * Horários livres, identificação do assinante, resumo e envio ao WhatsApp.
 */
(() => {
  const S = window.AXStore, R = window.AXRules, U = window.AXUtils, C = window.AX_CONFIG;
  const { $, esc, money } = U;
  const form = $('bookingForm'), date = $('bookDate'), phone = $('bookPhone'), name = $('bookName'), box = $('memberBox');
  let time = '', useBenefit = true;

  /** Primeira data (a partir de hoje) com algum horário livre. */
  function firstOpenDate() {
    for (let i = 0; i < 30; i++) {
      const d = new Date(); d.setDate(d.getDate() + i);
      const day = R.toDateStr(d);
      if ((C.hours[d.getDay()] || []).some(t => !S.slotProblem(day, t))) return day;
    }
    return R.toDateStr();
  }

  function renderSlots() {
    const times = date.value ? C.hours[R.parseDate(date.value).getDay()] || [] : [];
    if (time && S.slotProblem(date.value, time)) time = '';
    $('dayNote').textContent = times.length ? '' : 'fechado nesse dia';
    $('slots').innerHTML = times.length
      ? times.map(t => `<button type="button" class="slot" data-time="${t}" aria-pressed="${t === time}" ${S.slotProblem(date.value, t) ? 'disabled' : ''}>${t}</button>`).join('')
      : `<p>${esc(C.hoursLabel)}</p>`;
  }

  /** Mostra plano e uso do mês quando o WhatsApp informado é de um assinante. */
  function renderMember() {
    const client = S.clientByPhone(phone.value);
    const state = R.subscriptionState(client, date.value);
    if (!client || state === 'none') {
      // Pelo nome só damos uma dica: o benefício exige o WhatsApp cadastrado
      const typed = name.value.trim().toLowerCase();
      const hint = !R.validPhone(phone.value) && typed.length >= 5 && S.clients().some(c => c.planId && c.name.toLowerCase() === typed);
      box.hidden = !hint;
      box.innerHTML = hint ? '<p>Se você é assinante, informe o WhatsApp do cadastro para usar o plano.</p>' : '';
      return;
    }
    const plan = S.plan(client.planId), service = S.service($('bookService').value);
    const month = R.monthKey(date.value || R.toDateStr());
    const visits = R.monthVisits(S.appointments(), client.phone, month);
    const used = visits.length
      ? `Você já tem ${visits.length} horário(s) em ${U.monthName(month + '-01')}: ${visits.map(v => U.dateBR(v.date).slice(0, 5)).join(', ')}.`
      : `Nenhum horário em ${U.monthName(month + '-01')} ainda.`;
    const label = { active: ['ok', 'Assinatura ativa'], pending: ['warn', 'Aguardando pagamento'], expired: ['bad', 'Assinatura vencida'], cancelled: ['bad', 'Assinatura cancelada'] }[state];
    let choice = '', usage = '';
    if (state === 'active') {
      const args = { client, plan, service, date: date.value, appointments: S.appointments() };
      const q = R.quote(args);
      if (plan.limit) usage = `<p>Plano: ${R.usesInCycle(args)} de ${plan.limit} usos, válido até ${U.dateBR(client.paidUntil)}.</p>`;
      choice = q.covered
        ? `<label><input type="radio" name="benefit" value="yes" ${useBenefit ? 'checked' : ''}> Usar meu plano (R$ 0)</label>
           <label><input type="radio" name="benefit" value="no" ${useBenefit ? '' : 'checked'}> Pagar como avulso (${money(service.price)})</label>`
        : `<p>${q.reason === 'limit' ? 'Você já usou todos os atendimentos deste período.' : 'Seu plano não cobre este serviço.'} Valor avulso: ${money(service?.price)}.</p>`;
    }
    box.hidden = false;
    box.innerHTML = `<span class="badge badge-${label[0]}">${label[1]}</span> <strong>${esc(plan?.name || 'Plano')}</strong><p>${used}</p>${usage}${choice}`;
  }

  function renderSummary() {
    const service = S.service($('bookService').value);
    const client = S.clientByPhone(phone.value);
    const q = R.quote({ client, plan: S.plan(client?.planId), service, date: date.value, useBenefit, appointments: S.appointments() });
    $('sumService').textContent = service ? U.serviceName(service) : '-';
    $('sumWhen').textContent = time ? `${U.dateBR(date.value)} às ${time}` : 'Escolha um horário';
    $('sumPrice').textContent = q.covered ? 'R$ 0 (plano)' : money(q.price);
  }

  const refresh = () => { renderSlots(); renderMember(); renderSummary(); };

  function message(text, error = false) {
    const el = $('bookFeedback');
    el.className = `feedback${error ? ' error' : ''}`;
    el.innerHTML = text;
  }

  form.addEventListener('input', e => {
    if (e.target.name === 'benefit') useBenefit = e.target.value === 'yes';
    if (e.target === date) time = '';
    message('');
    if (e.target === date || e.target.id === 'bookService' || e.target === phone || e.target === name) refresh();
    else renderSummary();
  });

  $('slots').addEventListener('click', e => {
    const button = e.target.closest('[data-time]');
    if (!button) return;
    time = button.dataset.time;
    message('');
    refresh();
  });

  // Toque em um serviço da lista leva ao formulário já preenchido
  $('priceList').addEventListener('click', e => {
    const item = e.target.closest('[data-service]');
    if (!item) return;
    $('bookService').value = item.dataset.service;
    refresh();
    $('agendamento').scrollIntoView();
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!time) return message('Escolha um horário.', true);
    if (!R.validPhone(phone.value)) { phone.focus(); return message('Informe o WhatsApp com DDD.', true); }
    if (name.value.trim().length < 2) { name.focus(); return message('Informe seu nome.', true); }
    try {
      const a = await S.book({ serviceId: $('bookService').value, date: date.value, time, name: name.value.trim(), phone: phone.value, notes: $('bookNotes').value.trim(), useBenefit });
      const text = [`Olá! Quero confirmar meu horário na AX Barbearia.`, `Nome: ${a.clientName}`, `WhatsApp: ${U.phoneBR(a.phone)}`,
        `Serviço: ${a.service}`, `Data: ${U.dateBR(a.date)} às ${a.time}`, a.covered ? 'Valor: incluso no meu plano' : `Valor: ${money(a.price)}`,
        a.notes && `Obs.: ${a.notes}`, `Código: ${a.id}`].filter(Boolean).join('\n');
      const link = U.waLink(C.whatsapp, text);
      time = '';
      refresh();
      message(`<strong>Pedido registrado.</strong> Envie a mensagem para a barbearia confirmar.<br><a class="btn btn-gold btn-sm" href="${esc(link)}" target="_blank" rel="noopener noreferrer">Enviar no WhatsApp</a>`);
      window.open(link, '_blank', 'noopener');
    } catch (error) {
      refresh();
      message(esc(error.message), true);
    }
  });

  date.min = R.toDateStr();
  date.value = firstOpenDate();
  document.addEventListener('ax:catalog', refresh);
  S.onChange(refresh);
  refresh();
})();
