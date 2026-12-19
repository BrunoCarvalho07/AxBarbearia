/**
 * AX BARBEARIA · AGENDAMENTO
 * Horários livres, identificação do assinante, resumo e envio ao WhatsApp.
 */
(() => {
  const S = window.AXStore, R = window.AXRules, U = window.AXUtils, C = window.AX_CONFIG;
  const { $, esc, money } = U;
  const form = $('bookingForm'), date = $('bookDate'), phone = $('bookPhone'), name = $('bookName'), box = $('memberBox');
  let time = '', useBenefit = true;
  const DAYS = C.bookingDays || 30; // quantos dias à frente o cliente pode agendar

  /** Primeira data (a partir de hoje) com algum horário livre. */
  function firstOpenDate() {
    for (let i = 0; i <= DAYS; i++) {
      const d = new Date(); d.setDate(d.getDate() + i);
      const day = R.toDateStr(d);
      if ((C.hours[d.getDay()] || []).some(t => !S.slotProblem(day, t))) return day;
    }
    return R.toDateStr();
  }

  /** Faixa com os próximos 30 dias: dia fechado ou sem horário livre fica apagado. */
  function renderDays() {
    const names = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    let html = '';
    for (let i = 0; i <= DAYS; i++) {
      const d = new Date(); d.setDate(d.getDate() + i);
      const day = R.toDateStr(d), open = (C.hours[d.getDay()] || []).some(t => !S.slotProblem(day, t));
      html += `<button type="button" class="day${day === date.value ? ' on' : ''}" data-day="${day}" aria-pressed="${day === date.value}" ${open ? '' : 'disabled'}>
        <small>${i === 0 ? 'hoje' : names[d.getDay()]}</small><strong>${d.getDate()}</strong><small>${months[d.getMonth()]}</small></button>`;
    }
    const strip = $('dayStrip');
    const keep = strip.scrollLeft;
    strip.innerHTML = html;
    strip.scrollLeft = keep;
    if (!strip.dataset.placed) { strip.dataset.placed = '1'; strip.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  }

  function renderSlots() {
    const times = date.value ? C.hours[R.parseDate(date.value).getDay()] || [] : [];
    if (time && S.slotProblem(date.value, time)) time = '';
    $('dayNote').textContent = times.length ? '' : 'fechado nesse dia';
    $('slots').innerHTML = times.length
      ? times.map(t => `<button type="button" class="slot" data-time="${t}" aria-pressed="${t === time}" ${S.slotProblem(date.value, t) ? 'disabled' : ''}>${t}</button>`).join('')
      : `<p>${esc(C.hoursLabel)}</p>`;
  }

  /** Situação do cliente (plano, usos, valor) para o telefone, serviço e data escolhidos. */
  let info = null, requestId = 0;
  async function loadInfo() {
    const id = ++requestId; // descarta respostas antigas se o cliente continuar digitando
    const result = await S.memberInfo({ phone: phone.value, date: date.value, serviceId: $('bookService').value, useBenefit });
    if (id !== requestId) return;
    info = result;
    renderMember();
    renderSummary();
  }

  /** Mostra plano e uso do mês quando o WhatsApp informado é de um assinante. */
  function renderMember() {
    if (!info?.found) { box.hidden = true; box.innerHTML = ''; return; }
    const service = S.service($('bookService').value), q = info.quote;
    const month = R.monthKey(date.value || R.toDateStr());
    const used = info.monthCount
      ? `Você já tem ${info.monthCount} horário(s) em ${U.monthName(month + '-01')}.`
      : `Nenhum horário em ${U.monthName(month + '-01')} ainda.`;
    const label = { active: ['ok', 'Assinatura ativa'], pending: ['warn', 'Aguardando pagamento'], expired: ['bad', 'Assinatura vencida'], cancelled: ['bad', 'Assinatura cancelada'] }[info.state];
    let choice = '', usage = '';
    if (info.state === 'active') {
      if (info.maxUses) usage = `<p>Plano: ${info.uses} de ${info.maxUses} usos, válido até ${U.dateBR(info.paidUntil)}.</p>`;
      choice = q.covered || (!q.reason && info.coversService)
        ? `<label><input type="radio" name="benefit" value="yes" ${useBenefit ? 'checked' : ''}> Usar meu plano (R$ 0)</label>
           <label><input type="radio" name="benefit" value="no" ${useBenefit ? '' : 'checked'}> Pagar como avulso (${money(service?.price)})</label>`
        : `<p>${q.reason === 'limit' ? 'Você já usou todos os atendimentos deste período.' : 'Seu plano não cobre este serviço.'} Valor avulso: ${money(service?.price)}.</p>`;
    }
    box.hidden = false;
    box.innerHTML = `<span class="badge badge-${label[0]}">${label[1]}</span> <strong>${esc(info.planName || 'Plano')}</strong><p>${used}</p>${usage}${choice}`;
  }

  function renderSummary() {
    const service = S.service($('bookService').value);
    $('sumService').textContent = service ? U.serviceName(service) : '-';
    $('sumWhen').textContent = time ? `${U.dateBR(date.value)} às ${time}` : 'Escolha um horário';
    // Sem plano (ou sem resposta ainda) vale o preço cheio do serviço
    const q = info?.quote || { covered: false, price: service?.price || 0 };
    $('sumPrice').textContent = q.covered ? 'R$ 0 (plano)' : money(q.price);
  }

  const refresh = () => { renderDays(); renderSlots(); renderSummary(); loadInfo(); };

  function message(text, error = false) {
    const el = $('bookFeedback');
    el.className = `feedback${error ? ' error' : ''}`;
    el.innerHTML = text;
  }

  form.addEventListener('input', e => {
    if (e.target.name === 'benefit') useBenefit = e.target.value === 'yes';
    if (e.target === date) time = '';
    message('');
    if (e.target === date || e.target.id === 'bookService' || e.target === phone || e.target.name === 'benefit') refresh();
    else renderSummary();
  });

  // Toque em um dia da faixa preenche a data
  $('dayStrip').addEventListener('click', e => {
    const b = e.target.closest('[data-day]');
    if (!b || b.disabled) return;
    date.value = b.dataset.day;
    date.dispatchEvent(new Event('input', { bubbles: true }));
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
  date.max = R.addDays(R.toDateStr(), DAYS);
  date.value = firstOpenDate();
  document.addEventListener('ax:catalog', refresh);
  S.onChange(refresh);
  refresh();
})();
