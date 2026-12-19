-- ============================================================================
-- AX BARBEARIA · BANCO DE DADOS (Supabase / PostgreSQL)
--
-- Como usar: Supabase > SQL Editor > New query > cole TODO este arquivo > Run.
-- Pode rodar de novo sem perder dados (usa "if not exists" e "or replace").
--
-- ANTES DE RODAR: troque 'seu-email@exemplo.com' (no fim do arquivo) pelo
-- e-mail do barbeiro. Só esse e-mail enxerga os dados do painel.
-- ============================================================================

-- ---------------------------------------------------------------- TABELAS ---

-- E-mails com acesso ao painel
create table if not exists admin_emails (email text primary key);

-- Serviços avulsos e combos ("includes" = o que o serviço entrega)
create table if not exists services (
  id          text primary key,
  grp         text not null default 'single' check (grp in ('single', 'combo')),
  name        text not null,
  description text not null default '',
  price       numeric(10,2) not null check (price >= 0),
  includes    jsonb not null default '[]',
  active      boolean not null default true,
  sort        int not null default 0
);

-- Planos do Clube AX ("covers" = o que sai por R$ 0; max_uses 0 = sem limite)
create table if not exists plans (
  id          text primary key,
  name        text not null,
  description text not null default '',
  price       numeric(10,2) not null check (price >= 0),
  covers      jsonb not null default '[]',
  max_uses    int not null default 0 check (max_uses >= 0),
  featured    boolean not null default false,
  active      boolean not null default true,
  benefits    jsonb not null default '[]',
  sort        int not null default 0
);

-- Horários de atendimento: weekday 0 = domingo ... 6 = sábado
create table if not exists hours (
  weekday int not null check (weekday between 0 and 6),
  slot    text not null check (slot ~ '^\d{2}:\d{2}$'),
  primary key (weekday, slot)
);

-- Configurações soltas (ex.: lista de químicas)
create table if not exists settings (key text primary key, value jsonb not null);

-- Clientes (o telefone, só com números e sem o 55, identifica o cliente)
create table if not exists clients (
  id          text primary key,
  name        text not null,
  phone       text not null unique check (phone ~ '^\d{10,11}$'),
  document    text,
  plan_id     text references plans(id),
  sub_status  text check (sub_status in ('pending', 'active', 'cancelled')),
  paid_until  date,
  since       date,
  created_at  date not null default ((now() at time zone 'America/Sao_Paulo')::date)
);

create table if not exists appointments (
  id           text primary key,
  service_id   text not null,
  service_name text not null,
  date         date not null,
  time         text not null check (time ~ '^\d{2}:\d{2}$'),
  client_name  text not null,
  phone        text not null default '',
  notes        text not null default '',
  price        numeric(10,2) not null default 0,
  covered      boolean not null default false,
  plan_id      text,
  status       text not null default 'pending' check (status in ('pending', 'confirmed', 'done', 'cancelled')),
  fit_in       boolean not null default false,   -- encaixe feito pelo barbeiro
  created_at   timestamptz not null default now()
);

-- Garantia final contra horário duplo, mesmo com dois cliques ao mesmo tempo
create unique index if not exists appointments_one_per_slot
  on appointments (date, time) where status <> 'cancelled' and not fit_in;
create index if not exists appointments_phone on appointments (phone, date);

-- Horários bloqueados pelo barbeiro
create table if not exists blocked_slots (
  date date not null,
  time text not null,
  primary key (date, time)
);

-- ------------------------------------------------------------ PERMISSÕES ---
-- Ninguém de fora lê clientes ou agendamentos. O site público só usa as
-- funções (RPC) mais abaixo, que devolvem o mínimo necessário.

revoke all on all tables in schema public from anon, authenticated;
alter table admin_emails   enable row level security;
alter table services       enable row level security;
alter table plans          enable row level security;
alter table hours          enable row level security;
alter table settings       enable row level security;
alter table clients        enable row level security;
alter table appointments   enable row level security;
alter table blocked_slots  enable row level security;

-- Quem é o barbeiro? (e-mail do login está na lista admin_emails)
create or replace function ax_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admin_emails where email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
revoke execute on function ax_is_admin() from public;
grant execute on function ax_is_admin() to anon, authenticated;

