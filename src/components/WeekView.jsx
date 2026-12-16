import { useMemo } from 'react'
import { CONFIG } from '../config.js'
import { addDays, dayNum, isoWeek, monthShort, startOfWeek, weekdayShort } from '../lib/dates.js'
import { resolveDay } from '../lib/status.js'
import { NameTag } from './Names.jsx'

export default function WeekView({ date, today, persons, changes, meals, onShift, onToday, onPick }) {
  const start = startOfWeek(date)
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i))
  const end = days[6]

  const resolved = useMemo(
    () => days.map((d) => resolveDay({ persons, changes, date: d })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [persons, changes, start],
  )

  return (
    <div className="week">
      <div className="week-nav">
        <div>
          <h1 className="week-title">Vecka {isoWeek(start)}</h1>
          <p className="day-sub">
            {dayNum(start)} {monthShort(start)} till {dayNum(end)} {monthShort(end)}
          </p>
        </div>
        <div className="spacer" />
        <button type="button" className="btn icon" onClick={() => onShift(-7)} aria-label="Föregående vecka">‹</button>
        <button type="button" className="btn small" onClick={onToday} disabled={days.includes(today)}>Idag</button>
        <button type="button" className="btn icon" onClick={() => onShift(7)} aria-label="Nästa vecka">›</button>
      </div>

      <div className="week-grid">
        {days.map((d, i) => {
          const r = resolved[i]
          const meal = meals.get(`${d}|${CONFIG.maltid}`)
          const cook = persons.find((p) => p.id === meal?.cook_id)
          const cls = 'cell' + (d === today ? ' today' : '') + (d < today ? ' past' : '')
          return (
            <button key={d} type="button" className={cls} onClick={() => onPick(d)}
              aria-label={`${weekdayShort(d)} ${dayNum(d)}, ${r.count} äter hemma`}>
              <span className="cell-head">
                <span>{weekdayShort(d)}</span>
                <span className="cell-date">{dayNum(d)}</span>
              </span>
              <span className="cell-count">{r.count}<span className="cell-count-label">äter</span></span>
              <span className="cell-dish">{meal?.dish || <span className="muted">Ingen mat vald</span>}</span>
              {cook && <span className="cell-meta">Lagar: {cook.namn}</span>}
              <span className="cell-names">
                {r.entries.map((e) => <NameTag key={e.person.id} entry={e} />)}
              </span>
              {meal?.comment && <span className="cell-comment">{meal.comment}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
