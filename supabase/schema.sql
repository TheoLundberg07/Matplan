-- =====================================================================
-- Matplan – databasschema för Supabase
-- Kör hela filen i Supabase: SQL Editor -> New query -> Run.
-- Filen är säker att köra om: har du redan en äldre version uppgraderas den
-- (flera kockar, middagstid och meddelanden), och din data ligger kvar.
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
  cook_ids   uuid[] not null default '{}',   -- flera kockar möjligt
  served_at  time,                           -- när middagen är klar (tom = ej vald)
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
  message    text not null default '',          -- t.ex. "kommer hem 18:00"
  eats_changed boolean not null default true,   -- false = bara meddelandet ändrades
  created_at timestamptz not null default now()
);
create index if not exists attendance_changes_day_idx
  on attendance_changes (day, meal_type);

-- ---------------------------------------------------------------------
-- Uppgradering från äldre version (gör ingenting om du kör nytt)
-- ---------------------------------------------------------------------
alter table meals              add column if not exists cook_ids uuid[] not null default '{}';
alter table meals              add column if not exists served_at time;
alter table attendance_changes add column if not exists message text not null default '';
alter table attendance_changes add column if not exists eats_changed boolean not null default true;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'meals' and column_name = 'cook_id'
  ) then
    update meals set cook_ids = array[cook_id] where cook_id is not null and cook_ids = '{}';
    alter table meals drop column cook_id;
  end if;
end $$;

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
        'day', day, 'meal_type', meal_type, 'dish', dish,
        'cook_ids', to_jsonb(cook_ids), 'served_at', to_char(served_at, 'HH24:MI'),
        'comment', comment
      )), '[]'::jsonb)
      from meals where day between p_from and p_to
    ),
    'changes', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'person_id', person_id, 'day', day, 'meal_type', meal_type,
        'eats', eats, 'message', message, 'eats_changed', eats_changed,
        'created_at', created_at
      ) order by created_at, id), '[]'::jsonb)
      from attendance_changes where day between p_from and p_to
    )
  );
end $$;

-- ---------------------------------------------------------------------
-- Anmäl eller avanmäl en person en viss dag, och/eller ändra meddelandet.
--   p_message = null : behåll meddelandet om anmälan inte ändras, annars töm det
--   p_message = text : sätt meddelandet (tom text = ta bort det)
-- ---------------------------------------------------------------------
drop function if exists set_attendance(text, uuid, date, boolean, text);

create or replace function set_attendance(
  p_code text, p_person uuid, p_day date, p_eats boolean,
  p_message text default null, p_meal text default 'middag'
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_eats boolean;
  v_msg  text;
begin
  perform _check_code(p_code);

  if p_day < (now() at time zone 'Europe/Stockholm')::date then
    raise exception 'DAGEN_HAR_PASSERAT';
  end if;
  if not exists (select 1 from persons where id = p_person and active) then
    raise exception 'OKAND_PERSON';
  end if;

  -- Nuvarande läge: senaste raden, annars personens standard för veckodagen
  select eats, message into v_eats, v_msg from attendance_changes
   where person_id = p_person and day = p_day and meal_type = p_meal
   order by created_at desc, id desc limit 1;
  if not found then
    select default_days[extract(isodow from p_day)::int] into v_eats
      from persons where id = p_person;
    v_msg := '';
  end if;

  if p_message is null then
    p_message := case when v_eats = p_eats then v_msg else '' end;
  else
    p_message := left(trim(p_message), 140);
  end if;

  -- Ingen ändring om både läge och meddelande redan stämmer (skyddar mot dubbelklick)
  if v_eats = p_eats and v_msg = p_message then
    return;
  end if;

  insert into attendance_changes (person_id, day, meal_type, eats, message, eats_changed)
  values (p_person, p_day, p_meal, p_eats, p_message, v_eats <> p_eats);
end $$;

-- ---------------------------------------------------------------------
-- Spara mat, kockar, middagstid och kommentar för en dag
-- (allt tomt = rensa dagen). p_time som "HH:MM" eller tom.
-- ---------------------------------------------------------------------
drop function if exists set_meal(text, date, text, uuid, text, text);

create or replace function set_meal(
  p_code text, p_day date, p_dish text, p_cooks uuid[], p_time text,
  p_comment text, p_meal text default 'middag'
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_cooks uuid[];
  v_time  time;
begin
  perform _check_code(p_code);

  if p_day < (now() at time zone 'Europe/Stockholm')::date then
    raise exception 'DAGEN_HAR_PASSERAT';
  end if;

  p_dish    := left(trim(coalesce(p_dish, '')), 200);
  p_comment := left(trim(coalesce(p_comment, '')), 500);
  p_time    := nullif(trim(coalesce(p_time, '')), '');
  if p_time is not null then
    if p_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
      raise exception 'FEL_TID';
    end if;
    v_time := p_time::time;
  end if;

  -- Bara kända personer får vara kock
  select coalesce(array_agg(id), '{}') into v_cooks
    from persons where id = any(coalesce(p_cooks, '{}'));

  if p_dish = '' and cardinality(v_cooks) = 0 and v_time is null and p_comment = '' then
    delete from meals where day = p_day and meal_type = p_meal;
  else
    insert into meals (day, meal_type, dish, cook_ids, served_at, comment)
    values (p_day, p_meal, p_dish, v_cooks, v_time, p_comment)
    on conflict (day, meal_type) do update
      set dish = excluded.dish, cook_ids = excluded.cook_ids,
          served_at = excluded.served_at, comment = excluded.comment, updated_at = now();
  end if;
end $$;

-- Bara dessa tre funktioner får anropas av appen
grant execute on function get_state(text, date, date)                              to anon;
grant execute on function set_attendance(text, uuid, date, boolean, text, text)    to anon;
grant execute on function set_meal(text, date, text, uuid[], text, text, text)     to anon;
