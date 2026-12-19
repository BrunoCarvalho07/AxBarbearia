-- ============================================================================
-- AX BARBEARIA · ATUALIZAR HORÁRIOS DE FUNCIONAMENTO
-- Para quem JÁ criou o banco. Supabase > SQL Editor > New query > cole tudo > Run.
-- Terça a sexta: 9h às 19h (último horário 19:00). Sábado: 9h às 17h.
-- Agendamentos já feitos não são apagados.
-- ============================================================================
delete from hours;

insert into hours (weekday, slot)
select d, t from (values (2), (3), (4), (5)) w(d),
  unnest(array['09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00']) t;

insert into hours (weekday, slot)
select 6, t from unnest(array['09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00']) t;

select weekday, count(*) as horarios, min(slot) as abre, max(slot) as ultimo from hours group by weekday order by weekday;
