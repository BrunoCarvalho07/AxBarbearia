/** Testes das regras de negócio: node --test tests/ */
const test = require('node:test');
const assert = require('node:assert');
require('../assets/js/core/rules.js');
const R = globalThis.AXRules;

const plan = { id: 'p', price: 100, covers: ['corte'] };
const corte = { price: 45, includes: ['corte'] };
const combo = { price: 70, includes: ['corte', 'barba'] };
const client = { planId: 'p', subStatus: 'active', paidUntil: '2026-12-31' };

test('telefone é normalizado e validado', () => {
  assert.equal(R.phoneDigits('+55 (11) 98888-7777'), '11988887777');
  assert.ok(R.validPhone('(11) 98888-7777'));
  assert.ok(!R.validPhone('98888-7777'));
});

test('soma de dias atravessa mês e ano', () => {
  assert.equal(R.addDays('2026-12-16', 29), '2027-01-14');
  assert.equal(R.addDays('2027-03-01', -1), '2027-02-28');
});

test('situação da assinatura', () => {
  assert.equal(R.subscriptionState(client, '2026-12-31'), 'active');
  assert.equal(R.subscriptionState(client, '2027-01-01'), 'expired');
  assert.equal(R.subscriptionState({ ...client, subStatus: 'pending' }), 'pending');
  assert.equal(R.subscriptionState({}), 'none');
});

test('plano cobre apenas o que está incluído', () => {
  assert.deepEqual(R.quote({ client, plan, service: corte, date: '2026-12-20' }), { covered: true, price: 0, reason: null });
  assert.deepEqual(R.quote({ client, plan, service: combo, date: '2026-12-20' }), { covered: false, price: 70, reason: 'not-covered' });
  assert.equal(R.quote({ client, plan, service: corte, date: '2027-01-05' }).price, 45);
  assert.equal(R.quote({ client, plan, service: corte, date: '2026-12-20', useBenefit: false }).price, 45);
});

test('contagem do mês ignora cancelados e outros meses', () => {
  const base = { phone: '11988887777', time: '10:30', status: 'done' };
  const list = [{ ...base, date: '2026-12-02' }, { ...base, date: '2026-12-09', status: 'cancelled' }, { ...base, date: '2025-12-02' }];
  assert.equal(R.monthVisits(list, '(11) 98888-7777', '2026-12').length, 1);
});

test('horários passados, fechados, ocupados e bloqueados', () => {
  const ctx = { hours: { 3: ['10:30', '11:30', '12:30'] }, date: '2026-12-16', now: new Date(2026, 11, 16, 11, 0),
    appointments: [{ date: '2026-12-16', time: '12:30', status: 'confirmed' }], blocked: [] };
  assert.equal(R.slotProblem({ ...ctx, time: '10:30' }), 'past');
  assert.equal(R.slotProblem({ ...ctx, time: '12:30' }), 'taken');
  assert.equal(R.slotProblem({ ...ctx, time: '11:30' }), null);
  assert.equal(R.slotProblem({ ...ctx, time: '09:00' }), 'closed');
  assert.equal(R.slotProblem({ ...ctx, time: '11:30', blocked: [{ date: ctx.date, time: '11:30' }] }), 'blocked');
});

test('receita recorrente soma só assinaturas em dia', () => {
  const list = [client, { ...client, paidUntil: '2026-01-01' }, { ...client, subStatus: 'pending' }];
  assert.equal(R.mrr(list, [plan], '2026-12-16'), 100);
});

test('limite de usos vale por período de 30 dias', () => {
  const member = { ...client, phone: '11988887777', since: '2026-12-02', paidUntil: '2027-01-30' };
  const four = ['2026-12-02', '2026-12-09', '2026-12-16', '2026-12-23'].map((date, i) => ({ id: String(i), date, covered: true, status: 'done', phone: member.phone }));
  const base = { client: member, plan: { ...plan, limit: 4 }, service: corte, appointments: four };
  assert.equal(R.quote({ ...base, date: '2026-12-30' }).reason, 'limit');
  assert.equal(R.quote({ ...base, date: '2027-01-02' }).covered, true); // período seguinte
  assert.equal(R.quote({ ...base, date: '2026-12-01' }).covered, false); // antes da ativação
});