-- Catálogo, horários e configurações: qualquer visitante lê; só o barbeiro altera
grant select on services, plans, hours, settings to anon, authenticated;
grant insert, update, delete on services, plans, hours, settings to authenticated;
drop policy if exists services_read on services;  create policy services_read on services for select using (active or ax_is_admin());
drop policy if exists plans_read on plans;        create policy plans_read on plans for select using (active or ax_is_admin());
drop policy if exists hours_read on hours;        create policy hours_read on hours for select using (true);
drop policy if exists settings_read on settings;  create policy settings_read on settings for select using (true);
drop policy if exists services_write on services; create policy services_write on services for all to authenticated using (ax_is_admin()) with check (ax_is_admin());
drop policy if exists plans_write on plans;       create policy plans_write on plans for all to authenticated using (ax_is_admin()) with check (ax_is_admin());
drop policy if exists hours_write on hours;       create policy hours_write on hours for all to authenticated using (ax_is_admin()) with check (ax_is_admin());
drop policy if exists settings_write on settings; create policy settings_write on settings for all to authenticated using (ax_is_admin()) with check (ax_is_admin());

-- Dados dos clientes: somente o barbeiro
grant select, insert, update, delete on clients, appointments, blocked_slots to authenticated;
drop policy if exists clients_admin on clients;           create policy clients_admin on clients for all to authenticated using (ax_is_admin()) with check (ax_is_admin());
drop policy if exists appointments_admin on appointments; create policy appointments_admin on appointments for all to authenticated using (ax_is_admin()) with check (ax_is_admin());
drop policy if exists blocked_admin on blocked_slots;     create policy blocked_admin on blocked_slots for all to authenticated using (ax_is_admin()) with check (ax_is_admin());
-- admin_emails: sem política = ninguém lê pela API (só você, pelo SQL Editor)

-- ------------------------------------------------------ REGRAS DE NEGÓCIO ---
-- Espelham assets/js/core/rules.js. Se mudar uma, mude a outra.

create or replace function ax_today() returns date language sql stable as $$
  select (now() at time zone 'America/Sao_Paulo')::date;
$$;

-- Só os dígitos, sem o código do país (55)
create or replace function ax_phone(p text) returns text language sql immutable as $$
  select case when length(regexp_replace(coalesce(p, ''), '\D', '', 'g')) >= 12
                   and regexp_replace(coalesce(p, ''), '\D', '', 'g') like '55%'
              then substr(regexp_replace(coalesce(p, ''), '\D', '', 'g'), 3)
              else regexp_replace(coalesce(p, ''), '\D', '', 'g') end;
$$;

-- 'none' | 'pending' | 'active' | 'expired' | 'cancelled'
create or replace function ax_state(c clients, d date) returns text language sql immutable as $$
  select case when c.id is null or c.plan_id is null then 'none'
              when c.sub_status is distinct from 'active' then coalesce(c.sub_status, 'none')
              when c.paid_until >= d then 'active'
              else 'expired' end;
$$;

-- Usos do plano no período de 30 dias em que a data cai
create or replace function ax_uses(c clients, d date) returns int language plpgsql stable as $$
declare v_end date := c.paid_until;
begin
  if v_end is null then return 0; end if;
  while d <= v_end - 30 loop v_end := v_end - 30; end loop;
  return (select count(*) from appointments a
           where a.covered and a.status <> 'cancelled' and a.phone = c.phone
             and a.date between v_end - 29 and v_end);
end $$;

-- Preço do atendimento. reason: null | 'not-covered' | 'limit'
create or replace function ax_quote(c clients, s services, d date, use_benefit boolean)
returns jsonb language plpgsql stable as $$
declare p plans;
begin
  if ax_state(c, d) <> 'active' or (c.since is not null and d < c.since) then
    return jsonb_build_object('covered', false, 'price', s.price, 'reason', null);
  end if;
  select * into p from plans where id = c.plan_id;
  if not found or not (p.covers @> s.includes) or jsonb_array_length(s.includes) = 0 then
    return jsonb_build_object('covered', false, 'price', s.price, 'reason', 'not-covered');
  end if;
  if p.max_uses > 0 and ax_uses(c, d) >= p.max_uses then
    return jsonb_build_object('covered', false, 'price', s.price, 'reason', 'limit');
  end if;
  if use_benefit then return jsonb_build_object('covered', true, 'price', 0, 'reason', null); end if;
  return jsonb_build_object('covered', false, 'price', s.price, 'reason', null);
end $$;

-- ---------------------------------------------------- FUNÇÕES PÚBLICAS -----
-- Únicas portas do site público. Cada uma valida tudo no servidor.

-- Horários ocupados e bloqueados (sem nome nem telefone de ninguém)
create or replace function ax_taken_slots(p_from date default null) returns jsonb
language sql stable security definer set search_path = public as $$
  with f as (select coalesce(p_from, ax_today()) as d)
  select jsonb_build_object(
    'taken',   coalesce((select jsonb_agg(jsonb_build_object('date', a.date, 'time', a.time))
                          from appointments a, f where a.status <> 'cancelled' and not a.fit_in and a.date between f.d and f.d + 90), '[]'),
    'blocked', coalesce((select jsonb_agg(jsonb_build_object('date', b.date, 'time', b.time))
                          from blocked_slots b, f where b.date between f.d and f.d + 90), '[]'));
