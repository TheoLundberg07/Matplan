// Små texthjälpare.

// ["Anna"] -> "Anna", ["Anna","Jonas"] -> "Anna och Jonas", tre eller fler -> "Anna, Jonas och Ellen"
export function joinNamn(namn) {
  if (namn.length <= 1) return namn.join('')
  return `${namn.slice(0, -1).join(', ')} och ${namn[namn.length - 1]}`
}

// Kockarna för en måltid som Person-objekt, i samma ordning som personlistan.
// Okända id:n (t.ex. en borttagen person) hoppas över.
export function kockarFor(meal, persons) {
  const ids = meal?.cook_ids ?? []
  return persons.filter((p) => ids.includes(p.id))
}

export function kockText(meal, persons) {
  const k = kockarFor(meal, persons)
  return k.length ? `Lagas av ${joinNamn(k.map((p) => p.namn))}` : ''
}

// "18:00" -> "18:00" (och tomt/ogiltigt -> "")
export function tidText(t) {
  return /^\d{2}:\d{2}$/.test(t ?? '') ? t : ''
}
