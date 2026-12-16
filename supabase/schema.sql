-- =====================================================================
-- Matplan – databasschema för Supabase
-- Kör hela filen EN gång i Supabase: SQL Editor -> New query -> Run.
-- Familjekod och personer lägger du in med supabase/seed.sql (separat fil).
-- =====================================================================

-- Inställningar (här ligger en hash av familjekoden, aldrig koden i klartext)
create table if not exists app_config (
  id        boolean primary key default true check (id),
  code_hash text not null
);

-- Personer. default_days = standard per veckodag, ordning: mån, tis, ons, tors, fre, lör, sön
create table if not exists persons (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  kind         text not null check (kind in ('boende', 'gast')),
  default_days boolean[] not null default '{t,t,t,t,t,t,t}'
                 check (array_length(default_days, 1) = 7),
  sort_order   int not null default 0,
  active       boolean not null default true
);

-- Måltider. "middag" är en egen typ så att "lunch" kan läggas till senare.
create table if not exists meals (
  day        date not null,
  meal_type  text not null default 'middag',
  dish       text not null default '',
  cook_id    uuid references persons(id) on delete set null,
  comment    text not null default '',
  updated_at timestamptz not null default now(),
  primary key (day, meal_type)
);

-- Alla anmälningar/avanmälningar sparas. Den senaste per person och dag gäller.
-- created_at sätts av databasen (servertid), så ingen kan påverka den.
create table if not exists attendance_changes (
  id         bigint generated always as identity primary key,
  person_id  uuid not null references persons(id) on delete cascade,
  day        date not null,
  meal_type  text not null default 'middag',
  eats       boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists attendance_changes_day_idx
  on attendance_changes (day, meal_type);

-- Ingen får läsa eller skriva tabellerna direkt. Allt går via funktionerna nedan,
-- som kräver rätt familjekod.
alter table app_config         enable row level security;
alter table persons            enable row level security;
alter table meals              enable row level security;
alter table attendance_changes enable row level security;
revoke all on app_config, persons, meals, attendance_changes from anon, authenticated;

-- ---------------------------------------------------------------------
-- Intern hjälpfunktion (kan inte anropas utifrån)
-- ---------------------------------------------------------------------
create or replace function _check_code(p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from app_config
    where code_hash = encode(sha256(convert_to(coalesce(p_code, ''), 'utf8')), 'hex')
  ) then
    raise exception 'FEL_KOD';
  end if;
end $$;
revoke execute on function _check_code(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Hämta allt appen behöver för ett datumintervall
-- ---------------------------------------------------------------------
create or replace function get_state(p_code text, p_from date, p_to date)
returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform _check_code(p_code);
  return jsonb_build_object(
    'server_now', now(),
    'persons', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'kind', kind, 'default_days', to_jsonb(default_days)
      ) order by sort_order, name), '[]'::jsonb)
      from persons where active
    ),
    'meals', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'day', day, 'meal_type', meal_type, 'dish', dish, 'cook_id', cook_id, 'comment', comment
      )), '[]'::jsonb)
      from meals where day between p_from and p_to
    ),
    'changes', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'person_id', person_id, 'day', day, 'meal_type', meal_type,
        'eats', eats, 'created_at', created_at
      ) order by created_at, id), '[]'::jsonb)
      from attendance_changes where day between p_from and p_to
    )
  );
end $$;

-- ---------------------------------------------------------------------
-- Anmäl eller avanmäl en person en viss dag
-- ---------------------------------------------------------------------
create or replace function set_attendance(
  p_code text, p_person uuid, p_day date, p_eats boolean, p_meal text default 'middag'
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_current boolean;
begin
  perform _check_code(p_code);

  if p_day < (now() at time zone 'Europe/Stockholm')::date then
    raise exception 'DAGEN_HAR_PASSERAT';
  end if;
  if not exists (select 1 from persons where id = p_person and active) then
    raise exception 'OKAND_PERSON';
  end if;

  -- Nuvarande läge: senaste ändringen, annars personens standard för veckodagen
  select eats into v_current from attendance_changes
   where person_id = p_person and day = p_day and meal_type = p_meal
   order by created_at desc, id desc limit 1;
  if not found then
    select default_days[extract(isodow from p_day)::int] into v_current
      from persons where id = p_person;
  end if;

  -- Ingen ändring om läget redan stämmer (skyddar mot dubbelklick)
  if v_current = p_eats then
    return;
  end if;

  insert into attendance_changes (person_id, day, meal_type, eats)
  values (p_person, p_day, p_meal, p_eats);
end $$;

-- ---------------------------------------------------------------------
-- Spara mat, kock och kommentar för en dag (tomma fält = rensa dagen)
-- ---------------------------------------------------------------------
create or replace function set_meal(
  p_code text, p_day date, p_dish text, p_cook uuid, p_comment text, p_meal text default 'middag'
) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform _check_code(p_code);

  if p_day < (now() at time zone 'Europe/Stockholm')::date then
    raise exception 'DAGEN_HAR_PASSERAT';
  end if;

  p_dish := left(trim(coalesce(p_dish, '')), 200);
  p_comment := left(trim(coalesce(p_comment, '')), 500);

  if p_dish = '' and p_cook is null and p_comment = '' then
    delete from meals where day = p_day and meal_type = p_meal;
  else
    insert into meals (day, meal_type, dish, cook_id, comment)
    values (p_day, p_meal, p_dish, p_cook, p_comment)
    on conflict (day, meal_type) do update
      set dish = excluded.dish, cook_id = excluded.cook_id,
          comment = excluded.comment, updated_at = now();
  end if;
end $$;

-- Bara dessa tre funktioner får anropas av appen
grant execute on function get_state(text, date, date)                      to anon;
grant execute on function set_attendance(text, uuid, date, boolean, text)  to anon;
grant execute on function set_meal(text, date, text, uuid, text, text)     to anon;
