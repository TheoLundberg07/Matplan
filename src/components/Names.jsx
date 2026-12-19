import { fmtTime } from '../lib/dates.js'

// Ett namn med rätt markering: rött = sen anmälan, överstruket = sen avanmälan
export function NameTag({ entry }) {
  const { person, eats, late } = entry
  const cls = late ? (eats ? 'name late-in' : 'name late-out') : 'name'
  const label = late ? (eats ? 'sen anmälan' : 'sen avanmälan') : undefined
  return (
    <span className={cls} title={label}>
      {person.namn}
      {late && <span className="visually-hidden"> ({label})</span>}
    </span>
  )
}

// "Anmäld kl 20:58" / "Avanmäld kl 20:43" för sena ändringar
export function lateText(entry) {
  if (!entry.late || !entry.at) return ''
  return `${entry.eats ? 'Anmäld' : 'Avanmäld'} kl ${fmtTime(entry.at)}`
}

// En prick per person: guld = äter, röd = sen anmälan, ring = sen avanmälan
export function SeatDots({ entries, count, size = 10 }) {
  return (
    <span className="seats" role="img" aria-label={`${count} äter hemma`} style={{ '--dot': `${size}px` }}>
      {entries.map((e) => (
        <span
          key={e.person.id}
          className={'seat' + (e.late ? (e.eats ? ' late-in' : ' late-out') : '')}
        />
      ))}
    </span>
  )
}

// Initialer i små cirklar som överlappar, för kockar
export function AvatarStack({ persons }) {
  return (
    <span className="avatar-stack" aria-hidden="true">
      {persons.slice(0, 4).map((p) => <span key={p.id} className="avatar tiny">{p.initial}</span>)}
    </span>
  )
}
