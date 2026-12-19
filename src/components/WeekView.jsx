import { useMemo } from 'react'
import { CONFIG } from '../config.js'
import { addDays, dayNum, isoWeek, monthLong, startOfWeek, weekdayShort } from '../lib/dates.js'
import { resolveDay } from '../lib/status.js'
import { kockText, tidText } from '../lib/text.js'
import { Icon } from './Icons.jsx'
import { NameTag, SeatDots } from './Names.jsx'

// Överblick över veckan. Hela veckan är en enda yta med tunna linjer mellan dagarna,
// och tryck på en dag öppnar dagsvyn.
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
      <div className="week-head">
        <div>
          <h1 className="week-title">Vecka {isoWeek(start)}</h1>
          <p className="day-sub">
            {dayNum(start)} {startMonth(start, end)} till {dayNum(end)} {monthLong(end)}
          </p>
        </div>
        <div className="day-controls">
          <button type="button" className="btn icon" onClick={() => onShift(-7)} aria-label="Föregående vecka">
            <Icon name="chevron-left" />
          </button>
          <button type="button" className="btn" onClick={onToday} disabled={days.includes(today)}>Idag</button>
          <button type="button" className="btn icon" onClick={() => onShift(7)} aria-label="Nästa vecka">
            <Icon name="chevron-right" />
          </button>
        </div>
      </div>

      <div className="week-wrap">
        <div className="week-grid">
          {days.map((d, i) => {
            const r = resolved[i]
            const meal = meals.get(`${d}|${CONFIG.maltid}`)
            const cooks = kockText(meal, persons)
            const time = tidText(meal?.served_at)
            const cls = 'col' + (d === today ? ' today' : '') + (d < today ? ' past' : '')
            return (
              <button
                key={d} type="button" className={cls} onClick={() => onPick(d)}
                aria-label={`${weekdayShort(d)} ${dayNum(d)} ${monthLong(d)}, ${r.count} äter hemma. Öppna dagen`}
              >
                <span className="col-bar" />
                <span className="col-head">
                  <span className="col-wd">
                    {weekdayShort(d)}
                    {d === today && <span className="chip today">Idag</span>}
                  </span>
                  <span className="col-num">{dayNum(d)}</span>
                </span>
                <span className="col-count">
                  <span className="col-count-num">{r.count}</span>
                  <span className="col-count-label">äter</span>
                </span>
                <SeatDots entries={r.entries} count={r.count} size={8} />
                <span className={'col-dish' + (meal?.dish ? '' : ' none')}>{meal?.dish || 'Ingen mat vald'}</span>
                {time && <span className="col-meta"><Icon name="clock" size={14} /> kl {time}</span>}
                {cooks && <span className="col-meta">{cooks}</span>}
                <span className="col-names">
                  {r.entries.map((e) => <NameTag key={e.person.id} entry={e} />)}
                </span>
                {meal?.comment && <span className="col-comment">{meal.comment}</span>}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// "14 till 20 december" eller "28 december till 3 januari"
function startMonth(start, end) {
  return monthLong(start) === monthLong(end) ? '' : monthLong(start)
}
