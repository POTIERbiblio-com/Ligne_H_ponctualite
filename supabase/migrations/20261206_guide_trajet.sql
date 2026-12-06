create or replace function public.historique_guide_h(p_depart text, p_arrivee text, p_date date)
returns table(numero text, passages integer, suppressions integer, delais integer[])
language sql stable set search_path = ''
as $$
  with paires as (
    select distinct on (d.jour, d.numero)
      d.jour, d.numero,
      (d.statut = 'SUPPRIME' or a.statut = 'SUPPRIME') as supprime,
      case when a.arrivee_reelle is not null and a.arrivee_prevue is not null
        then round(extract(epoch from (a.arrivee_reelle - a.arrivee_prevue)))::integer
      end as delai
    from public.passages d
    join public.passages a on a.jour = d.jour and a.course = d.course
      and a.gare_id = p_arrivee and a.heure_prevue > d.heure_prevue
    where d.gare_id = p_depart and d.numero is not null
      and d.jour >= (now() at time zone 'Europe/Paris')::date - 90
      and d.jour < least(p_date, (now() at time zone 'Europe/Paris')::date)
      and (case when extract(isodow from d.jour) < 6 then 0 else extract(isodow from d.jour) end)
          = (case when extract(isodow from p_date) < 6 then 0 else extract(isodow from p_date) end)
    order by d.jour, d.numero, (d.statut = 'SUPPRIME' or a.statut = 'SUPPRIME') desc nulls last,
      a.arrivee_reelle desc nulls last
  )
  select p.numero, count(*)::integer,
    (count(*) filter (where p.supprime))::integer,
    coalesce(array_agg(p.delai) filter (where not p.supprime and p.delai is not null), '{}'::integer[])
  from paires p group by p.numero;
$$;

revoke all on function public.historique_guide_h(text, text, date) from public;
grant execute on function public.historique_guide_h(text, text, date) to anon, authenticated;
