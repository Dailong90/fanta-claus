-- MVP is derived only from each giver's individual gift and voting points.
-- Existing snapshots remain untouched and must be recalculated to include MVP.
begin;

create function fc_private.fanta_official_mvp(p_people jsonb) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare v_max numeric; v_winners jsonb;
begin
  if jsonb_typeof(p_people) is distinct from 'array' then
    raise exception 'Invalid individual scores' using errcode='PT423';
  end if;
  if jsonb_array_length(p_people)=0 or exists(select 1 from jsonb_array_elements(p_people) x
    where jsonb_typeof(x) is distinct from 'object'
      or jsonb_typeof(x->'id') is distinct from 'string'
      or jsonb_typeof(x->'giftPoints') is distinct from 'number'
      or jsonb_typeof(x->'votePoints') is distinct from 'number')
    or (select count(distinct x->>'id') from jsonb_array_elements(p_people) x)<>jsonb_array_length(p_people)
    then raise exception 'Invalid individual scores' using errcode='PT423'; end if;
  if exists(select 1 from jsonb_array_elements(p_people) x
    where ((x->>'giftPoints')::numeric+(x->>'votePoints')::numeric)*2<>
      trunc(((x->>'giftPoints')::numeric+(x->>'votePoints')::numeric)*2))
    then raise exception 'Invalid point precision' using errcode='PT423'; end if;
  select max((x->>'giftPoints')::numeric+(x->>'votePoints')::numeric) into v_max
    from jsonb_array_elements(p_people) x;
  select jsonb_agg(x->'id' order by x->>'id') into v_winners from jsonb_array_elements(p_people) x
    where (x->>'giftPoints')::numeric+(x->>'votePoints')::numeric=v_max;
  return jsonb_build_object('points',v_max,'winners',v_winners);
end $$;

create function fc_private.fanta_official_snapshot_mvp() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if jsonb_typeof(new.results) is distinct from 'object' then
    raise exception 'Invalid calculation results' using errcode='PT423';
  end if;
  new.results:=jsonb_set(new.results,'{mvp}',fc_private.fanta_official_mvp(new.results->'participants'));
  return new;
end $$;

create trigger fanta_official_snapshot_mvp before insert or update of results
  on fc_private.fanta_official_score_snapshots for each row execute function fc_private.fanta_official_snapshot_mvp();

create or replace function fc_api.fanta_official_score_status() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare c fc_private.fanta_official_config; s fc_private.fanta_official_score_snapshots;
begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Admin required' using errcode='42501'; end if;
  select * into c from fc_private.fanta_official_config where edition_id=2026;
  select * into s from fc_private.fanta_official_score_snapshots where fanta_id=c.id;
  return jsonb_build_object('calculated',s.fanta_id is not null,
    'current',s.fanta_id is not null and s.results ? 'mvp'
      and s.source_fingerprint=fc_private.fanta_official_score_fingerprint(c.id));
end $$;

revoke all on function fc_private.fanta_official_mvp(jsonb),fc_private.fanta_official_snapshot_mvp() from public,anon,authenticated,service_role;
notify pgrst,'reload schema';
commit;
