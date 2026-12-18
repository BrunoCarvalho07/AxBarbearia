import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
const db = new PGlite();
await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth;
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  grant usage on schema public, auth to anon, authenticated; grant execute on function auth.jwt() to anon, authenticated;`);
let sql = fs.readFileSync(new URL('../supabase/schema.sql', import.meta.url).pathname + '', 'utf8').replaceAll('seu-email@exemplo.com', 'dono@ax.com');
await db.exec(sql); await db.exec(sql); // roda duas vezes: precisa ser repetível
console.log('schema ok (2x)');
const as = async (role, email, q, params) => { await db.exec(`set role ${role}; select set_config('request.jwt.claims', '${email ? JSON.stringify({email}) : ''}', false)`);
  try { return await db.query(q, params); } finally { await db.exec('reset role'); } };
const fail = async (role, email, q, params) => { try { await as(role, email, q, params); return 'NO-ERROR'; } catch (e) { return e.message; } };
const day = o => { const d = new Date(Date.now() - 3*3600e3); d.setUTCDate(d.getUTCDate() + o); return d.toISOString().slice(0, 10); };
const nextOpen = (from=1) => { for (let i=from;i<30;i++){ const d=new Date(day(i)+'T12:00:00Z').getUTCDay(); if ([3,4,5].includes(d)) return day(i);} };
const D = nextOpen();
let ok = 0; const t = (name, cond) => { console.log(cond ? 'ok  ' : 'FAIL', name); if (!cond) process.exitCode = 1; else ok++; };

// anon não lê dados de clientes
t('anon não lê clients', (await fail('anon', null, 'select * from clients')).includes('permission denied'));
t('anon não lê appointments', (await fail('anon', null, 'select * from appointments')).includes('permission denied'));
t('anon lê catálogo ativo', (await as('anon', null, 'select id from services')).rows.length === 10);
t('anon não vê serviço inativo', !(await as('anon', null, 'select id from services')).rows.some(r => r.id === 'pigmentacao'));
t('anon não escreve catálogo', (await fail('anon', null, "update services set price = 1")).includes('permission denied'));

// agendamento público
const book = (time = '10:30', ph = '(11) 98888-7777', svc = 'corte', date = D, benefit = true) => as('anon', null, 'select ax_book($1,$2,$3,$4,$5,$6,$7) r', [svc, date, time, 'Fulano', ph, 'obs', benefit]);
const r1 = (await book()).rows[0].r;
t('book cria pendente com preço cheio', r1.price == 45 && r1.covered === false && r1.id.startsWith('AX-'));
t('horário ocupado é recusado', (await fail('anon', null, 'select ax_book($1,$2,$3,$4,$5)', ['corte', D, '10:30', 'Outro', '11977776666'])).includes('AX:taken'));
t('fora do horário é recusado', (await fail('anon', null, 'select ax_book($1,$2,$3,$4,$5)', ['corte', D, '08:00', 'Outro', '11977776666'])).includes('AX:closed'));
t('passado é recusado', (await fail('anon', null, 'select ax_book($1,$2,$3,$4,$5)', ['corte', day(-7), '10:30', 'Outro', '11977776666'])).includes('AX:'));
t('telefone inválido recusado', (await fail('anon', null, 'select ax_book($1,$2,$3,$4,$5)', ['corte', D, '11:30', 'Outro', '123'])).includes('AX:phone'));
t('serviço inativo recusado', (await fail('anon', null, 'select ax_book($1,$2,$3,$4,$5)', ['pigmentacao', D, '11:30', 'Outro', '11977776666'])).includes('AX:service'));
const taken = (await as('anon', null, 'select ax_taken_slots() r')).rows[0].r;
t('taken_slots mostra só data e hora', taken.taken.length === 1 && Object.keys(taken.taken[0]).sort().join() === 'date,time');

// assinatura
t('pedido de assinatura', (await as('anon', null, "select ax_request_subscription('Maria Souza','11955554444','CPF ***.123.***-**','plano-black') r")).rows[0].r.ok);
t('documento cru (CPF inteiro) recusado', (await fail('anon', null, "select ax_request_subscription('Maria Souza','11955554444','12345678901','plano-black')")).includes('AX:document'));
const mi = async (ph, svc = 'corte', date = D, b = true) => (await as('anon', null, 'select ax_member_info($1,$2,$3,$4) r', [ph, date, svc, b])).rows[0].r;
t('pendente não dá benefício', (await mi('11955554444')).state === 'pending' && (await mi('11955554444')).quote.price == 45);
t('desconhecido: found false', (await mi('11900000000')).found === false);

// painel: só admin
t('usuário comum não lê clients', (await as('authenticated', 'intruso@x.com', 'select * from clients')).rows.length === 0);
t('usuário comum não escreve', (await fail('authenticated', 'intruso@x.com', "update services set price = 1")).length > 0 && (await as('authenticated','dono@ax.com','select price from services where id=$1',['corte'])).rows[0].price == 45);
t('admin lê clients', (await as('authenticated', 'dono@ax.com', 'select * from clients')).rows.length === 2);
t('admin vê inativos', (await as('authenticated', 'dono@ax.com', 'select id from services')).rows.length === 11);

// admin ativa o plano e testa limite
const until = day(29);
await as('authenticated', 'dono@ax.com', "update clients set sub_status='active', since=$1, paid_until=$2 where phone='11955554444'", [day(0), until]);
t('ativo cobre corte (R$ 0)', (await mi('11955554444')).quote.covered === true);
t('combo 5 não é coberto', (await mi('11955554444', 'combo5')).quote.reason === 'not-covered');
t('opção avulsa cobra', (await mi('11955554444', 'corte', D, false)).quote.price == 45);
const times = ['11:30', '12:30', '13:30', '14:30'];
const days = [D, nextOpen(Math.round((new Date(D) - new Date(day(0))) / 864e5) + 1)];
let covered = 0;
for (const [i, tm] of times.entries()) { const dd = i < 2 ? days[0] : days[1]; const r = (await book(tm, '11955554444', 'corte', dd)).rows[0].r; covered += r.covered ? 1 : 0; }
t('4 usos cobertos', covered === 4);
t('5º é avulso (limite)', (await mi('11955554444', 'corte', days[1])).quote.reason === 'limit');
const nxt = days[1] ? (await book('15:30', '11955554444', 'corte', days[1])).rows[0].r : null;
t('5º atendimento cobra R$ 45', nxt.covered === false && nxt.price == 45);
t('freio de agendamentos em aberto', (await fail('anon', null, 'select ax_book($1,$2,$3,$4,$5)', ['corte', days[1], '16:30', 'Maria', '11955554444'])).includes('AX:too_many'));
// admin: encaixe duplicado permitido, cancelamento libera o horário
await as('authenticated', 'dono@ax.com', "insert into appointments (id,service_id,service_name,date,time,client_name,fit_in) values ('E1','corte','Corte',$1,'10:30','Encaixe',true)", [D]);
await as('authenticated', 'dono@ax.com', "update appointments set status='cancelled' where id=$1", [r1.id]);
t('cancelado libera horário', (await book('10:30', '11944443333')).rows[0].r.id.startsWith('AX-'));
await as('authenticated', 'dono@ax.com', "insert into blocked_slots values ($1,'20:30')", [D]);
const bm = await fail('anon', null, 'select ax_book($1,$2,$3,$4,$5)', ['corte', D, '20:30', 'Xavier', '11933332222']); t('bloqueado é recusado: ' + bm.slice(0,60), bm.includes('AX:blocked'));
console.log(ok, 'verificações ok');
