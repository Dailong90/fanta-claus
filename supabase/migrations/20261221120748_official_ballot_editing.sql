begin;
do $$
declare c fc_private.fanta_official_config;
begin
  select * into c from fc_private.fanta_official_config where edition_id=2026 for update;
  if c.id is not null then
    perform 1 from fc_private.fanta_official_voting where fanta_id=c.id for update;
    if exists(select 1 from fc_private.fanta_official_score_snapshots where fanta_id=c.id)
       or exists(select 1 from fc_private.fanta_official_publications where fanta_id=c.id) then
      raise exception 'Official results already exist';
    end if;
  end if;
end $$;
create or replace function fc_api.fanta_official_recipient_ballot_submit(p_revision integer,p_votes jsonb) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare u uuid:=fc_private.verified_user(); c fc_private.fanta_official_config; v fc_private.fanta_official_voting; item jsonb; target uuid;
begin
  select * into c from fc_private.fanta_official_config where edition_id=2026 for update;
  select * into v from fc_private.fanta_official_voting where fanta_id=c.id for update;
  if v.opened_at is null or v.closes_at<=clock_timestamp() or c.team_closes_at>clock_timestamp() then raise exception 'Voting closed' using errcode='PT423'; end if;
  if p_revision is null or p_revision<>v.revision then raise exception 'Stale revision' using errcode='PT409'; end if;
  if not exists(select 1 from fc_private.fanta_official_teams where fanta_id=c.id and owner_id=u and cardinality(members)=7 and captain_id is not null) then raise exception 'Valid team required' using errcode='42501'; end if;
  if jsonb_typeof(p_votes) is distinct from 'array' or jsonb_array_length(p_votes)<>3 or (select count(distinct value->>'code') from jsonb_array_elements(p_votes))<>3 then raise exception 'Invalid ballot' using errcode='22023'; end if;
  delete from fc_private.fanta_official_votes where fanta_id=c.id and voter_id=u;
  insert into fc_private.fanta_official_ballots(fanta_id,voter_id) values(c.id,u)
  on conflict (fanta_id,voter_id) do update set confirmed_at=clock_timestamp();
  for item in select value from jsonb_array_elements(p_votes) loop
    if jsonb_typeof(item) is distinct from 'object' or (select count(*) from jsonb_object_keys(item))<>2 or jsonb_typeof(item->'code') is distinct from 'string' or jsonb_typeof(item->'targetId') is distinct from 'string' or item->>'code' not in ('best_wrapping','worst_wrapping','most_fitting') then raise exception 'Invalid vote' using errcode='22023'; end if;
    target:=(item->>'targetId')::uuid;
    if not exists(select 1 from fc_private.secret_roster r where r.game_id=c.source_game_id and r.participant_id=target) then raise exception 'Invalid target' using errcode='22023'; end if;
    insert into fc_private.fanta_official_votes values(c.id,u,item->>'code',target);
  end loop;
  return fc_private.fanta_official_voting_view(u);
end $$;
commit;
