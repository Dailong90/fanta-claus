begin;

alter table fc_private.fanta_official_publications add column visible boolean not null default true;
create table fc_private.fanta_official_publication_history (
  id bigint generated always as identity primary key,
  fanta_id uuid not null references fc_private.fanta_official_config(id),
  published_at timestamptz not null,
  results jsonb not null,
  secret_santas jsonb not null,
  replaced_at timestamptz not null default clock_timestamp()
);
alter table fc_private.fanta_official_publication_history enable row level security;
alter table fc_private.fanta_official_publication_history force row level security;
revoke all on fc_private.fanta_official_publication_history from public,anon,authenticated,service_role;

create function fc_api.fanta_official_corrections_start() returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare c fc_private.fanta_official_config;
begin
  if auth.uid() is distinct from 'c673253e-8eff-47da-a031-f24dfc976202'::uuid
    or not coalesce(fc_private.is_edition_admin(2026),false) then raise exception 'Admin required' using errcode='42501';end if;
  select * into c from fc_private.fanta_official_config where edition_id=2026 for update;
  if c.id is null then raise exception 'Fanta unavailable' using errcode='PT423';end if;
  perform 1 from fc_private.fanta_official_registry where source_game_id=c.source_game_id for update;
  if not found then raise exception 'Registry unavailable' using errcode='PT423';end if;
  if not exists(select 1 from fc_private.fanta_official_publications where fanta_id=c.id) then
    raise exception 'Not published' using errcode='PT423';end if;
  update fc_private.fanta_official_publications set visible=false where fanta_id=c.id;
  update fc_private.fanta_official_registry set rules_published=false where source_game_id=c.source_game_id;
  return jsonb_build_object('corrections',true);
end $$;

create or replace function fc_api.fanta_official_results_publish() returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare c fc_private.fanta_official_config; result_data jsonb; pairs jsonb;
begin
  if auth.uid() is distinct from 'c673253e-8eff-47da-a031-f24dfc976202'::uuid
    or not coalesce(fc_private.is_edition_admin(2026),false) then raise exception 'Admin required' using errcode='42501';end if;
  select * into c from fc_private.fanta_official_config where edition_id=2026 for update;
  if c.id is null then raise exception 'Fanta unavailable' using errcode='PT423';end if;
  perform 1 from fc_private.fanta_official_registry where source_game_id=c.source_game_id for update;
  if not found then raise exception 'Registry unavailable' using errcode='PT423';end if;
  perform 1 from fc_private.fanta_official_voting where fanta_id=c.id for update;
  if not found then raise exception 'Voting unavailable' using errcode='PT423';end if;
  if exists(select 1 from fc_private.fanta_official_publications where fanta_id=c.id and visible) then
    return jsonb_build_object('published',true);end if;
  result_data:=fc_api.fanta_official_results_preview();
  pairs:=fc_api.fanta_official_secret_santa_admin_reveal();
  insert into fc_private.fanta_official_publication_history(fanta_id,published_at,results,secret_santas)
    select fanta_id,published_at,results,secret_santas from fc_private.fanta_official_publications where fanta_id=c.id;
  insert into fc_private.fanta_official_publications(fanta_id,results,secret_santas,visible)
    values(c.id,result_data,pairs,true)
    on conflict(fanta_id) do update set results=excluded.results,secret_santas=excluded.secret_santas,visible=true,published_at=clock_timestamp();
  update fc_private.fanta_official_registry set rules_published=true where source_game_id=c.source_game_id;
  return jsonb_build_object('published',true);
end $$;

create or replace function fc_api.fanta_official_publication_status() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if auth.uid() is null or not exists(select 1 from auth.users u where u.id=auth.uid() and not coalesce(u.is_anonymous,false)) then
    raise exception 'Authentication required' using errcode='42501';end if;
  return jsonb_build_object('published',exists(select 1 from fc_private.fanta_official_publications p
    join fc_private.fanta_official_config c on c.id=p.fanta_id where c.edition_id=2026 and p.visible),
    'corrections',exists(select 1 from fc_private.fanta_official_publications p
    join fc_private.fanta_official_config c on c.id=p.fanta_id where c.edition_id=2026 and not p.visible));
end $$;

create or replace function fc_api.fanta_official_published_results() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  if auth.uid() is null or not exists(select 1 from auth.users u where u.id=auth.uid() and not coalesce(u.is_anonymous,false)) then
    raise exception 'Authentication required' using errcode='42501';end if;
  select jsonb_build_object('results',p.results,'secretSantas',p.secret_santas) into result
    from fc_private.fanta_official_publications p join fc_private.fanta_official_config c on c.id=p.fanta_id where c.edition_id=2026 and p.visible;
  if result is null then raise exception 'Results unavailable' using errcode='PT423';end if;
  return result;
end $$;

create or replace function fc_api.fanta_official_gift_save(p_recipient uuid,p_delivery text,p_category text,p_notes text,p_malus text[],p_specials text[],p_revision integer default null) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare v_game uuid; v_giver uuid;
begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Admin required' using errcode='42501';end if;
  select g.id into v_game from fc_private.games g join fc_private.editions e on e.id=g.edition_id
    join fc_private.secret_state s on s.game_id=g.id where g.edition_id=2026 and g.kind='official'
    and e.activated_at is not null and s.drawn_at is not null;
  if v_game is null then raise exception 'Draw required' using errcode='PT423';end if;
  perform 1 from fc_private.fanta_official_registry where source_game_id=v_game for update;
  if exists(select 1 from fc_private.fanta_official_publications p join fc_private.fanta_official_config c on c.id=p.fanta_id
    where c.source_game_id=v_game and not p.visible) and auth.uid() is distinct from 'c673253e-8eff-47da-a031-f24dfc976202'::uuid then
    raise exception 'Admin required' using errcode='42501';end if;
  select a.giver_id into v_giver from fc_private.secret_assignments a where a.game_id=v_game and a.receiver_id=p_recipient;
  if v_giver is null then raise exception 'Invalid recipient' using errcode='22023';end if;
  return fc_private.fanta_official_gift_save_by_giver(v_giver,p_delivery,p_category,p_notes,p_malus,p_specials,p_revision);
end $$;

revoke all on function fc_api.fanta_official_corrections_start() from public,anon,authenticated,service_role;
grant execute on function fc_api.fanta_official_corrections_start() to authenticated;
notify pgrst,'reload schema';
commit;
