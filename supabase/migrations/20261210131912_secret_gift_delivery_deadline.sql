-- Real per-Secret-Santa-game setting; admin preview access only for now.
-- No existing configuration, draw, assignment or personal row is rewritten.
begin;
do $$begin
  if not exists(select 1 from pg_roles where rolname=current_user and (rolsuper or rolbypassrls)) then
    raise exception 'Migration owner requires BYPASSRLS';
  end if;
end $$;
create table fc_private.gift_delivery (
  game_id uuid primary key references fc_private.games(id) on delete cascade,
  deadline timestamptz check (deadline is null or (isfinite(deadline) and extract(year from deadline) between 1 and 9999)),
  revision integer not null check (revision>0),
  request_id uuid not null
);
alter table fc_private.gift_delivery enable row level security;
alter table fc_private.gift_delivery force row level security;
revoke all on fc_private.gift_delivery from public,anon,authenticated,service_role;

create function fc_private.delivery_game(p_game uuid) returns uuid
language plpgsql security definer set search_path='' as $$
begin
  -- Same temporary verified-account gate as the existing visual preview.
  if fc_private.verified_user() is distinct from 'c673253e-8eff-47da-a031-f24dfc976202'::uuid then
    raise exception 'Delivery admin required' using errcode='42501';
  end if;
  return fc_private.secret_game(p_game);
end $$;

create function fc_private.delivery_status(p_game uuid) returns jsonb
language sql security definer set search_path='' as $$
  select jsonb_build_object('gameId',g.id,'revision',coalesce(d.revision,0),'deadline',d.deadline,
    'now',fc_private.game_now(g.id),'frozen',s.frozen_at is not null)
  from fc_private.games g left join fc_private.gift_delivery d on d.game_id=g.id
    left join fc_private.simulations s on s.game_id=g.id where g.id=p_game;
$$;

create function fc_api.gift_delivery_status(p_game_id uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
begin return fc_private.delivery_status(fc_private.delivery_game(p_game_id)); end $$;

create function fc_api.set_gift_delivery(p_game_id uuid,p_revision integer,p_request_id uuid,p_deadline timestamptz) returns jsonb
language plpgsql security definer set search_path='' as $$
declare g uuid; d fc_private.gift_delivery%rowtype;
begin
  g:=fc_private.delivery_game(p_game_id);
  if p_revision is null or p_revision<0 or p_request_id is null or
    (p_deadline is not null and (not isfinite(p_deadline) or extract(year from p_deadline) not between 1 and 9999)) then
    raise exception 'Invalid delivery command' using errcode='22023';
  end if;
  -- Lock a row that exists even before the first deadline is configured.
  perform 1 from fc_private.games where id=g for update;
  select * into d from fc_private.gift_delivery where game_id=g;
  if d.request_id=p_request_id then
    if d.deadline is distinct from p_deadline or p_revision<>d.revision-1 then
      raise exception 'Request identity conflict' using errcode='PT409';
    end if;
    return fc_private.delivery_status(g);
  end if;
  if p_revision<>coalesce(d.revision,0) then raise exception 'Stale delivery setting' using errcode='PT409'; end if;
  insert into fc_private.gift_delivery(game_id,deadline,revision,request_id)
    values(g,p_deadline,p_revision+1,p_request_id)
    on conflict(game_id) do update set deadline=excluded.deadline,revision=excluded.revision,request_id=excluded.request_id;
  return fc_private.delivery_status(g);
end $$;

revoke all on function fc_private.delivery_game(uuid),fc_private.delivery_status(uuid),
  fc_api.gift_delivery_status(uuid),fc_api.set_gift_delivery(uuid,integer,uuid,timestamptz) from public,anon,authenticated,service_role;
grant execute on function fc_api.gift_delivery_status(uuid),fc_api.set_gift_delivery(uuid,integer,uuid,timestamptz) to authenticated;
notify pgrst,'reload schema';
commit;
