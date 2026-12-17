/**
 * AX BARBEARIA · PAINEL: agenda
 * Lista com filtros, mudança de status, reagendamento, encaixe e bloqueios.
 */
(() => {
  const A = window.AXAdmin, S = window.AXStore, R = window.AXRules, U = window.AXUtils, C = window.AX_CONFIG;
  const { $, esc, money } = U;
  const STATUS = { pending: ['warn', 'Aguardando'], confirmed: ['gold', 'Confirmado'], done: ['ok', 'Concluído'], cancelled: ['bad', 'Cancelado'] };
  const button = (act, id, label, kind = '') => `<button class="btn btn-sm ${kind}" data-act="${act}" data-id="${esc(id)}">${label}</button>`;

  function filtered() {
    const today = R.toDateStr(), period = $('fPeriod').value, status = $('fStatus').value, type = $('fType').value;
    const list = S.appointments().filter(a =>
      (period === 'today' ? a.date === today : period === 'next' ? a.date > today : a.date < today)
      && (!status || a.status === status)
      && (!type || (type === 'member') === isMember(a)));
    list.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    return period === 'past' ? list.reverse() : list;
  }
  const isMember = a => a.covered || R.subscriptionState(S.clientByPhone(a.phone), a.date) === 'active';

  function row(a) {
    const [color, label] = STATUS[a.status];
    const visits = R.monthVisits(S.appointments(), a.phone, R.monthKey(a.date)).length;
    const open = a.status === 'pending' || a.status === 'confirmed';
    const hello = `Olá, ${a.clientName}! Aqui é da AX Barbearia, sobre seu horário de ${U.dateBR(a.date)} às ${a.time}.`;
    return `<article class="item">
      <header>
        <h3>${esc(a.time)} · ${esc(a.clientName)}</h3>
        <div class="tags">
          <span class="badge badge-${color}">${label}</span>
          <span class="badge ${isMember(a) ? 'badge-gold' : ''}">${isMember(a) ? 'Assinante' : 'Avulso'}</span>
          ${visits > 1 ? `<span class="badge badge-warn">${visits}x no mês</span>` : ''}
          ${a.demo ? '<span class="badge">Exemplo</span>' : ''}
        </div>
      </header>
      <p>${U.dateBR(a.date)} · ${esc(a.service)} · ${a.covered ? 'Incluso no plano' : money(a.price)}${a.phone ? ` · ${esc(U.phoneBR(a.phone))}` : ''}</p>
      ${a.notes ? `<p>Obs.: ${esc(a.notes)}</p>` : ''}
      <div class="actions">
        ${a.status === 'pending' || a.status === 'cancelled' ? button('confirm', a.id, 'Confirmar') : ''}
        ${open ? button('done', a.id, 'Concluir atendimento', 'btn-gold') + button('reschedule', a.id, 'Reagendar') + button('cancel', a.id, 'Cancelar', 'btn-danger') : ''}
        ${R.validPhone(a.phone) ? `<a class="btn btn-sm" href="${esc(U.waLink('55' + a.phone, hello))}" target="_blank" rel="noopener noreferrer">WhatsApp</a>` : ''}
      </div>
    </article>`;
  }

  function renderBlocks() {
    const date = $('blockDate').value;
    const times = date ? C.hours[R.parseDate(date).getDay()] || [] : [];
    $('blockSlots').innerHTML = times.map(t => `<button class="btn btn-sm" data-act="block" data-time="${t}" aria-pressed="${S.blocked().some(b => b.date === date && b.time === t)}">${t}</button>`).join('') || '<span class="hint">Barbearia fechada nesse dia.</span>';
  }

  function render() {
    $('bookings').innerHTML = filtered().map(row).join('') || '<p class="empty">Nenhum agendamento com esses filtros.</p>';
    renderBlocks();
  }

  const timeOptions = date => (C.hours[R.parseDate(date).getDay()] || []).map(t => `<option>${t}</option>`).join('') || '<option value="">Fechado</option>';

  Object.assign(A.actions, {
    confirm: ({ id }) => S.setStatus(id, 'confirmed'),
    done: ({ id }) => S.setStatus(id, 'done'),
    cancel: ({ id }) => confirm('Cancelar este agendamento?') && S.setStatus(id, 'cancelled'),
    block: ({ time }) => S.toggleBlock($('blockDate').value, time),
    reschedule({ id }) {
      const a = S.appointments().find(x => x.id === id), today = R.toDateStr();
      const date = a.date < today ? today : a.date;
      A.modal('Reagendar', `<label>Nova data<input type="date" name="date" min="${today}" value="${date}" required></label>
        <label>Horário<select name="time">${timeOptions(date)}</select></label>`, v => S.reschedule(id, v.date, v.time));
      const form = $('modalForm');
      form.elements.date.addEventListener('change', e => { form.elements.time.innerHTML = timeOptions(e.target.value); });
    },
    'new-booking'() {
      const services = S.catalog().services.filter(s => s.active);
      A.modal('Encaixe', `<label>Nome<input name="name" required></label>
        <label>WhatsApp com DDD<input name="phone" type="tel"></label>
        <label>Serviço<select name="serviceId">${services.map(s => `<option value="${esc(s.id)}">${esc(U.serviceName(s))} · ${money(s.price)}</option>`).join('')}</select></label>
        <label>Data<input type="date" name="date" value="${R.toDateStr()}" required></label>
        <label>Horário (qualquer)<input type="time" name="time" required></label>`, async v => {
        if (!v.name.trim() || !v.date || !v.time) throw new Error('Preencha nome, data e horário.');
        if (v.phone && !R.validPhone(v.phone)) throw new Error('Telefone inválido: use DDD + número.');
        const busy = S.appointments().some(a => !a.demo && a.status !== 'cancelled' && a.date === v.date && a.time === v.time);
        if (busy && !confirm('Já existe atendimento nesse horário. Encaixar mesmo assim?')) throw new Error('Encaixe não salvo.');
        await S.book({ ...v, name: v.name.trim(), status: 'confirmed', fitIn: true });
      });
    }
  });

  $('blockDate').value = R.toDateStr();
  $('blockDate').addEventListener('change', renderBlocks);
  ['fPeriod', 'fStatus', 'fType'].forEach(id => $(id).addEventListener('change', render));
  A.render.push(render);
})();
