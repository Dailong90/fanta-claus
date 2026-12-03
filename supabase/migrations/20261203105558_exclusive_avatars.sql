-- Prepared for isolated validation only. No 2025 tables or existing profile values are rewritten.
begin;
create table fc_private.avatars (
  id text primary key check (id ~ '^[0-9]{3}$'),
  ordinal smallint not null unique check (ordinal between 1 and 50)
);
alter table fc_private.avatars enable row level security;
alter table fc_private.avatars force row level security;
revoke all on fc_private.avatars from public, anon, authenticated, service_role;
insert into fc_private.avatars(id, ordinal)
  select lpad(n::text, 3, '0'), n from generate_series(1, 50) n;

-- Original emoji IDs reserve the corresponding PNG without modifying saved profiles.
alter table fc_private.profiles add column avatar_key text generated always as (
  case avatar_id when 'santa' then '009' when 'reindeer' then '002'
    when 'elf' then '016' when 'snowman' then '013' else avatar_id end
) stored;
-- Existing duplicates fail atomically: never reassign users silently.
alter table fc_private.profiles add constraint profiles_avatar_exclusive unique (avatar_key);
alter table fc_private.profiles add constraint profiles_avatar_catalog foreign key (avatar_key) references fc_private.avatars(id);
alter table fc_private.profiles drop constraint profiles_avatar_id_check;

create function fc_api.available_avatars() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := fc_private.verified_user(); begin
  return (select coalesce(jsonb_agg(a.id order by a.ordinal), '[]'::jsonb)
    from fc_private.avatars a where not exists (
      select 1 from fc_private.profiles p where p.avatar_key = a.id and p.user_id <> v_uid));
end $$;

create or replace function fc_api.create_profile(p_first_name text, p_last_name text, p_avatar_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := fc_private.verified_user(); v_avatar text; begin
  -- Shared across server instances and with set_avatar. UNIQUE is the final invariant.
  perform pg_advisory_xact_lock(2026, 50001);
  if exists(select 1 from fc_private.profiles where user_id = v_uid) then
    raise exception 'Profile already exists' using errcode = '23505';
  end if;
  if p_avatar_id is null then
    select a.id into v_avatar from fc_private.avatars a
      where not exists(select 1 from fc_private.profiles p where p.avatar_key = a.id)
      order by a.ordinal limit 1;
    if v_avatar is null then raise exception 'No avatars available' using errcode = 'PAV02'; end if;
  else
    if not exists(select 1 from fc_private.avatars where id = p_avatar_id) then
      raise exception 'Invalid avatar' using errcode = '23514';
    end if;
    v_avatar := p_avatar_id;
  end if;
  begin
    insert into fc_private.profiles(user_id, first_name, last_name, avatar_id)
      values (v_uid, p_first_name, p_last_name, v_avatar);
  exception when unique_violation then
    raise exception 'Avatar already assigned' using errcode = 'PAV01';
  end;
  return fc_api.my_account();
end $$;

create or replace function fc_api.set_avatar(p_avatar_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := fc_private.verified_user(); begin
  perform pg_advisory_xact_lock(2026, 50001);
  if not exists(select 1 from fc_private.profiles where user_id = v_uid) then
    raise exception 'Profile required' using errcode = '23503';
  end if;
  if p_avatar_id is null or not exists(select 1 from fc_private.avatars where id = p_avatar_id) then
    raise exception 'Invalid avatar' using errcode = '23514';
  end if;
  begin
    update fc_private.profiles set avatar_id = p_avatar_id where user_id = v_uid;
  exception when unique_violation then
    raise exception 'Avatar already assigned' using errcode = 'PAV01';
  end;
  return fc_api.my_account();
end $$;

revoke all on function fc_api.available_avatars() from public, anon, authenticated, service_role;
grant execute on function fc_api.available_avatars() to authenticated;
revoke all on function fc_api.create_profile(text,text,text), fc_api.set_avatar(text) from public, anon, service_role;
grant execute on function fc_api.create_profile(text,text,text), fc_api.set_avatar(text) to authenticated;
notify pgrst, 'reload schema';
commit;
