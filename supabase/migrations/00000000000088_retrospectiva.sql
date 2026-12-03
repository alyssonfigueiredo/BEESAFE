-- Retrospectiva do ano (03/12/2026, pedido do Leandro): o app monta um story "Meu ano em cor" com o
-- que a pessoa fez no ano. Só números da própria pessoa; nenhum nome de lugar sai daqui.
-- lugares: avaliações no ar feitas no ano; cidade/uf: onde mais avaliou; ajudou: aberturas da ficha
-- desses lugares a partir do dia seguinte a cada avaliação (mesma regra de Suas cores, migration 64);
-- medalhas: as conquistadas no ano, mais recentes primeiro (se não tiver 3, completa com as de antes).
create or replace function public.my_retrospectiva(p_ano integer)
returns jsonb language sql stable security definer set search_path = public, extensions as $$
  with minhas as (
    select r.place_id, r.created_at, p.city_id, p.neighborhood_id,
           (select count(*) from public.place_ratings o
             where o.place_id = r.place_id and o.status = 'active' and o.created_at < r.created_at) as antes
    from public.place_ratings r
    join public.places p on p.id = r.place_id and p.status = 'active'
    where r.user_id = auth.uid() and r.status = 'active'
      and extract(year from r.created_at at time zone 'America/Sao_Paulo') = p_ano
  ), top_cidade as (
    select c.name, c.state from minhas m join public.cities c on c.id = m.city_id
    group by c.id, c.name, c.state order by count(*) desc, c.name limit 1
  ), meds as (
    select medal_id, unlocked_at,
           extract(year from unlocked_at at time zone 'America/Sao_Paulo') = p_ano as no_ano
    from public.user_medals where user_id = auth.uid()
  )
  select case when auth.uid() is null then null else jsonb_build_object(
    'ano', p_ano,
    'lugares', (select count(*) from minhas),
    'bairros', (select count(distinct neighborhood_id) from minhas where neighborhood_id is not null),
    'cidades', (select count(distinct city_id) from minhas where city_id is not null),
    'cidade', (select name from top_cidade),
    'uf', (select state from top_cidade),
    'primeiras', (select count(*) from minhas where antes = 0),
    'selos', (select count(*) from minhas where antes = 4),
    'ajudou', coalesce((select sum(v.n) from public.place_views v join minhas m on m.place_id = v.place_id
                        where v.day > (m.created_at at time zone 'America/Sao_Paulo')::date), 0),
    'medalhas_ano', (select count(*) from meds where no_ano),
    'medalhas', coalesce((select jsonb_agg(medal_id) from (
                  select medal_id from meds order by no_ano desc, unlocked_at desc limit 3) s), '[]'::jsonb)
  ) end;
$$;
revoke all on function public.my_retrospectiva(integer) from public, anon;
grant execute on function public.my_retrospectiva(integer) to authenticated;
