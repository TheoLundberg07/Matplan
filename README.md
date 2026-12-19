# Middag hemma

En liten webbapp där alla i familjen anmäler vilka dagar de äter middag hemma, med överblick över vilka som kommer och vad det blir för mat.

- **Dagsvy** på mobil, **veckovy** på större skärmar
- Boende äter hemma som standard, gäster inte (per veckodag, se `default_days`)
- Anmäl/avanmäl med en knapp längst ned. Ändringar efter deadline (kl. 23:59 dagen innan) blir **röda** (sen anmälan) eller **överstrukna** (sen avanmälan), och en banderoll visar vem som ändrade och när
- Mat, **flera kockar**, **middagstid** och kommentar per dag. Bara boende kan redigera
- Knappen säger vad som händer när du trycker ("Jag äter hemma" / "Jag äter inte hemma"), din status står ovanför
- **Meddelande** till sin anmälan, t.ex. "Kommer hem 18:00" eller "Äter borta"
- Mörkt och ljust tema (följer enheten), DM Sans, guldaccent
- Fungerar som app på hemskärmen (PWA). Offline visas senast hämtade data, men man kan inte ändra
- Hostas på GitHub Pages, data ligger i Supabase (gratis), skyddas av en familjekod

## Sätt upp det (cirka 20 minuter)

### 1. Skapa databasen i Supabase

