import { fmtTime } from '../lib/dates.js'

// Ett namn med rätt markering: rött = sen anmälan, överstruket = sen avanmälan
export function NameTag({ entry, showTime = false }) {
  const { person, eats, late, at } = entry
  const cls = late ? (eats ? 'name late-in' : 'name late-out') : 'name'
  const label = late ? (eats ? 'sen anmälan' : 'sen avanmälan') : undefined
  return (
    <span className={cls} title={label}>
      {person.namn}
      {late && <span className="visually-hidden"> ({label})</span>}
      {showTime && late && at && <span className="name-time"> {fmtTime(at)}</span>}
    </span>
  )
}
