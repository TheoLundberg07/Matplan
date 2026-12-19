import { useMemo, useRef, useState } from 'react'
import { CONFIG } from '../config.js'
import { dayNum, isoWeek, monthLong, relativeLabel, weekdayLong } from '../lib/dates.js'
import { isLateMs, personState, resolveDay } from '../lib/status.js'
import { Icon } from './Icons.jsx'
import { NameTag, SeatDots, lateText } from './Names.jsx'
import LateBanner from './LateBanner.jsx'
import MealCard from './MealCard.jsx'
import MessageSheet from './MessageSheet.jsx'

export default function DayView({
  date, today, persons, changes, meals, me, offline, now,
  onToggle, onSaveMessage, onSaveMeal, onShift, onToday, onBackToWeek,
}) {
  const { entries, notes, count, lateEvents } = useMemo(
    () => resolveDay({ persons, changes, date }),
    [persons, changes, date],
  )
  const [sheet, setSheet] = useState(false)
  const meal = meals.get(`${date}|${CONFIG.maltid}`)
  const past = date < today
  const mine = me ? personState({ person: me, changes, date }) : { eats: false, message: '' }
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

  // Knappen säger vad som HÄNDER när man trycker, inte hur det är nu.
  // Hur det är nu står i raden ovanför knappen.
  const actionMain = mine.eats ? 'Jag äter inte hemma' : 'Jag äter hemma'
  let actionSub
  if (past) actionSub = 'Dagen har passerat'
  else if (offline) actionSub = 'Offline, kan inte ändra just nu'
  else {
    actionSub = mine.eats ? 'Avanmäl dig' : 'Anmäl dig'
    if (wouldBeLate) actionSub += '. Räknas som sen ändring'
  }

  return (
    <div className="day" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {onBackToWeek && (
        <button type="button" className="btn back" onClick={onBackToWeek}>
          <Icon name="calendar" size={18} /> Veckan
        </button>
      )}

      <header className="day-head">
        <div className="day-head-text">
          <h1 className="day-title">{weekdayLong(date)}</h1>
          <p className="day-sub">
            <span>{dayNum(date)} {monthLong(date)}, vecka {isoWeek(date)}</span>
            {rel && <span className={'chip' + (date === today ? ' today' : '')}>{rel}</span>}
          </p>
        </div>
        <div className="day-controls">
          {date !== today && <button type="button" className="btn" onClick={onToday}>Idag</button>}
          <button type="button" className="btn icon" onClick={() => onShift(-1)} aria-label="Föregående dag">
            <Icon name="chevron-left" />
          </button>
          <button type="button" className="btn icon" onClick={() => onShift(1)} aria-label="Nästa dag">
            <Icon name="chevron-right" />
          </button>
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
        <div className="people-bar">
          <h2 className="people-head">
            Äter hemma <span className="count-pill">{count}</span>
          </h2>
          <SeatDots entries={entries} count={count} />
        </div>
        {entries.length === 0 ? (
          <p className="empty">Ingen är anmäld den här dagen.</p>
        ) : (
          <ul className="people-list">
            {entries.map((e) => {
              const isMe = me && e.person.id === me.id
              const sub = lateText(e)
              return (
                <li key={e.person.id}>
                  <span className={'avatar' + (isMe ? ' me' : '')}>{e.person.initial}</span>
                  <span className="person-text">
                    <NameTag entry={e} />
                    {sub && <span className="person-sub">{sub}</span>}
                    {e.message && <span className="person-msg">{e.message}</span>}
                  </span>
                  {isMe && <span className="you">du</span>}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {notes.length > 0 && (
        <section className="people notes" aria-label="Meddelanden från dem som inte äter hemma">
          <div className="people-bar"><h2 className="people-head">Meddelanden</h2></div>
          <ul className="people-list">
            {notes.map((e) => (
              <li key={e.person.id}>
                <span className={'avatar' + (me && e.person.id === me.id ? ' me' : '')}>{e.person.initial}</span>
                <span className="person-text">
                  <span className="name">{e.person.namn}</span>
                  <span className="person-msg">{e.message}</span>
                </span>
                {me && e.person.id === me.id && <span className="you">du</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {me && (
        <div className="attend">
          <div className="attend-inner">
            <div className="attend-meta">
              <p className={'attend-status' + (mine.eats ? ' on' : '')} aria-live="polite">
                {mine.eats && <Icon name="check" size={16} stroke={2.6} />}
                {mine.eats ? 'Du äter hemma' : 'Du äter inte hemma'}
              </p>
              <button
                type="button" className="link-btn" onClick={() => setSheet(true)}
                disabled={Boolean(disabledReason)}
              >
                <Icon name="message" size={16} />
                {mine.message ? 'Ändra meddelande' : 'Lägg till meddelande'}
              </button>
            </div>
            <button
              type="button"
              className={'attend-btn ' + (mine.eats ? 'stop' : 'go')}
              onClick={() => onToggle(me.id, date, !mine.eats)}
              disabled={Boolean(disabledReason)}
            >
              <span className="attend-main">{actionMain}</span>
              <span className="attend-sub">{actionSub}</span>
            </button>
          </div>
        </div>
      )}

      {sheet && me && (
        <MessageSheet
          eats={mine.eats}
          initial={mine.message}
          dayLabel={`${weekdayLong(date)} ${dayNum(date)} ${monthLong(date)}`}
          onSave={(text) => onSaveMessage(me.id, date, mine.eats, text)}
          onClose={() => setSheet(false)}
        />
      )}
    </div>
  )
}
