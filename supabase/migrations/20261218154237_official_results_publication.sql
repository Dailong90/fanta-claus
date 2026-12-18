-- Publish one immutable copy of the checked calculation and the draw together.
begin;

create table fc_private.fanta_official_publications (
  fanta_id uuid primary key references fc_private.fanta_official_config(id),
  published_at timestamptz not null default clock_timestamp(),
  results jsonb not null,
  secret_santas jsonb not null
);
alter table fc_private.fanta_official_publications enable row level security;
alter table fc_private.fanta_official_publications force row level security;
revoke all on fc_private.fanta_official_publications from public, anon, authenticated, service_role;

create function fc_api.fanta_official_results_publish() returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare c fc_private.fanta_official_config; result_data jsonb; pairs jsonb;
begin
  if auth.uid() is distinct from 'c673253e-8eff-47da-a031-f24dfc976202'::uuid
    or not coalesce(fc_private.is_edition_admin(2026),false) then
    raise exception 'Admin required' using errcode='42501';
  end if;
  -- Follow the scoring lock order so source data cannot change during publication.
  select * into c from fc_private.fanta_official_config where edition_id=2026 for update;
  if c.id is null then raise exception 'Fanta unavailable' using errcode='PT423';end if;
  perform 1 from fc_private.fanta_official_registry where source_game_id=c.source_game_id for update;
  if not found then raise exception 'Registry unavailable' using errcode='PT423';end if;
  perform 1 from fc_private.fanta_official_voting where fanta_id=c.id for update;
  if not found then raise exception 'Voting unavailable' using errcode='PT423';end if;
  if exists(select 1 from fc_private.fanta_official_publications where fanta_id=c.id) then
    return jsonb_build_object('published',true);
  end if;
  result_data:=fc_api.fanta_official_results_preview();
  pairs:=fc_api.fanta_official_secret_santa_admin_reveal();
  insert into fc_private.fanta_official_publications(fanta_id,results,secret_santas)
    values(c.id,result_data,pairs);
  update fc_private.fanta_official_registry set rules_published=true where source_game_id=c.source_game_id;
  return jsonb_build_object('published',true);
end $$;

create function fc_api.fanta_official_publication_status() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if auth.uid() is null or not exists(select 1 from auth.users u where u.id=auth.uid() and not coalesce(u.is_anonymous,false)) then
    raise exception 'Authentication required' using errcode='42501';
  end if;
  return jsonb_build_object('published',exists(select 1 from fc_private.fanta_official_publications p
    join fc_private.fanta_official_config c on c.id=p.fanta_id where c.edition_id=2026));
end $$;

create function fc_api.fanta_official_published_results() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  if auth.uid() is null or not exists(select 1 from auth.users u where u.id=auth.uid() and not coalesce(u.is_anonymous,false)) then
    raise exception 'Authentication required' using errcode='42501';
  end if;
  select jsonb_build_object('results',p.results,'secretSantas',p.secret_santas) into result
    from fc_private.fanta_official_publications p join fc_private.fanta_official_config c on c.id=p.fanta_id where c.edition_id=2026;
  if result is null then raise exception 'Results unavailable' using errcode='PT423';end if;
  return result;
end $$;

revoke all on function fc_api.fanta_official_results_publish(),fc_api.fanta_official_publication_status(),fc_api.fanta_official_published_results() from public,anon,authenticated,service_role;
grant execute on function fc_api.fanta_official_results_publish(),fc_api.fanta_official_publication_status(),fc_api.fanta_official_published_results() to authenticated;
notify pgrst,'reload schema';
commit;
