/**
 * AX BARBEARIA · PAINEL: faturamento
 *
 * - Destaque do mês: soma das sessões confirmadas (e concluídas) do mês até agora.
 * - Filtro por período: quantidade e valor dos cortes confirmados e dos planos recebidos.
 *
 * Como o valor é calculado:
 *   Avulso (pago na hora): soma do preço de cada sessão confirmada/concluída.
 *   Sessão de plano: conta como sessão, mas vale R$ 0 (o dinheiro entra na mensalidade).
 *   Plano: cada ciclo de 30 dias conta uma mensalidade, na data em que o ciclo começou,
 *   pelo preço atual do plano.
 */
(() => {
  const A = window.AXAdmin, S = window.AXStore, R = window.AXRules, U = window.AXUtils;
  const { $, esc, money } = U;
  const from = $('finFrom'), to = $('finTo');

  const monthStart = date => `${R.monthKey(date)}-01`;
  const lastMonth = () => { const d = R.parseDate(monthStart(R.toDateStr())); d.setDate(0); return d; };

  /** Sessões confirmadas ou concluídas no período (exemplos de demonstração ficam de fora). */
  const sessions = (a, b) => S.appointments().filter(x => !x.demo && (x.status === 'confirmed' || x.status === 'done') && x.date >= a && x.date <= b);

  /** Mensalidades de plano cujo ciclo de 30 dias começou no período. */
  function planPayments(a, b) {
    const plans = S.catalog().plans, list = [];
    S.clients().filter(c => !c.demo && c.planId && c.paidUntil).forEach(c => {
      const price = plans.find(p => p.id === c.planId)?.price || 0;
      let end = c.paidUntil;
      for (let i = 0; i < 60; i++) {
        const start = R.addDays(end, 1 - R.PLAN_DAYS);
        if (c.since && start < c.since) break;
        if (start >= a && start <= b) list.push({ client: c.name, start, price });
        if (!c.since) break;
        end = R.addDays(end, -R.PLAN_DAYS);
      }
    });
    return list;
  }

  /** Números de um período: sessões, avulsas, de plano e mensalidades. */
  function summary(a, b) {
    const all = sessions(a, b), walkin = all.filter(x => !x.covered), member = all.filter(x => x.covered), plans = planPayments(a, b);
    const walkinValue = walkin.reduce((s, x) => s + Number(x.price || 0), 0), planValue = plans.reduce((s, x) => s + x.price, 0);
    return { all, walkin, member, plans, walkinValue, planValue, total: walkinValue + planValue };
  }

  const card = (label, value, hint = '') => `<div class="card"><small>${label}</small><strong>${value}</strong>${hint ? `<small>${hint}</small>` : ''}</div>`;

  function render() {
    const today = R.toDateStr(), m = summary(monthStart(today), today);
    $('finMonth').innerHTML = `<h3>${esc(U.monthName(today))}, até hoje</h3><div class="cards">
      ${card('Sessões confirmadas no mês', m.all.length, `${m.walkin.length} avulsas · ${m.member.length} de plano`)}
      ${card('Valor das sessões (avulsas)', money(m.walkinValue))}
      ${card('Mensalidades de planos', money(m.planValue), `${m.plans.length} recebida(s)`)}
      ${card('Total até o momento', money(m.total))}</div>`;

    const a = from.value, b = to.value;
    if (!a || !b || a > b) { $('finResult').innerHTML = '<p>Escolha um período válido (data inicial antes da final).</p>'; return; }
    const r = summary(a, b), byService = {};
    r.all.forEach(x => { const k = x.service || x.serviceId; (byService[k] ||= { n: 0, v: 0, plan: 0 })[x.covered ? 'plan' : 'n']++; byService[k].v += x.covered ? 0 : Number(x.price || 0); });
    const rows = Object.entries(byService).sort((p, q) => q[1].v - p[1].v);
    $('finResult').innerHTML = `<h3>${U.dateBR(a)} a ${U.dateBR(b)}</h3><div class="cards">
      ${card('Cortes e serviços confirmados', r.all.length, `${r.walkin.length} avulsos · ${r.member.length} de plano`)}
      ${card('Valor dos avulsos', money(r.walkinValue))}
      ${card('Planos recebidos', money(r.planValue), `${r.plans.length} mensalidade(s)`)}
      ${card('Total no período', money(r.total))}</div>
      ${rows.length ? `<table class="fin-table"><thead><tr><th>Serviço</th><th>Avulsos</th><th>De plano</th><th>Valor</th></tr></thead><tbody>
        ${rows.map(([name, x]) => `<tr><td>${esc(name)}</td><td>${x.n}</td><td>${x.plan}</td><td>${money(x.v)}</td></tr>`).join('')}</tbody></table>` : '<p>Nenhuma sessão confirmada nesse período.</p>'}
      ${r.plans.length ? `<details><summary>Mensalidades do período (${r.plans.length})</summary><ul>${r.plans.map(p => `<li>${esc(p.client)} · início em ${U.dateBR(p.start)} · ${money(p.price)}</li>`).join('')}</ul></details>` : ''}`;
  }

  function setRange(a, b) { from.value = a; to.value = b; render(); }
  from.addEventListener('input', render);
  to.addEventListener('input', render);
  $('finThisMonth').addEventListener('click', () => setRange(monthStart(R.toDateStr()), R.toDateStr()));
  $('finLastMonth').addEventListener('click', () => { const e = lastMonth(); setRange(monthStart(R.toDateStr(e)), R.toDateStr(e)); });
  $('finLast7').addEventListener('click', () => setRange(R.addDays(R.toDateStr(), -6), R.toDateStr()));

  setRange(monthStart(R.toDateStr()), R.toDateStr());
  A.render.push(render);
})();
