import { useState } from 'react'
import { dateOfMs, fmtTime, weekdayShort } from '../lib/dates.js'

function when(at, date) {
  const ms = Date.parse(at)
  return dateOfMs(ms) === date ? `kl ${fmtTime(ms)}` : `${weekdayShort(dateOfMs(ms))} ${fmtTime(ms)}`
}

// Visar sena ändringar efter deadline. Kommer tillbaka om det tillkommer fler.
export default function LateBanner({ date, events }) {
  const storeKey = 'matplan.seen.' + date
  const [seen, setSeen] = useState(() => {
    try { return Number(localStorage.getItem(storeKey) || 0) } catch { return 0 }
  })
  if (events.length === 0 || events.length <= seen) return null

  const close = () => {
    setSeen(events.length)
    try { localStorage.setItem(storeKey, String(events.length)) } catch { /* inte kritiskt */ }
  }

  return (
    <aside className="banner" role="status">
      <div className="banner-head">
        <strong>{events.length === 1 ? '1 sen ändring' : `${events.length} sena ändringar`}</strong>
        <button type="button" className="btn quiet small" onClick={close}>Stäng</button>
      </div>
      <ul>
        {events.map((e, i) => (
          <li key={i}>
            <span className={e.eats ? 'late-in' : 'late-out'}>{e.person.namn}</span>{' '}
            {e.eats ? 'anmäldes' : 'avanmäldes'} {when(e.at, date)}
          </li>
        ))}
      </ul>
    </aside>
  )
}
