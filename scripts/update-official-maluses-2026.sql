-- Aggiornamento una tantum del regolamento ufficiale 2026, prima delle registrazioni.
do $$
declare
  v_game uuid;
  v_count integer;
begin
  select count(*) into v_count from fc_private.games g
    join fc_private.editions e on e.id = g.edition_id
    join fc_private.secret_state s on s.game_id = g.id
    where g.edition_id = 2026 and g.kind = 'official'
      and e.activated_at is not null and s.drawn_at is not null;
  if v_count <> 1 then raise exception 'Edizione ufficiale non identificata univocamente'; end if;

  select g.id into v_game from fc_private.games g
    join fc_private.editions e on e.id = g.edition_id
    join fc_private.secret_state s on s.game_id = g.id
    where g.edition_id = 2026 and g.kind = 'official'
      and e.activated_at is not null and s.drawn_at is not null;
  perform 1 from fc_private.fanta_official_registry
    where source_game_id = v_game and not rules_published for update;
  if not found then raise exception 'Regolamento assente o pubblicato'; end if;
  if exists (select 1 from fc_private.fanta_official_gifts where source_game_id = v_game) then
    raise exception 'Registrazione regali già iniziata';
  end if;
  select count(*) into v_count from fc_private.fanta_official_rules r
    join (values ('price-tag',-5), ('batteries',-4), ('courier',-4), ('missing-name',-4),
                 ('absent-giver',-3), ('guessed-gift',-3), ('already-owned',-2)) expected(key, points)
      on r.rule_key = expected.key and r.points = expected.points
    where r.source_game_id = v_game and r.kind = 'malus'
      and (r.rule_key <> 'already-owned' or r.description = 'Il destinatario possiede già lo stesso oggetto.');
  if v_count <> 7 then raise exception 'Regole modificate: aggiornamento annullato'; end if;

  update fc_private.fanta_official_rules set
    points = case rule_key when 'price-tag' then -4 when 'batteries' then -3
      when 'courier' then -3 when 'missing-name' then -3
      when 'absent-giver' then -2 when 'guessed-gift' then -2 else points end,
    description = case when rule_key = 'already-owned'
      then 'Il destinatario ha ricevuto lo stesso regalo l''anno scorso.' else description end
    where source_game_id = v_game and kind = 'malus'
      and rule_key in ('price-tag','batteries','courier','missing-name','absent-giver','guessed-gift','already-owned');
  update fc_private.fanta_official_registry set rules_revision = rules_revision + 1 where source_game_id = v_game;
end $$;
