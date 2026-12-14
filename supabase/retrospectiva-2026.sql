-- Números reais da Irisa em 2026 para o reels de retrospectiva (26/12).
-- Colar no SQL Editor da Supabase e mandar o resultado no chat.
select
 (select count(*) from place_ratings where created_at >= '2026-01-01') as avaliacoes,
 (select count(distinct place_id) from place_ratings where created_at >= '2026-01-01') as lugares_avaliados,
 (select count(distinct user_id) from place_ratings where created_at >= '2026-01-01') as pessoas_avaliando,
 (select count(*) from places where status = 'active') as lugares_no_mapa,
 (select count(distinct p.city_id) from place_ratings r join places p on p.id = r.place_id
   where r.created_at >= '2026-01-01') as cidades_com_avaliacao,
 (select count(*) from place_scores where badge in ('acolhedor','bem')) as selos,
 (select count(*) from occurrences where created_at >= '2026-01-01') as relatos,
 (select count(*) from support_messages where created_at >= '2026-01-01') as mensagens_mural,
 (select count(*) from profiles) as contas,
 (select count(*) from user_medals) as medalhas,
 (select count(*) from place_favorites) as quero_ir;
