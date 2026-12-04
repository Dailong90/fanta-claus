-- Passwords are now supported by Supabase Auth. Keep the verified account ID/email stable.
-- This migration changes no users, credentials, sessions, profiles or game records.
begin;
create or replace function fc_private.guard_auth_identity_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id or new.email is distinct from old.email
      or coalesce(new.email_change, '') <> coalesce(old.email_change, '') then
      raise exception 'Identity changes require a separate recovery procedure' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
revoke all on function fc_private.guard_auth_identity_change() from public, anon, authenticated, service_role;
commit;
