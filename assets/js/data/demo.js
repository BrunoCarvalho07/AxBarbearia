/**
 * AX BARBEARIA · DADOS DE DEMONSTRAÇÃO
 * Carregados uma única vez quando AX_CONFIG.demoData = true.
 * Nomes e telefones são fictícios; remova pelo painel (Ajustes).
 */
(() => {
  const R = window.AXRules, db = window.AXStorage;
  if (!window.AX_CONFIG.demoData || window.AX_CONFIG.supabase?.url || db.read('demo_seeded', false)) return;

  const today = R.toDateStr(), now = new Date();
  const day = offset => R.toDateStr(new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset));
  const client = (n, name, planId, subStatus, paidUntil) =>
    ({ id: `CLI-demo${n}`, name, phone: `1190000000${n}`, planId, subStatus, paidUntil, since: paidUntil ? R.addDays(paidUntil, -29) : null, createdAt: today, demo: true });
  const visit = (n, offset, time, serviceId, service, price, covered, status, who) =>
    ({ id: `AX-demo${n}`, serviceId, service, date: day(offset), time, clientName: who.name, phone: who.phone, price, covered, planId: covered ? who.planId : null, status, notes: '', demo: true });

  const rafa = client(1, 'Rafael (exemplo)', 'plano-black', 'active', R.addDays(today, 20));
  const bruno = client(2, 'Diego (exemplo)', 'plano-corte', 'active', day(-3));      // vencido
  const andre = client(3, 'André (exemplo)', 'plano-corte', 'pending', null);
  const joao = client(4, 'João (exemplo)', null, null, null);

  db.write('clients', [...db.read('clients', []), rafa, bruno, andre, joao]);
  db.write('appointments', [...db.read('appointments', []),
    visit(1, -7, '11:30', 'combo2', 'Combo 2 · Corte e barba', 0, true, 'done', rafa),
    visit(2, 0, '14:30', 'corte', 'Corte', 0, true, 'confirmed', rafa),
    visit(3, 0, '16:30', 'barba', 'Barba', 45, false, 'pending', joao),
    visit(4, 1, '10:30', 'corte', 'Corte', 45, false, 'confirmed', bruno)
  ]);
  db.write('demo_seeded', true);
})();
