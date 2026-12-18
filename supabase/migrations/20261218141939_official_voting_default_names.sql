begin;

do $$
begin
  if exists (select 1 from fc_private.fanta_official_voting v
    join fc_private.fanta_official_config c on c.id = v.fanta_id where c.edition_id = 2026) then
    raise exception 'La configurazione delle votazioni è già stata salvata';
  end if;
end $$;

create or replace function fc_private.fanta_official_voting_admin_view() returns jsonb
language sql stable security invoker set search_path='' as $$
  select jsonb_build_object('revision',coalesce(v.revision,0),'closesAt',v.closes_at,'openedAt',v.opened_at,
    'awards',jsonb_build_array(
      jsonb_build_object('code','best_wrapping','label',coalesce(v.best_label,'Pacco meglio realizzato'),'points',coalesce(v.best_points,5)),
      jsonb_build_object('code','worst_wrapping','label',coalesce(v.worst_label,'Pacco peggio realizzato'),'points',coalesce(v.worst_points,-5)),
      jsonb_build_object('code','most_fitting','label',coalesce(v.fitting_label,'Regalo più azzeccato'),'points',coalesce(v.fitting_points,10))))
  from fc_private.fanta_official_config c left join fc_private.fanta_official_voting v on v.fanta_id=c.id where c.edition_id=2026;
$$;

commit;
