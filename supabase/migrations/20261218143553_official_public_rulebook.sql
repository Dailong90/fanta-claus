begin;

create function fc_api.fanta_public_rulebook() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'rules', (select coalesce(jsonb_agg(jsonb_build_object(
      'key', r.rule_key, 'kind', r.kind, 'label', r.label, 'description', r.description,
      'points', r.points, 'threshold', r.threshold, 'active', r.active, 'order', r.sort_order
    ) order by r.kind, r.sort_order, r.rule_key), '[]'::jsonb)
      from fc_private.fanta_official_rules r where r.source_game_id = c.source_game_id and r.active),
    'awards', fc_private.fanta_official_voting_admin_view()->'awards'
  ) from fc_private.fanta_official_config c where c.edition_id = 2026;
$$;

revoke all on function fc_api.fanta_public_rulebook() from public, anon, authenticated, service_role;
grant execute on function fc_api.fanta_public_rulebook() to anon, authenticated;

commit;
