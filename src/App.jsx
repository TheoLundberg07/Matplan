import { useCallback, useEffect, useMemo, useState } from 'react'
import { addDays, todayStr } from './lib/dates.js'
import { configured, isDemo } from './lib/api.js'
import { useAppData } from './lib/useAppData.js'
import { useMediaQuery } from './lib/useMediaQuery.js'
import CodeScreen from './components/CodeScreen.jsx'
import ProfilePicker from './components/ProfilePicker.jsx'
import DayView from './components/DayView.jsx'
import WeekView from './components/WeekView.jsx'
import { Logo } from './components/Icons.jsx'

const store = {
  get: (k) => { try { return localStorage.getItem(k) } catch { return null } },
  set: (k, v) => { try { localStorage.setItem(k, v) } catch { /* inte kritiskt */ } },
  del: (k) => { try { localStorage.removeItem(k) } catch { /* inte kritiskt */ } },
}

export default function App() {
  const [code, setCode] = useState(() => store.get('matplan.code'))
  const [codeError, setCodeError] = useState(false)
  const [personId, setPersonId] = useState(() => store.get('matplan.person'))
  const [picker, setPicker] = useState(false)
  const [mode, setMode] = useState('vecka') // används bara på breda skärmar
  const wide = useMediaQuery('(min-width: 900px)')

  // Håller "idag" rätt även om appen står öppen över midnatt
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30000)
    return () => clearInterval(id)
  }, [])

  const [viewDate, setViewDate] = useState(() => todayStr())

  const onBadCode = useCallback(() => {
    store.del('matplan.code')
    store.del('matplan.cache')
    setCode(null)
    setCodeError(true)
  }, [])

  const { data, range, persons, changes, meals, offline, loading, toast, now, toggleAttendance, saveMessage, saveMeal } =
    useAppData({ code, centerDate: viewDate, onBadCode })

  const today = todayStr(now())
  const me = useMemo(() => persons.find((p) => p.id === personId) ?? null, [persons, personId])

  if (!configured) {
    return (
      <main className="gate">
        <h1 className="gate-title">Appen är inte kopplad till någon databas</h1>
        <p className="gate-lead">Saknar VITE_SUPABASE_URL och VITE_SUPABASE_KEY. Se README för hur du lägger in dem.</p>
      </main>
    )
  }

  if (!code) {
    return (
      <CodeScreen
        error={codeError}
        onSubmit={(c) => { store.set('matplan.code', c); setCodeError(false); setCode(c) }}
      />
    )
  }

  if (!data) {
    return (
      <main className="gate">
        <p className="gate-lead" role="status">
          {loading ? 'Hämtar uppgifter...' : offline ? 'Ingen anslutning och ingen sparad data ännu. Anslut till nätet och öppna appen igen.' : 'Kunde inte hämta uppgifter.'}
        </p>
      </main>
    )
  }

  const pick = (id) => { store.set('matplan.person', id); setPersonId(id); setPicker(false) }

  if (picker || !me) {
    return (
      <ProfilePicker
        persons={persons}
        currentId={me?.id}
        onPick={pick}
        onClose={me ? () => setPicker(false) : null}
        onChangeCode={() => { store.del('matplan.code'); setCode(null) }}
      />
    )
  }

  const shift = (n) => setViewDate((d) => addDays(d, n))
  const covered = range && viewDate >= range.from && viewDate <= range.to
  const showWeek = wide && mode === 'vecka'

  return (
    <div className="shell">
      <header className="topbar">
        <span className="brand"><Logo size={20} />Middag hemma{isDemo && <span className="chip">demo</span>}</span>
        <button type="button" className="profile-chip" onClick={() => setPicker(true)} aria-label={`Inloggad som ${me.namn}. Byt person`}>
          <span className="avatar small me">{me.initial}</span>
          <span>{me.namn}</span>
        </button>
      </header>

      {offline && (
        <div className="offline" role="status">
          Offline. Du ser senast hämtade uppgifter men kan inte ändra just nu.
        </div>
      )}

      {!covered ? (
        <p className="empty centered" role="status">
          {offline ? 'Ingen sparad data för den här perioden offline.' : 'Hämtar uppgifter...'}
        </p>
      ) : showWeek ? (
        <WeekView
          date={viewDate} today={today} persons={persons} changes={changes} meals={meals}
          onShift={shift} onToday={() => setViewDate(today)}
          onPick={(d) => { setViewDate(d); setMode('dag') }}
        />
      ) : (
        <DayView
          date={viewDate} today={today} persons={persons} changes={changes} meals={meals}
          me={me} offline={offline} now={now}
          onToggle={toggleAttendance} onSaveMessage={saveMessage} onSaveMeal={saveMeal}
          onShift={shift} onToday={() => setViewDate(today)}
          onBackToWeek={wide ? () => setMode('vecka') : null}
        />
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}