$$;

-- Situação do plano de quem digitou o telefone (sem devolver nome nem histórico)
create or replace function ax_member_info(p_phone text, p_date date, p_service text, p_use_benefit boolean default true)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare c clients; s services; p plans; st text; q jsonb; ph text := ax_phone(p_phone);
begin
  select * into s from services where id = p_service and active;
  if ph !~ '^\d{10,11}$' then return jsonb_build_object('found', false); end if;
  select * into c from clients where phone = ph;
  if not found then return jsonb_build_object('found', false); end if;
  st := ax_state(c, p_date);
  if st = 'none' then return jsonb_build_object('found', false); end if;
  select * into p from plans where id = c.plan_id;
  q := case when s.id is null then jsonb_build_object('covered', false, 'price', 0, 'reason', null)
            else ax_quote(c, s, p_date, p_use_benefit) end;
  return jsonb_build_object(
    'found', true, 'state', st, 'planName', p.name, 'maxUses', p.max_uses,
    'uses', case when st = 'active' then ax_uses(c, p_date) else 0 end,
    'paidUntil', c.paid_until,
    'monthCount', (select count(*) from appointments a where a.phone = ph and a.status <> 'cancelled'
                     and to_char(a.date, 'YYYY-MM') = to_char(p_date, 'YYYY-MM')),
    'coversService', case when s.id is null then false else p.covers @> s.includes end,
    'quote', q);
end $$;

-- Cria o agendamento (sempre "pending": o barbeiro confirma)
create or replace function ax_book(p_service text, p_date date, p_time text, p_name text, p_phone text,
                                   p_notes text default '', p_use_benefit boolean default true)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s services; c clients; q jsonb; ph text := ax_phone(p_phone); v_id text; v_now timestamp := now() at time zone 'America/Sao_Paulo';
  v_name text := btrim(coalesce(p_name, '')); v_notes text := left(btrim(coalesce(p_notes, '')), 140);
begin
  if char_length(v_name) < 2 or char_length(v_name) > 80 then raise exception 'AX:name'; end if;
  if ph !~ '^\d{10,11}$' then raise exception 'AX:phone'; end if;
  select * into s from services where id = p_service and active;
  if not found then raise exception 'AX:service'; end if;
  if p_date is null or not exists (select 1 from hours where weekday = extract(dow from p_date)::int and slot = p_time) then
    raise exception 'AX:closed'; end if;
  if p_date < v_now::date or (p_date = v_now::date and p_time <= to_char(v_now, 'HH24:MI')) then raise exception 'AX:past'; end if;
  if p_date > v_now::date + 90 then raise exception 'AX:far'; end if;
  if exists (select 1 from blocked_slots where date = p_date and time = p_time) then raise exception 'AX:blocked'; end if;
  -- freio simples contra quem tenta lotar a agenda com horários falsos
  if (select count(*) from appointments where phone = ph and status in ('pending', 'confirmed') and date >= v_now::date) >= 5 then
    raise exception 'AX:too_many'; end if;

  select * into c from clients where phone = ph;
  q := ax_quote(c, s, p_date, coalesce(p_use_benefit, true));
  v_id := 'AX-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10);
  begin
    insert into appointments (id, service_id, service_name, date, time, client_name, phone, notes, price, covered, plan_id, status)
    values (v_id, s.id, case when s.grp = 'combo' then s.name || ' · ' || s.description else s.name end, p_date, p_time, v_name, ph, v_notes,
            (q ->> 'price')::numeric, (q ->> 'covered')::boolean, case when (q ->> 'covered')::boolean then c.plan_id end, 'pending');
  exception when unique_violation then raise exception 'AX:taken';
  end;
  insert into clients (id, name, phone) values ('CLI-' || substr(md5(random()::text), 1, 10), v_name, ph) on conflict (phone) do nothing;
  return jsonb_build_object('id', v_id, 'service', s.name, 'date', p_date, 'time', p_time, 'clientName', v_name, 'phone', ph,
                            'notes', v_notes, 'price', (q ->> 'price')::numeric, 'covered', (q ->> 'covered')::boolean);
end $$;

