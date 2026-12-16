-- =====================================================================
-- Startdata: familjekod och personer.
-- Kör EFTER schema.sql, i Supabase SQL Editor.
--
-- VIKTIGT: Ändra koden och namnen nedan INNAN du kör. Lägg inte din riktiga
-- familjekod i GitHub-repot (repot kan vara publikt). Kör den bara i Supabase.
-- Byta kod senare: kör första blocket igen med en ny kod.
-- Välj en kod på minst 8 tecken, gärna flera ord (t.ex. "gul-bil-tisdag-42").
-- =====================================================================

-- 1) Familjekod
insert into app_config (code_hash)
values (encode(sha256(convert_to('BYT-DENNA-KOD', 'utf8')), 'hex'))
on conflict (id) do update set code_hash = excluded.code_hash;

-- 2) Personer. default_days: mån, tis, ons, tors, fre, lör, sön (t = äter hemma, f = äter inte)
--    Boende äter hemma alla dagar som standard, gäster äter aldrig hemma som standard.
insert into persons (name, kind, default_days, sort_order) values
  ('Boende 1', 'boende', '{t,t,t,t,t,t,t}', 1),
  ('Boende 2', 'boende', '{t,t,t,t,t,t,t}', 2),
  ('Boende 3', 'boende', '{t,t,t,t,t,t,t}', 3),
  ('Boende 4', 'boende', '{t,t,t,t,t,t,t}', 4),
  ('Boende 5', 'boende', '{t,t,t,t,t,t,t}', 5),
  ('Gäst 1',   'gast',   '{f,f,f,f,f,f,f}', 6),
  ('Gäst 2',   'gast',   '{f,f,f,f,f,f,f}', 7),
  ('Gäst 3',   'gast',   '{f,f,f,f,f,f,f}', 8);

-- Exempel på senare ändringar (kör vid behov):
--   Byta namn:            update persons set name = 'Ny' where name = 'Boende 1';
--   Aldrig hemma onsdag:  update persons set default_days = '{t,t,f,t,t,t,t}' where name = 'Boende 2';
--   Gäst kommer fredagar: update persons set default_days = '{f,f,f,f,t,f,f}' where name = 'Gäst 1';
--   Ta bort ur listan:    update persons set active = false where name = 'Gäst 3';
