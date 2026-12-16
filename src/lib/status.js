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

/**
 * Räknar ut läget för en dag.
 * persons: Person[] (i den ordning de ska visas)
 * changes: alla ändringar {person_id, day, meal_type, eats, created_at}
 *
 * Regler:
 *  - Senaste ändringen för personen den dagen gäller, annars veckodagens standard.
 *  - Äter + sen ändring     -> visas i rött, räknas med
 *  - Äter inte + sen ändring -> visas överstruken, räknas inte
 *  - Äter inte + i tid      -> visas inte
 */
export function resolveDay({ persons, changes, date, mealType = CONFIG.maltid, cfg = CONFIG }) {
  const wd = weekdayIndex(date)
  const forDay = changes.filter((c) => c.day === date && c.meal_type === mealType)
  const byPerson = new Map()
  for (const c of forDay) {
    const list = byPerson.get(c.person_id) ?? []
    list.push(c)
    byPerson.set(c.person_id, list)
  }

  const known = new Map(persons.map((p) => [p.id, p]))
  const entries = []
  for (const person of persons) {
    const list = (byPerson.get(person.id) ?? []).sort(
      (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at),
    )
    const last = list[list.length - 1]
    let eats, late = false, at = null
    if (last) {
      eats = last.eats
      late = isLate(last.created_at, date, cfg)
      at = last.created_at
    } else {
      eats = person.aterHemmaStandard(wd)
    }
    if (eats || late) entries.push({ person, eats, late, at })
  }
  // De som äter först (i personordning), överstrukna sist
  entries.sort((a, b) => Number(b.eats) - Number(a.eats))

  const lateEvents = forDay
    .filter((c) => known.has(c.person_id) && isLate(c.created_at, date, cfg))
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
    .map((c) => ({ person: known.get(c.person_id), eats: c.eats, at: c.created_at }))

  return { entries, count: entries.filter((e) => e.eats).length, lateEvents }
}

// Vad personen har för läge just nu (för knappen längst ned)
export function personEats({ person, changes, date, mealType = CONFIG.maltid }) {
  const mine = changes
    .filter((c) => c.person_id === person.id && c.day === date && c.meal_type === mealType)
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
  const last = mine[mine.length - 1]
  return last ? last.eats : person.aterHemmaStandard(weekdayIndex(date))
}
