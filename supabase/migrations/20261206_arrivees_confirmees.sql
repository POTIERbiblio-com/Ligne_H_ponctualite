alter table public.passages
  add column arrivee_prevue timestamptz,
  add column arrivee_reelle timestamptz;

create function public.conserver_arrivee_ligne_h()
returns trigger language plpgsql
set search_path = ''
as $$
begin
  new.arrivee_prevue := coalesce(new.arrivee_prevue, old.arrivee_prevue);
  new.arrivee_reelle := coalesce(new.arrivee_reelle, old.arrivee_reelle);
  return new;
end;
$$;

create trigger conserver_arrivee
before update on public.passages
for each row execute function public.conserver_arrivee_ligne_h();

create or replace function public.quel_train(p_depart text, p_arrivee text, p_heure text, p_type text)
returns table(numero text, depart text, arrivee text, nb_jours integer, a_temps_pct numeric,
              retard_moyen_s integer, retard_p90_s integer, destination text)
language sql stable set search_path = ''
as $$
  with paires as (
    select distinct on (d.jour, d.numero)
      d.jour, d.numero, d.destination,
      (d.heure_prevue at time zone 'Europe/Paris')::time as hd,
      (coalesce(a.arrivee_prevue, a.heure_prevue) at time zone 'Europe/Paris')::time as ha,
      (d.statut = 'SUPPRIME' or a.statut = 'SUPPRIME') as supprime,
      a.arrivee_reelle,
      case when a.arrivee_prevue is not null and a.arrivee_reelle is not null
           then greatest(extract(epoch from (a.arrivee_reelle - a.arrivee_prevue)), 0) end as retard
    from public.passages d
    join public.passages a on a.jour = d.jour and a.course = d.course
      and a.gare_id = p_arrivee and a.heure_prevue > d.heure_prevue
    where d.gare_id = p_depart and d.numero is not null
      and a.heure_prevue < now() - interval '15 minutes'
      and (a.arrivee_reelle is not null or d.statut = 'SUPPRIME' or a.statut = 'SUPPRIME')
      and case extract(isodow from d.jour) when 6 then 'samedi' when 7 then 'dimanche' else 'semaine' end = p_type
      and (coalesce(a.arrivee_prevue, a.heure_prevue) at time zone 'Europe/Paris')::time
          between case when p_heure::time < time '02:00' then time '00:00'
                       else p_heure::time - interval '2 hours' end
          and p_heure::time
    order by d.jour, d.numero, a.heure_prevue desc
  ), agg as (
    select p.numero,
      mode() within group (order by hd) as hd,
      mode() within group (order by ha) as ha,
      count(*)::int as nb_jours,
      round(100.0 * avg((not supprime and arrivee_reelle <= ((jour + p_heure::time) at time zone 'Europe/Paris'))::int), 0) as a_temps_pct,
      round(avg(retard) filter (where not supprime and arrivee_reelle is not null))::int as retard_moyen_s,
      (percentile_disc(0.9) within group (order by retard) filter (where not supprime and arrivee_reelle is not null))::int as retard_p90_s,
      mode() within group (order by p.destination) as destination
    from paires p group by p.numero
  )
  select agg.numero, to_char(hd, 'HH24:MI'), to_char(ha, 'HH24:MI'), agg.nb_jours, agg.a_temps_pct,
         agg.retard_moyen_s, agg.retard_p90_s, agg.destination
  from agg order by ha desc;
$$;
