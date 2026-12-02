-- Retrospectiva Irisa 2026 · conta do Leandro com mais interações. Colar no SQL Editor (só lê).
with contas as (
  select u.id,
    (select count(*) from place_ratings r where r.user_id = u.id)
  + (select count(*) from places p where p.created_by = u.id)
  + (select count(*) from support_messages m where m.created_by = u.id)
  + (select count(*) from user_days d where d.user_id = u.id) as total
  from auth.users u where u.email ilike 'leandro%'
), eu as (select id from contas order by total desc limit 1),
r as (select r.*, p.category, p.city_id, p.neighborhood_id from place_ratings r join places p on p.id = r.place_id
      where r.user_id = (select id from eu) and r.created_at >= '2026-01-01')
select
  (select irise_personagem from profiles where id = (select id from eu))                    as irise,
  (select medal_form from profiles where id = (select id from eu))                          as forma,
  (select count(*) from r)                                                                   as avaliacoes,
  (select count(distinct neighborhood_id) from r)                                            as bairros,
  (select count(distinct city_id) from r)                                                    as cidades,
  (select category from r group by 1 order by count(*) desc limit 1)                         as categoria_top,
  (select count(*) from r where comment is not null and length(comment) > 0)                 as com_comentario,
  round((select avg(overall) from r), 2)                                                     as nota_media_dada,
  (select x from (values ('Atendimento',(select avg(welcome) from r)),('Afeto',(select avg(affection) from r)),
     ('Banheiro',(select avg(restroom) from r)),('Clientela',(select avg(crowd) from r))) t(x,v)
     order by v desc nulls last limit 1)                                                     as eixo_mais_alto,
  (select to_char(date_trunc('month', created_at), 'TMMonth') from r group by date_trunc('month', created_at)
     order by count(*) desc limit 1)                                                         as mes_top,
  (select count(*) from places where created_by = (select id from eu) and created_at >= '2026-01-01') as lugares_cadastrados,
  (select count(*) from user_medals where user_id = (select id from eu))                     as medalhas,
  (select count(*) from user_days where user_id = (select id from eu) and day >= '2026-01-01') as dias_no_app,
  (select count(*) from support_messages where created_by = (select id from eu))             as mural,
  (select count(*) from support_reactions sr join support_messages m on m.id = sr.message_id
     where m.created_by = (select id from eu))                                               as reacoes_recebidas,
  (public.gami_stats((select id from eu))->>'gomos')::int                                    as gomos;
