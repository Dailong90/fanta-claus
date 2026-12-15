-- Official 2026 gift facts and rule values live apart from the private trial engine.
begin;

create table fc_private.fanta_official_rules (
  source_game_id uuid not null references fc_private.games(id),
  rule_key text not null check (rule_key ~ '^[a-z][a-z0-9-]{0,39}$'),
  kind text not null check (kind in ('category','malus','special')),
  label text not null check (length(btrim(label)) between 1 and 100),
  description text not null check (length(btrim(description)) between 1 and 400),
  points numeric(8,2),
  threshold integer check (threshold is null or threshold between 1 and 100),
  active boolean not null default true,
  sort_order integer not null check (sort_order between 0 and 999),
  primary key (source_game_id, rule_key),
  check ((kind = 'special') or points is not null)
);

create table fc_private.fanta_official_registry (
  source_game_id uuid primary key references fc_private.games(id),
  rules_revision integer not null default 0 check (rules_revision >= 0),
  rules_published boolean not null default false
);

create table fc_private.fanta_official_gifts (
  source_game_id uuid not null,
  giver_id uuid not null,
  delivery text not null check (delivery in ('delivered','not_delivered')),
  category_key text,
  notes text not null default '' check (length(notes) <= 1000),
  malus_keys text[] not null default '{}',
  manual_special_keys text[] not null default '{}',
  revision integer not null default 1 check (revision > 0),
  updated_at timestamptz not null default clock_timestamp(),
  primary key (source_game_id, giver_id),
  foreign key (source_game_id, giver_id) references fc_private.secret_roster(game_id, participant_id),
  check ((delivery = 'delivered' and category_key is not null) or (delivery = 'not_delivered' and category_key is null))
);

alter table fc_private.fanta_official_rules enable row level security;
alter table fc_private.fanta_official_rules force row level security;
alter table fc_private.fanta_official_registry enable row level security;
alter table fc_private.fanta_official_registry force row level security;
alter table fc_private.fanta_official_gifts enable row level security;
alter table fc_private.fanta_official_gifts force row level security;
revoke all on fc_private.fanta_official_rules, fc_private.fanta_official_registry, fc_private.fanta_official_gifts
  from public, anon, authenticated, service_role;

