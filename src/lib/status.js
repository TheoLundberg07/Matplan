// Logiken för vem som äter, och vad som är en "sen" ändring.
import { CONFIG } from '../config.js'
import { addDays, weekdayIndex, zonedToUtcMs } from './dates.js'

// Ögonblicket då anmälan/avanmälan för en dag blir "sen".
// Deadline-minuten räknas som inräknad (23:59 betyder till och med 23:59:59).
export function deadlineMs(dateStr, cfg = CONFIG) {
  const { dagarFore, tid } = cfg.deadline
  return zonedToUtcMs(addDays(dateStr, -dagarFore), tid) + 60_000
}

export function isLateMs(ms, dateStr, cfg = CONFIG) {
  return ms >= deadlineMs(dateStr, cfg)
}

export function isLate(createdAtIso, dateStr, cfg = CONFIG) {
  return isLateMs(Date.parse(createdAtIso), dateStr, cfg)
}

const byTime = (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)

// En rad ändrar anmälan om eats_changed inte uttryckligen är false.
// (Rader som bara ändrar meddelandet har eats_changed = false och ska aldrig göra ett namn "sent".)
const changedEats = (c) => c.eats_changed !== false

/**
 * Läget för en person en viss dag, utifrån personens rader (äldst först).
 *  - eats:    senaste raden gäller, annars veckodagens standard
 *  - message: senaste radens meddelande
 *  - late/at: senaste raden som ändrade anmälan, och om den var efter deadline
 */
function stateOf(person, sortedRows, date, cfg) {
  const last = sortedRows[sortedRows.length - 1]
  const lastChange = [...sortedRows].reverse().find(changedEats)
  return {
    eats: last ? last.eats : person.aterHemmaStandard(weekdayIndex(date)),
    message: last?.message ?? '',
    late: lastChange ? isLate(lastChange.created_at, date, cfg) : false,
    at: lastChange?.created_at ?? null,
  }
}

/**
 * Räknar ut läget för en dag.
 * persons: Person[] (i den ordning de ska visas)
 * changes: alla rader {person_id, day, meal_type, eats, message, eats_changed, created_at}
 *
 * Resultat:
 *  - entries: de som syns i listan
 *      äter + sen ändring      -> röd, räknas med
 *      äter inte + sen ändring -> överstruken, räknas inte
 *      äter + i tid            -> vanlig rad
 *  - notes: de som inte äter (i tid) men har skrivit ett meddelande, t.ex. "Äter borta"
 *  - lateEvents: sena ändringar av anmälan, i tidsordning (till banderollen)
 */
export function resolveDay({ persons, changes, date, mealType = CONFIG.maltid, cfg = CONFIG }) {
  const forDay = changes.filter((c) => c.day === date && c.meal_type === mealType)
  const byPerson = new Map()
  for (const c of forDay) {
    const list = byPerson.get(c.person_id) ?? []
    list.push(c)
    byPerson.set(c.person_id, list)
  }

  const known = new Map(persons.map((p) => [p.id, p]))
  const entries = []
  const notes = []
  for (const person of persons) {
    const rows = (byPerson.get(person.id) ?? []).slice().sort(byTime)
    const s = stateOf(person, rows, date, cfg)
    const entry = { person, eats: s.eats, late: s.late, at: s.at, message: s.message }
    if (s.eats || s.late) entries.push(entry)
    else if (s.message) notes.push(entry)
  }
  // De som äter först (i personordning), överstrukna sist
  entries.sort((a, b) => Number(b.eats) - Number(a.eats))

  const lateEvents = forDay
    .filter((c) => known.has(c.person_id) && changedEats(c) && isLate(c.created_at, date, cfg))
    .sort(byTime)
    .map((c) => ({ person: known.get(c.person_id), eats: c.eats, at: c.created_at }))

  return { entries, notes, count: entries.filter((e) => e.eats).length, lateEvents }
}

// Personens eget läge just nu (för knappen och meddelandet längst ned)
export function personState({ person, changes, date, mealType = CONFIG.maltid, cfg = CONFIG }) {
  const rows = changes
    .filter((c) => c.person_id === person.id && c.day === date && c.meal_type === mealType)
    .sort(byTime)
  const { eats, message } = stateOf(person, rows, date, cfg)
  return { eats, message }
}

export function personEats(args) {
  return personState(args).eats
}