1. Skapa ett gratiskonto på [supabase.com](https://supabase.com) och ett nytt projekt (välj en region i Europa).
2. Gå till **SQL Editor**, öppna en ny fråga, klistra in hela `supabase/schema.sql` och tryck **Run**.
3. Öppna `supabase/seed.sql`. **Ändra familjekoden** (`BYT-DENNA-KOD`) och namnen på personerna, klistra in i SQL Editor och kör.
   Lägg inte din riktiga kod i repot, kör den bara i Supabase.
4. Hämta projektets adress och nyckel under **Project Settings, API**: *Project URL* och *publishable key* (eller *anon key*). Nyckeln är gjord för att ligga i webbkod, det är familjekoden som skyddar datan.

### 2. Lägg koden på GitHub

```bash
cd matplan
git init
git add .
git commit -m "Första version"
git branch -M main
git remote add origin https://github.com/DITT-ANVANDARNAMN/DITT-REPO.git
git push -u origin main
```

(Skapa det tomma repot på github.com först. På ett gratis konto behöver repot oftast vara publikt för att använda GitHub Pages. Det är okej, för ingenting hemligt ligger i koden.)

### 3. Koppla ihop och publicera

1. I repot: **Settings, Secrets and variables, Actions, New repository secret**. Skapa två:
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_KEY` = publishable/anon-nyckeln
2. **Settings, Pages**: ställ in *Source* på **GitHub Actions**.
3. Gå till fliken **Actions** och kör "Publicera till GitHub Pages" (eller gör en ny push). När det är grönt finns appen på `https://DITT-ANVANDARNAMN.github.io/DITT-REPO/`.

### 4. Använd den

Öppna länken, skriv in familjekoden och välj ditt namn. Lägg sedan till på hemskärmen (iPhone: Dela, Lägg till på hemskärmen. Android: menyn, Installera app). Tryck på namnet uppe i hörnet för att byta person.

## Uppgradera från förra versionen

1. Kör hela `supabase/schema.sql` igen i Supabase SQL Editor. Den är säker att köra om: befintlig mat, kockar och anmälningar flyttas över, och familjekod och personer rörs inte.
2. Pusha koden till GitHub direkt efteråt. Under de minuter mellan steg 1 och att nya versionen är publicerad kan den gamla sidan inte spara mat eller anmälningar.

## Ändra saker

Prova alltid ändringar lokalt först med `npm run dev:demo`, kör `npm test`, och pusha sedan till GitHub så publiceras det automatiskt.

### Kartan över koden

| Fil | Vad den gör |
| --- | --- |
| `src/config.js` | Inställningar: deadline, tidszon, middagstider, uppdateringsintervall |
| `src/styles.css` | All design. Färger och typsnitt som variabler överst |
| `src/lib/person.js` | Personklassen och behörigheterna |
| `src/lib/status.js` | Reglerna för vem som äter och vad som är "sent" |
| `src/lib/api.js` | Anrop till Supabase |
| `src/lib/demoApi.js` | Låtsasdatabasen för `dev:demo` |
| `src/lib/useAppData.js` | Hämtar och sparar data, offline-läge |
| `src/components/DayView.jsx` | Dagsvyn (listan, knappen längst ned) |
| `src/components/WeekView.jsx` | Veckovyn |
| `src/components/MealCard.jsx` | Maten, kockar och tid, samt formuläret för att ändra dem |
| `src/components/MessageSheet.jsx` | Fönstret för meddelanden |
| `supabase/schema.sql` | Databasen. Körs om i Supabase när den ändras |

### Snabba ändringar (bara en rad)

| Vad | Var |
| --- | --- |
| Deadline för sen ändring | `src/config.js`, `deadline`: `dagarFore: 1, tid: '23:59'`. Två dagar innan kl 18:00 blir `dagarFore: 2, tid: '18:00'` |
| Snabbval för middagstid | `src/config.js`, `middagstider`, t.ex. `['17:00', '18:00', '19:30']` |
| Hur ofta appen uppdateras | `src/config.js`, `pollMs` (millisekunder) |
| Tidszon | `src/config.js`, `tidszon`. Byt även `Europe/Stockholm` i `supabase/schema.sql` (två ställen: `set_attendance` och `set_meal`) och kör filen igen |
| Färger och tema | `src/styles.css`, variablerna överst. Ljust tema ligger i `:root`, mörkt i `@media (prefers-color-scheme: dark)` |
| Guldfärgen | `--accent` (ytor och knappar) och `--accent-text` (text). Kontrollera att text får minst 4,5:1 i kontrast mot bakgrunden |
| Typsnitt | Byt paketet (`npm uninstall @fontsource-variable/dm-sans`, installera ett annat från fontsource.org), ändra importen i `src/main.jsx` och `--font` i `src/styles.css` |
| Appens namn | `index.html` (`<title>`), `public/manifest.webmanifest`, och texten i `src/App.jsx` (`brand`) |
| Ikonens färger | `scripts/make-icons.py` (kör `python3 scripts/make-icons.py`) och `public/favicon.svg` |
| Bredden då veckovyn visas | `src/App.jsx`: `useMediaQuery('(min-width: 900px)')` |

### Personer, familjekod och standardveckor (i Supabase)

Kör i Supabase SQL Editor. Exempel finns också längst ned i `supabase/seed.sql`.

```sql
-- Byta namn
update persons set name = 'Ny' where name = 'Boende 1';

-- Aldrig hemma onsdagar (ordning: mån, tis, ons, tors, fre, lör, sön)
update persons set default_days = '{t,t,f,t,t,t,t}' where name = 'Boende 2';

-- Gäst som kommer varje fredag
update persons set default_days = '{f,f,f,f,t,f,f}' where name = 'Gäst 1';

-- Lägga till en person (sort_order styr ordningen i listorna)
insert into persons (name, kind, default_days, sort_order)
values ('Ny person', 'gast', '{f,f,f,f,f,f,f}', 9);

-- Göra en gäst till boende (eller tvärtom)
update persons set kind = 'boende' where name = 'Gäst 1';

-- Ta bort någon ur listorna (historiken ligger kvar)
update persons set active = false where name = 'Gäst 3';
```

Byta familjekod: kör kodblocket i `seed.sql` igen med den nya koden, bara i Supabase. Alla enheter får då skriva in den nya koden nästa gång de öppnar appen.

### Behörigheter

Allt som en person får göra styrs i `src/lib/person.js`, i `BEHORIGHETER`:

```js
const BEHORIGHETER = {
  [TYP.BOENDE]: { kanRedigeraMatlista: true },
  [TYP.GAST]:   { kanRedigeraMatlista: false },
}
```

Låt gäster ändra maten: sätt `kanRedigeraMatlista: true` för `TYP.GAST`.

Lägga till en ny behörighet, t.ex. att bara boende får skriva meddelanden:

1. Lägg till raden i `BEHORIGHETER`: `[TYP.BOENDE]: { kanRedigeraMatlista: true, kanSkrivaMeddelande: true }` och `kanSkrivaMeddelande: false` för gäst.
2. Lägg till en getter i klassen `Person`, bredvid `kanRedigeraMatlista`:
   ```js
   get kanSkrivaMeddelande() {
     return BEHORIGHETER[this.typ]?.kanSkrivaMeddelande ?? false
   }
   ```
3. Använd den där funktionen finns, t.ex. i `src/components/DayView.jsx` runt knappen "Lägg till meddelande": `{me.kanSkrivaMeddelande && (...)}`.

Obs: behörigheterna styr bara vad som visas i appen. Familjekoden är det som skyddar databasen.

### Texter och förslag

- **Meddelandeförslag:** `FORSLAG` överst i `src/components/MessageSheet.jsx`. En lista när man äter, en när man inte gör det.
- **Längsta meddelande:** `maxLength={140}` i `MessageSheet.jsx` och `left(trim(p_message), 140)` i `supabase/schema.sql` (kör filen igen efter ändring). Håll dem lika.
- **Texten på knapparna:** `actionMain` och `actionSub` i `src/components/DayView.jsx`.
- **Rubriker i listorna:** "Äter hemma" och "Meddelanden" i `DayView.jsx`.

### Regler för sena ändringar

- **När något räknas som sent:** `deadlineMs` i `src/lib/status.js`, styrd av `deadline` i `config.js`. Själva tidpunkten sätts av databasens klocka, inte telefonens.
- **Hur sena ändringar ser ut:** rött och överstruket sätts i `NameTag` i `src/components/Names.jsx`, färgerna är `--late` i `styles.css`.
- **Ändra bara meddelandet** räknas aldrig som sen ändring. Det styrs av kolumnen `eats_changed` i databasen.

### Veckovyn och dagsvyn

- **Veckan börjar på måndag.** Det styrs av `weekdayIndex` och `startOfWeek` i `src/lib/dates.js`.
- **Hur många dagar som hämtas:** `rangeFor` i `src/lib/useAppData.js` (just nu 35 dagar bakåt och 120 framåt).
- **Visa fler detaljer i veckovyn**, t.ex. meddelanden: lägg till dem i `src/components/WeekView.jsx`. Varje person i `r.entries` har `message`.

### Ändra databasen

1. Ändra i `supabase/schema.sql`. Använd `add column if not exists` för nya kolumner så att filen går att köra om utan att data försvinner.
2. Kör hela filen i Supabase SQL Editor.
3. Ändra `get_state` så att nya fält skickas till appen, och `src/lib/api.js` om en funktion fått nya parametrar.
4. Gör samma ändring i `src/lib/demoApi.js` så att `dev:demo` fortsätter fungera.
5. Om en funktion får nya parametrar måste du ta bort den gamla versionen med `drop function if exists ...` (se exemplen i schemat), annars finns båda kvar.
6. Pusha koden direkt efter att du kört SQL:en.

### Lägga till lunch (förberett men inte färdigt)

Databasen och datamodellen skiljer redan på måltidstyp (`meal_type`, nu alltid `'middag'`). För lunch behöver du:

1. En andra måltid i gränssnittet: i `DayView.jsx` en `MealCard` och en lista till, per måltid, och i `useAppData.js` ta emot måltidstypen som parameter i stället för `CONFIG.maltid`.
2. Standardveckor per måltid: `persons.default_days` gäller idag middag. Lägg till en kolumn `default_days_lunch` eller en separat tabell.
3. Egen deadline per måltid i `config.js`.

Säg till om du vill att jag bygger det.

## Kör lokalt

```bash
npm install
npm run dev:demo   # prova appen med låtsasdata, ingen Supabase behövs (kod: demo)
npm run dev        # mot riktiga Supabase, kräver .env (kopiera .env.example)
npm test           # testar datum- och sen-logiken
```

## Bra att veta

- **Uppdatering:** appen hämtar nya uppgifter var 20:e sekund och när du öppnar den, inte i realtid.
- **Tid:** "sen" avgörs av databasens klocka och svensk tid, inte av telefonens.
- **Alla kan ändra åt alla** genom att byta profil. Ändringar loggas på den profil man är inne på.
- **Historik:** allt sparas. Gamla dagar går inte att ändra.
- **Supabase gratisnivå:** projekt som inte används på länge kan pausas. Används appen dagligen är det ingen risk, annars kan du väcka projektet i Supabase.
- **Skydd:** familjekoden stoppar utomstående, men välj en kod på minst 8 tecken.
