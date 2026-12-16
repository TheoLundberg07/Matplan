// Demoläge (npm run dev:demo): låtsasdatabas i webbläsaren, för att prova appen utan Supabase.
// Familjekoden i demoläget är "demo". Används aldrig i den riktiga versionen.
import { todayStr, addDays, weekdayIndex } from './dates.js'

const KEY = 'matplan.demo'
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
  return {
    meals: [
      { day: today, meal_type: 'middag', dish: 'Tacos med majssallad', cook_id: 'p1', comment: '' },
      { day: addDays(today, 1), meal_type: 'middag', dish: 'Köttbullar och potatismos', cook_id: 'p2', comment: 'Rester till lunch på torsdag' },
      { day: addDays(today, 2), meal_type: 'middag', dish: 'Äter hos farmor', cook_id: null, comment: 'Vi åker 17:00' },
    ],
    changes: [
      { person_id: 'p3', day: today, meal_type: 'middag', eats: false, created_at: ago(95) },
      { person_id: 'p4', day: today, meal_type: 'middag', eats: false, created_at: ago(40) },
      { person_id: 'p6', day: today, meal_type: 'middag', eats: true, created_at: ago(25) },
      { person_id: 'p7', day: addDays(today, 1), meal_type: 'middag', eats: true, created_at: ago(600) },
      { person_id: 'p5', day: addDays(today, 1), meal_type: 'middag', eats: false, created_at: ago(300) },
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

function check(code) {
  if (code !== CODE) {
    const e = new Error('FEL_KOD')
    e.kind = 'bad_code'
    throw e
  }
}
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

export async function set_attendance({ p_code, p_person, p_day, p_eats, p_meal }) {
  await wait()
  if (p_code !== CODE) throw badCode()
  const s = load()
  const mine = s.changes.filter((c) => c.person_id === p_person && c.day === p_day && c.meal_type === p_meal)
  const last = mine[mine.length - 1]
  const person = PERSONS.find((p) => p.id === p_person)
  const current = last ? last.eats : person.default_days[weekdayIndex(p_day)]
  if (current === p_eats) return
  s.changes.push({ person_id: p_person, day: p_day, meal_type: p_meal, eats: p_eats, created_at: new Date().toISOString() })
  save(s)
}

export async function set_meal({ p_code, p_day, p_dish, p_cook, p_comment, p_meal }) {
  await wait()
  if (p_code !== CODE) throw badCode()
  const s = load()
  s.meals = s.meals.filter((m) => !(m.day === p_day && m.meal_type === p_meal))
  if (p_dish.trim() || p_cook || p_comment.trim()) {
    s.meals.push({ day: p_day, meal_type: p_meal, dish: p_dish.trim(), cook_id: p_cook, comment: p_comment.trim() })
  }
  save(s)
}