create function fc_private.fanta_official_ensure_rules(p_game uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into fc_private.fanta_official_registry(source_game_id) values (p_game) on conflict do nothing;
  insert into fc_private.fanta_official_rules(source_game_id,rule_key,kind,label,description,points,threshold,sort_order) values
    (p_game,'adults-only','category','Vietato ai minori','Regali sconci.',15,null,10),
    (p_game,'jester','category','Ma che Giullare!','Scherzi, gadget comici.',12,null,20),
    (p_game,'culture','category','Fatti una cultura','Cultura e musica.',9,null,30),
    (p_game,'office','category','Sopravvivenza in ufficio','Gadget da ufficio.',9,null,40),
    (p_game,'vices','category','Vizi e virtù','Bevande alcoliche, sigari e accessori dedicati al bere o al fumare.',8,null,50),
    (p_game,'technology','category','Houston, abbiamo un problema','Dispositivi elettronici, accessori tecnologici e informatici.',8,null,60),
    (p_game,'sport','category','Da lunedì, dieta!','Articoli sportivi, attrezzature da allenamento.',7,null,70),
    (p_game,'nerd','category','Il mio tesssoro!','Oggetti nerd.',7,null,80),
    (p_game,'food','category','Da consumarsi entro…','Prodotti alimentari, dolciumi e bevande analcoliche.',6,null,90),
    (p_game,'personal-care','category','Bello e profumato','Cosmetici, profumi e prodotti per la cura della persona.',6,null,100),
    (p_game,'clothing','category','Ma come ti vesti?','Abbigliamento, borse, gioielli e accessori personali.',6,null,110),
    (p_game,'other','category','È il pensiero che conta','Qualsiasi regalo che non rientri nelle altre categorie.',5,null,120),
    (p_game,'price-tag','malus','Quanto mi costi!','Prezzo ancora attaccato.',-5,null,10),
    (p_game,'batteries','malus','Non dà segni di vita','Batterie necessarie ma non incluse.',-4,null,20),
    (p_game,'courier','malus','Christmas Express','Presente il pacco Amazon o di un altro corriere.',-4,null,30),
    (p_game,'missing-name','malus','Amnesia natalizia','Nome del destinatario assente sul pacco.',-4,null,40),
    (p_game,'absent-giver','malus','Chi l''ha visto?','Donatore assente durante lo scambio dei regali.',-3,null,50),
    (p_game,'guessed-gift','malus','Nostradamus','Il destinatario indovina il contenuto prima di scartarlo.',-3,null,60),
    (p_game,'red-gift','malus','Rosso di rabbia!','Regalo interamente rosso.',-2,null,70),
    (p_game,'already-owned','malus','Ce l''ho già!','Il destinatario possiede già lo stesso oggetto.',-2,null,80),
    (p_game,'greeting-card','special','Tanti auguri!','Il regalo è accompagnato da un biglietto di auguri.',3,null,10),
    (p_game,'reciprocal-love','special','Amore reciproco','Due membri della squadra si sono fatti il regalo a vicenda.',6,null,20),
    (p_game,'tombola','special','Tombola!','Tutti i membri di una squadra completa hanno consegnato regali di categorie differenti.',10,null,30),
    (p_game,'broken-gift','special','Patatrac!','Un regalo si rompe durante l’apertura.',null,null,40),
    (p_game,'clones','special','Attacco dei cloni','Almeno 4 membri della squadra hanno consegnato regali della stessa categoria.',-2,4,50),
    (p_game,'grinch','special','Il Grinch','Il donatore non consegna alcun regalo.',-12,null,60)
  on conflict (source_game_id,rule_key) do nothing;
end $$;

create function fc_api.fanta_official_registry_admin() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_game uuid; v_result jsonb;
begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Admin required' using errcode='42501'; end if;
  select g.id into v_game from fc_private.games g join fc_private.editions e on e.id=g.edition_id
  join fc_private.secret_state s on s.game_id=g.id where g.edition_id=2026 and g.kind='official'
    and e.activated_at is not null and s.drawn_at is not null;
  if v_game is null then raise exception 'Draw required' using errcode='PT423'; end if;
  perform fc_private.fanta_official_ensure_rules(v_game);
  select jsonb_build_object(
    'revision',r.rules_revision,'published',r.rules_published,
    'exchangeStarted',exists(select 1 from fc_private.fanta_official_gifts x where x.source_game_id=v_game),
    'participants',(select coalesce(jsonb_agg(jsonb_build_object('id',sr.participant_id,'firstName',p.first_name,'lastName',p.last_name,'avatarId',p.avatar_id)
       order by lower(p.last_name),lower(p.first_name),sr.participant_id),'[]'::jsonb) from fc_private.secret_roster sr join fc_private.profiles p on p.user_id=sr.participant_id where sr.game_id=v_game),
    'gifts',(select coalesce(jsonb_agg(jsonb_build_object('giverId',giver_id,'delivery',delivery,'categoryKey',category_key,'notes',notes,
       'malusKeys',to_jsonb(malus_keys),'manualSpecialKeys',to_jsonb(manual_special_keys),'revision',revision)
       order by giver_id),'[]'::jsonb) from fc_private.fanta_official_gifts where source_game_id=v_game),
    'rules',(select coalesce(jsonb_agg(jsonb_build_object('key',rule_key,'kind',kind,'label',label,'description',description,'points',points,'threshold',threshold,'active',active,'order',sort_order)
       order by kind,sort_order,rule_key),'[]'::jsonb) from fc_private.fanta_official_rules where source_game_id=v_game)
  ) into v_result from fc_private.fanta_official_registry r where r.source_game_id=v_game;
  return v_result;
end $$;

create function fc_api.fanta_official_rules_admin() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_game uuid; v_result jsonb;
begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Admin required' using errcode='42501'; end if;
  select g.id into v_game from fc_private.games g join fc_private.editions e on e.id=g.edition_id
  join fc_private.secret_state s on s.game_id=g.id where g.edition_id=2026 and g.kind='official'
    and e.activated_at is not null and s.drawn_at is not null;
  if v_game is null then raise exception 'Draw required' using errcode='PT423'; end if;
  perform fc_private.fanta_official_ensure_rules(v_game);
  select jsonb_build_object('revision',r.rules_revision,'published',r.rules_published,
    'exchangeStarted',exists(select 1 from fc_private.fanta_official_gifts x where x.source_game_id=v_game),
    'rules',(select coalesce(jsonb_agg(jsonb_build_object('key',rule_key,'kind',kind,'label',label,'description',description,'points',points,'threshold',threshold,'active',active,'order',sort_order)
      order by kind,sort_order,rule_key),'[]'::jsonb) from fc_private.fanta_official_rules where source_game_id=v_game))
    into v_result from fc_private.fanta_official_registry r where r.source_game_id=v_game;
  return v_result;
end $$;

create function fc_api.fanta_official_gift_save(p_giver uuid,p_delivery text,p_category text,p_notes text,p_malus text[],p_specials text[],p_revision integer default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_game uuid; v_old fc_private.fanta_official_gifts%rowtype; v_kind text;
begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Admin required' using errcode='42501'; end if;
  select g.id into v_game from fc_private.games g join fc_private.editions e on e.id=g.edition_id join fc_private.secret_state s on s.game_id=g.id
    where g.edition_id=2026 and g.kind='official' and e.activated_at is not null and s.drawn_at is not null;
  if v_game is null or p_giver is null or p_delivery is null or p_delivery not in ('delivered','not_delivered') or p_notes is null or length(p_notes)>1000
    or p_malus is null or p_specials is null or cardinality(p_malus)<>(select count(distinct x) from unnest(p_malus) x)
    or cardinality(p_specials)<>(select count(distinct x) from unnest(p_specials) x) then raise exception 'Invalid registry data' using errcode='22023'; end if;
  perform fc_private.fanta_official_ensure_rules(v_game);
  perform 1 from fc_private.fanta_official_registry where source_game_id=v_game for update;
  if exists(select 1 from fc_private.fanta_official_registry where source_game_id=v_game and rules_published) then raise exception 'Published' using errcode='PT423'; end if;
  if p_delivery='delivered' then
    select kind into v_kind from fc_private.fanta_official_rules where source_game_id=v_game and rule_key=p_category and active;
    if v_kind is distinct from 'category' then raise exception 'Invalid category' using errcode='22023'; end if;
  elsif p_category is not null then raise exception 'Category not allowed' using errcode='22023'; end if;
  if exists(select 1 from unnest(p_malus) k where not exists(select 1 from fc_private.fanta_official_rules r where r.source_game_id=v_game and r.rule_key=k and r.kind='malus' and r.active))
    or exists(select 1 from unnest(p_specials) k where not exists(select 1 from fc_private.fanta_official_rules r where r.source_game_id=v_game and r.rule_key=k and r.kind='special' and r.active and r.rule_key in ('greeting-card','broken-gift'))) then
    raise exception 'Invalid rule selection' using errcode='22023'; end if;
  select * into v_old from fc_private.fanta_official_gifts where source_game_id=v_game and giver_id=p_giver for update;
  if (v_old.giver_id is null and p_revision is not null) or (v_old.giver_id is not null and p_revision is distinct from v_old.revision) then
    raise exception 'Stale gift' using errcode='PT409'; end if;
  insert into fc_private.fanta_official_gifts(source_game_id,giver_id,delivery,category_key,notes,malus_keys,manual_special_keys,revision)
    values(v_game,p_giver,p_delivery,p_category,p_notes,p_malus,p_specials,coalesce(v_old.revision,0)+1)
  on conflict(source_game_id,giver_id) do update set delivery=excluded.delivery,category_key=excluded.category_key,notes=excluded.notes,
    malus_keys=excluded.malus_keys,manual_special_keys=excluded.manual_special_keys,revision=excluded.revision,updated_at=clock_timestamp();
  return fc_api.fanta_official_registry_admin();
end $$;

create function fc_api.fanta_official_rules_save(p_revision integer,p_rules jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_game uuid; v_revision integer; v_started boolean;
begin
  if not fc_private.is_edition_admin(2026) then raise exception 'Admin required' using errcode='42501'; end if;
  select g.id into v_game from fc_private.games g join fc_private.editions e on e.id=g.edition_id join fc_private.secret_state s on s.game_id=g.id
    where g.edition_id=2026 and g.kind='official' and e.activated_at is not null and s.drawn_at is not null;
  if v_game is null or jsonb_typeof(p_rules)<>'array' then raise exception 'Invalid rules' using errcode='22023'; end if;
  perform fc_private.fanta_official_ensure_rules(v_game);
  select rules_revision into v_revision from fc_private.fanta_official_registry where source_game_id=v_game for update;
  if p_revision is distinct from v_revision then raise exception 'Stale rules' using errcode='PT409'; end if;
  select exists(select 1 from fc_private.fanta_official_gifts where source_game_id=v_game) into v_started;
  if (select rules_published from fc_private.fanta_official_registry where source_game_id=v_game) then raise exception 'Published' using errcode='PT423'; end if;
  if jsonb_array_length(p_rules)<(select count(*) from fc_private.fanta_official_rules where source_game_id=v_game)
    or jsonb_array_length(p_rules)>100
    or jsonb_array_length(p_rules)<>(select count(distinct x->>'key') from jsonb_array_elements(p_rules) x)
    or exists(select 1 from fc_private.fanta_official_rules r where r.source_game_id=v_game and not exists(select 1 from jsonb_array_elements(p_rules) x where x->>'key'=r.rule_key)) then
    raise exception 'Invalid rule count' using errcode='22023'; end if;
  if v_started and exists(select 1 from jsonb_array_elements(p_rules) x join fc_private.fanta_official_rules r on r.source_game_id=v_game and r.rule_key=x->>'key' and r.kind=x->>'kind'
      where r.label is distinct from x->>'label' or r.description is distinct from x->>'description' or r.active is distinct from (x->>'active')::boolean or r.sort_order is distinct from (x->>'order')::integer) then
    raise exception 'Structural rules locked' using errcode='PT422'; end if;
  if exists(select 1 from jsonb_array_elements(p_rules) x where
    jsonb_typeof(x->'key')<>'string' or jsonb_typeof(x->'kind')<>'string' or jsonb_typeof(x->'label')<>'string' or jsonb_typeof(x->'description')<>'string'
    or (x->>'kind' in ('category','malus') and jsonb_typeof(x->'points')<>'number')
    or x->>'kind' not in ('category','malus','special')
    or jsonb_typeof(x->'active')<>'boolean' or jsonb_typeof(x->'order')<>'number'
    or (x->>'points' is not null and jsonb_typeof(x->'points')<>'number') or (x->>'threshold' is not null and jsonb_typeof(x->'threshold')<>'number')
    ) then raise exception 'Invalid rule fields' using errcode='22023'; end if;
  if exists(select 1 from jsonb_array_elements(p_rules) x where not exists(select 1 from fc_private.fanta_official_rules r where r.source_game_id=v_game and r.rule_key=x->>'key' and r.kind=x->>'kind')
    and (v_started or x->>'kind'='special')) then
    if v_started then raise exception 'Structural rules locked' using errcode='PT422'; end if;
    raise exception 'Rule identity mismatch' using errcode='22023'; end if;
  insert into fc_private.fanta_official_rules(source_game_id,rule_key,kind,label,description,points,threshold,active,sort_order)
    select v_game,x->>'key',x->>'kind',x->>'label',x->>'description',(x->>'points')::numeric,nullif(x->>'threshold','')::integer,(x->>'active')::boolean,(x->>'order')::integer
    from jsonb_array_elements(p_rules) x where not exists(select 1 from fc_private.fanta_official_rules r where r.source_game_id=v_game and r.rule_key=x->>'key');
  update fc_private.fanta_official_rules r set label=x->>'label',description=x->>'description',points=nullif(x->>'points','')::numeric,
    threshold=nullif(x->>'threshold','')::integer,active=(x->>'active')::boolean,sort_order=(x->>'order')::integer
    from jsonb_array_elements(p_rules) x where r.source_game_id=v_game and r.rule_key=x->>'key';
  update fc_private.fanta_official_registry set rules_revision=rules_revision+1 where source_game_id=v_game;
  return fc_api.fanta_official_rules_admin();
end $$;

revoke all on function fc_private.fanta_official_ensure_rules(uuid) from public,anon,authenticated,service_role;
revoke all on function fc_api.fanta_official_registry_admin(),fc_api.fanta_official_rules_admin(),fc_api.fanta_official_gift_save(uuid,text,text,text,text[],text[],integer),
  fc_api.fanta_official_rules_save(integer,jsonb) from public,anon,service_role;
grant execute on function fc_api.fanta_official_registry_admin(),fc_api.fanta_official_rules_admin(),fc_api.fanta_official_gift_save(uuid,text,text,text,text[],text[],integer),
  fc_api.fanta_official_rules_save(integer,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
