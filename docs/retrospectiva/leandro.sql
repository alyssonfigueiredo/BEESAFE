-- Retrospectiva Irisa 2026 · conta do Leandro com mais interações. Colar no SQL Editor (só lê).
-- Devolve uma linha só, em JSON: copiar e colar no chat.
with contas as (
  select u.id, u.created_at,
    (select count(*) from place_ratings r where r.user_id = u.id)
  + (select count(*) from places p where p.created_by = u.id)
  + (select count(*) from support_messages m where m.created_by = u.id)
  + (select count(*) from user_days d where d.user_id = u.id) as total
  from auth.users u where u.email ilike 'leandro%'
), eu as (select id, created_at from contas order by total desc limit 1),
r as (select r.*, p.category, p.city_id, p.neighborhood_id from place_ratings r join places p on p.id = r.place_id
      where r.user_id = (select id from eu) and r.created_at >= '2026-01-01')
select jsonb_build_object(
  'irise',      (select irise_personagem from profiles where id = (select id from eu)),
  'forma',      (select medal_form from profiles where id = (select id from eu)),
  'avaliacoes', (select count(*) from r),
  'comentarios',(select count(*) from r where coalesce(length(comment), 0) > 0),
  'bairros',    (select count(distinct neighborhood_id) from r),
  'cidades',    (select count(distinct city_id) from r),
  'nota_media', round((select avg(overall) from r), 1),
  'eixo',       (select x from (values ('Atendimento',(select avg(welcome) from r)),('Afeto',(select avg(affection) from r)),
                   ('Banheiro',(select avg(restroom) from r)),('Clientela',(select avg(crowd) from r))) t(x,v)
                   order by v desc nulls last limit 1),
  'categorias', (select jsonb_agg(c) from (select category c from r group by 1 order by count(*) desc limit 3) s),
  'top_bairros',(select jsonb_agg(jsonb_build_object('bairro', n.name, 'cidade', c.name, 'n', s.k)) from (
                   select neighborhood_id, count(*) k from r where neighborhood_id is not null
                   group by 1 order by 2 desc limit 5) s
                 join neighborhoods n on n.id = s.neighborhood_id join cities c on c.id = n.city_id),
  'mes',        (select to_char(date_trunc('month', created_at), 'TMMonth') from r
                   group by date_trunc('month', created_at) order by count(*) desc limit 1),
  'periodo',    (select case when h < 6 then 'Madrugada' when h < 12 then 'Manhã' when h < 18 then 'Tarde' else 'Noite' end
                   from (select extract(hour from created_at at time zone 'America/Sao_Paulo') h from r) t
                   group by 1 order by count(*) desc limit 1),
  'desde',      to_char((select created_at from eu) at time zone 'America/Sao_Paulo', 'TMMonth "de" YYYY'),
  'lugares_cadastrados', (select count(*) from places where created_by = (select id from eu) and created_at >= '2026-01-01'),
  'por_mes',    (select jsonb_agg(coalesce((select count(*) from r where extract(month from created_at) = m), 0) order by m)
                   from generate_series(1, 12) m),
  'eixos',      jsonb_build_object('Atendimento', round((select avg(welcome) from r), 1), 'Afeto', round((select avg(affection) from r), 1),
                   'Banheiro', round((select avg(restroom) from r), 1), 'Clientela', round((select avg(crowd) from r), 1)),
  'medalhas_ids', (select jsonb_agg(medal_id order by unlocked_at desc) from user_medals where user_id = (select id from eu)),
  'medalhas',   (select count(*) from user_medals where user_id = (select id from eu)),
  'dias',       (select count(*) from user_days where user_id = (select id from eu) and day >= '2026-01-01'),
  'reacoes',    (select count(*) from support_reactions sr join support_messages m on m.id = sr.message_id
                   where m.created_by = (select id from eu)),
  'gomos',      (public.gami_stats((select id from eu))->>'gomos')::int
) as retrospectiva;
