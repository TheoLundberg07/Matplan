// Demoläge (npm run dev:demo): låtsasdatabas i webbläsaren, för att prova appen utan Supabase.
// Familjekoden i demoläget är "demo". Används aldrig i den riktiga versionen.
import { todayStr, addDays, weekdayIndex } from './dates.js'

const KEY = 'matplan.demo2'
const CODE = 'demo'

const PERSONS = [
  ['Anna', 'boende', 1], ['Jonas', 'boende', 2], ['Ellen', 'boende', 3],
  ['Mio', 'boende', 4], ['Lisa', 'boende', 5],
  ['Kim', 'gast', 6], ['Sam', 'gast', 7], ['Nora', 'gast', 8],
].map(([name, kind, i]) => ({
  id: `p${i}`, name, kind,
  default_days: kind === 'boende' ? [true, true, true, true, true, true, true] : [false, false, false, false, false, false, false],
}))

function seed() {
  const today = todayStr()
  const ago = (min) => new Date(Date.now() - min * 60000).toISOString()
  const row = (person_id, day, eats, created_at, message = '', eats_changed = true) =>
    ({ person_id, day, meal_type: 'middag', eats, message, eats_changed, created_at })
  return {
    meals: [
      { day: today, meal_type: 'middag', dish: 'Tacos med majssallad', cook_ids: ['p1', 'p2'], served_at: '18:00', comment: '' },
      { day: addDays(today, 1), meal_type: 'middag', dish: 'Köttbullar och potatismos', cook_ids: ['p2'], served_at: '18:30', comment: 'Rester till lunch på torsdag' },
      { day: addDays(today, 2), meal_type: 'middag', dish: 'Äter hos farmor', cook_ids: [], served_at: '17:00', comment: 'Vi åker 17:00' },
    ],
    changes: [
      row('p3', today, false, ago(95)),
      row('p3', today, false, ago(90), 'Äter borta', false),
      row('p4', today, false, ago(40)),
      row('p6', today, true, ago(25), 'Kommer hem 18:30'),
      row('p5', today, true, ago(300), 'Kommer hem 19:00', false),
      row('p7', addDays(today, 1), true, ago(600)),
      row('p5', addDays(today, 1), false, ago(300)),
    ],
  }
}

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY))
    if (s) return s
  } catch { /* ignoreras */ }
  const s = seed()
  localStorage.setItem(KEY, JSON.stringify(s))
  return s
}
const save = (s) => localStorage.setItem(KEY, JSON.stringify(s))
const wait = (ms = 120) => new Promise((r) => setTimeout(r, ms))

function badCode() {
  const e = new Error('FEL_KOD'); e.kind = 'bad_code'; return e
}

export async function get_state({ p_code, p_from, p_to }) {
  await wait()
  if (p_code !== CODE) throw badCode()
  const s = load()
  return {
    server_now: new Date().toISOString(),
    persons: PERSONS,
    meals: s.meals.filter((m) => m.day >= p_from && m.day <= p_to),
    changes: s.changes.filter((c) => c.day >= p_from && c.day <= p_to),
  }
}

// Samma regler som databasfunktionen set_attendance
export async function set_attendance({ p_code, p_person, p_day, p_eats, p_message, p_meal }) {
  await wait()
  if (p_code !== CODE) throw badCode()
  const s = load()
  const mine = s.changes.filter((c) => c.person_id === p_person && c.day === p_day && c.meal_type === p_meal)
  const last = mine[mine.length - 1]
  const person = PERSONS.find((p) => p.id === p_person)
  const curEats = last ? last.eats : person.default_days[weekdayIndex(p_day)]
  const curMsg = last ? last.message : ''
  const message = p_message == null ? (curEats === p_eats ? curMsg : '') : p_message.trim().slice(0, 140)
  if (curEats === p_eats && curMsg === message) return
  s.changes.push({
    person_id: p_person, day: p_day, meal_type: p_meal, eats: p_eats, message,
    eats_changed: curEats !== p_eats, created_at: new Date().toISOString(),
  })
  save(s)
}

export async function set_meal({ p_code, p_day, p_dish, p_cooks, p_time, p_comment, p_meal }) {
  await wait()
  if (p_code !== CODE) throw badCode()
  const s = load()
  s.meals = s.meals.filter((m) => !(m.day === p_day && m.meal_type === p_meal))
  const cook_ids = (p_cooks ?? []).filter((id) => PERSONS.some((p) => p.id === id))
  const dish = p_dish.trim()
  const comment = p_comment.trim()
  const served_at = p_time || null
  if (dish || cook_ids.length || served_at || comment) {
    s.meals.push({ day: p_day, meal_type: p_meal, dish, cook_ids, served_at, comment })
  }
  save(s)
}
