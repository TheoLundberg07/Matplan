import { useMemo, useRef } from 'react'
import { CONFIG } from '../config.js'
import { dayNum, isoWeek, monthLong, relativeLabel, weekdayLong } from '../lib/dates.js'
import { isLateMs, personEats, resolveDay } from '../lib/status.js'
import { NameTag } from './Names.jsx'
import LateBanner from './LateBanner.jsx'
import MealCard from './MealCard.jsx'

export default function DayView({
  date, today, persons, changes, meals, me, offline, now,
  onToggle, onSaveMeal, onShift, onToday, onBackToWeek,
}) {
  const { entries, count, lateEvents } = useMemo(
    () => resolveDay({ persons, changes, date }),
    [persons, changes, date],
  )
  const meal = meals.get(`${date}|${CONFIG.maltid}`)
  const past = date < today
  const eating = me ? personEats({ person: me, changes, date }) : false
  const wouldBeLate = isLateMs(now(), date)
  const rel = relativeLabel(date, today)

  // Svep vänster/höger för att byta dag
  const touch = useRef(null)
  const onTouchStart = (e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }
  const onTouchEnd = (e) => {
    const s = touch.current
    touch.current = null
    if (!s) return
    const dx = e.changedTouches[0].clientX - s.x
    const dy = e.changedTouches[0].clientY - s.y
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) onShift(dx < 0 ? 1 : -1)
  }

  const disabledReason = past ? 'Dagen har passerat' : offline ? 'Offline' : ''
  let sub
  if (past) sub = 'Dagen har passerat'
  else if (offline) sub = 'Offline, kan inte ändra just nu'
  else if (wouldBeLate) sub = 'Sen ändring: kocken ser den'
  else sub = eating ? 'Tryck för att avanmäla dig' : 'Tryck för att anmäla dig'

  return (
    <div className="day" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="day-nav">
        {onBackToWeek && <button type="button" className="btn small" onClick={onBackToWeek}>Veckan</button>}
        <div className="spacer" />
        <button type="button" className="btn icon" onClick={() => onShift(-1)} aria-label="Föregående dag">‹</button>
        <button type="button" className="btn small" onClick={onToday} disabled={date === today}>Idag</button>
        <button type="button" className="btn icon" onClick={() => onShift(1)} aria-label="Nästa dag">›</button>
      </div>

      <header className="day-head">
        <span className="day-num">{dayNum(date)}</span>
        <div>
          <h1 className="day-title">{weekdayLong(date)}</h1>
          <p className="day-sub">
            {monthLong(date)}, vecka {isoWeek(date)}
            {rel && <span className={'chip' + (date === today ? ' today' : '')}>{rel}</span>}
          </p>
        </div>
      </header>

      <MealCard
        key={date}
        meal={meal}
        persons={persons}
        canEdit={Boolean(me?.kanRedigeraMatlista) && !past}
        disabledReason={disabledReason}
        onSave={(v) => onSaveMeal(date, v)}
      />

      <LateBanner key={'b' + date} date={date} events={lateEvents} />

      <section className="people" aria-label="Äter hemma">
        <h2 className="people-head">
          Äter hemma <span className="people-count">{count}</span>
        </h2>
        {entries.length === 0 ? (
          <p className="empty">Ingen är anmäld den här dagen.</p>
        ) : (
          <ul className="people-list">
            {entries.map((e) => (
              <li key={e.person.id} className={me && e.person.id === me.id ? 'me' : ''}>
                <span className="avatar small">{e.person.initial}</span>
                <NameTag entry={e} showTime />
                {me && e.person.id === me.id && <span className="you">du</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {me && (
        <div className="attend">
          <button
            type="button"
            className={'attend-btn ' + (eating ? 'on' : 'off')}
            onClick={() => onToggle(me.id, date, !eating)}
            disabled={Boolean(disabledReason)}
            aria-pressed={eating}
          >
            <span className="attend-main">{eating ? 'Jag äter hemma' : 'Jag äter inte hemma'}</span>
            <span className="attend-sub">{sub}</span>
          </button>
        </div>
      )}
    </div>
  )
}