-- Pedido de assinatura (nasce "pending" até o barbeiro receber o pagamento)
create or replace function ax_request_subscription(p_name text, p_phone text, p_document text, p_plan text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c clients; ph text := ax_phone(p_phone); v_name text := btrim(coalesce(p_name, ''));
        v_doc text := left(btrim(coalesce(p_document, '')), 80);
begin
  if char_length(v_name) < 3 or char_length(v_name) > 80 then raise exception 'AX:name'; end if;
  if ph !~ '^\d{10,11}$' then raise exception 'AX:phone'; end if;
  -- o documento só entra mascarado (CPF ***.123.***-**) ou como e-mail
  if v_doc !~ '^(CPF \*\*\*\.\d{3}\.\*\*\*-\*\*|[^\s@]+@[^\s@]+\.[^\s@]+)$' then raise exception 'AX:document'; end if;
  if not exists (select 1 from plans where id = p_plan and active) then raise exception 'AX:plan'; end if;
  select * into c from clients where phone = ph;
  if found and ax_state(c, ax_today()) = 'active' then raise exception 'AX:already_active'; end if;
  if found then
    update clients set plan_id = p_plan, sub_status = 'pending', paid_until = null, document = coalesce(document, v_doc) where phone = ph;
  else
    insert into clients (id, name, phone, document, plan_id, sub_status)
    values ('CLI-' || substr(md5(random()::text), 1, 10), v_name, ph, v_doc, p_plan, 'pending');
  end if;
  return jsonb_build_object('ok', true);
end $$;

revoke execute on function ax_taken_slots(date), ax_member_info(text, date, text, boolean),
  ax_book(text, date, text, text, text, text, boolean), ax_request_subscription(text, text, text, text) from public;
grant execute on function ax_taken_slots(date), ax_member_info(text, date, text, boolean),
  ax_book(text, date, text, text, text, text, boolean), ax_request_subscription(text, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------- DADOS INICIAIS ---

-- Terça a sexta, 9h às 19h (o último horário é às 19:00). Sábado, 9h às 17h.
insert into hours (weekday, slot)
select d, t from (values (2), (3), (4), (5)) w(d),
  unnest(array['09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00']) t
on conflict do nothing;
insert into hours (weekday, slot)
select 6, t from unnest(array['09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00']) t
on conflict do nothing;

insert into services (id, grp, name, description, price, includes, active, sort) values
 ('corte',       'single', 'Corte',       'Tesoura e máquina, acabamento na navalha.', 45, '["corte"]', true, 1),
 ('barba',       'single', 'Barba',       'Toalha quente, navalha e finalização.', 45, '["barba"]', true, 2),
 ('sobrancelha', 'single', 'Sobrancelha', 'Limpa e alinha sem mudar o desenho.', 20, '["sobrancelha"]', true, 3),
 ('combo1', 'combo', 'Combo 1', 'Corte, barba e sobrancelha', 90, '["corte","barba","sobrancelha"]', true, 4),
 ('combo2', 'combo', 'Combo 2', 'Corte e barba', 75, '["corte","barba"]', true, 5),
 ('combo3', 'combo', 'Combo 3', 'Corte e barba (1 pente, sem navalha)', 60, '["corte","barba"]', true, 6),
 ('combo4', 'combo', 'Combo 4', 'Corte e sobrancelha', 55, '["corte","sobrancelha"]', true, 7),
 ('combo5', 'combo', 'Combo 5', 'Barba, pezinho e sobrancelha', 65, '["barba","pezinho","sobrancelha"]', true, 8),
 ('combo6', 'combo', 'Combo 6', 'Barba e pezinho (acabamento do cabelo)', 50, '["barba","pezinho"]', true, 9),
 ('combo7', 'combo', 'Combo 7', 'Barba e sobrancelha', 55, '["barba","sobrancelha"]', true, 10),
 ('pigmentacao', 'single', 'Pigmentação de barba', 'Não consta nas tabelas atuais. Confirme o valor antes de ativar.', 40, '["pigmentacao"]', false, 11)
on conflict (id) do nothing;

insert into plans (id, name, description, price, covers, max_uses, featured, active, benefits, sort) values
 ('plano-corte', 'Plano Corte', '4 cortes em 30 dias.', 100, '["corte"]', 4, false, true,
  '["4 cortes no período","Válido por 30 dias","Horário marcado pelo site"]', 1),
 ('plano-black', 'Plano Corte + Barba', '4x cabelo e barba em 30 dias.', 200, '["corte","barba"]', 4, true, true,
  '["4 visitas de cabelo e barba","Válido por 30 dias","Horário marcado pelo site"]', 2),
 ('plano-barba', 'Plano Barba', 'Só barba, válido por 30 dias.', 0, '["barba"]', 4, false, false,
  '["4 barbas no período","Válido por 30 dias","Horário marcado pelo site"]', 3)
on conflict (id) do nothing;

insert into settings (key, value) values ('chemicals', '["Desondulação (botox)","Hidratação","Luzes","Platinado ou nevou"]')
on conflict (key) do nothing;

-- >>> TROQUE pelo e-mail do barbeiro (o mesmo que você vai cadastrar em Authentication > Users)
insert into admin_emails (email) values ('seu-email@exemplo.com') on conflict do nothing;
