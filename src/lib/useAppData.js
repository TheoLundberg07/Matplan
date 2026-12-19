// Hämtar, cachar och uppdaterar data. Ansvarar för offline-läge och snabba (optimistiska) ändringar.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CONFIG } from '../config.js'
import { addDays } from './dates.js'
import { ApiError, fetchState, setAttendance, setMeal } from './api.js'
import { Person } from './person.js'

const CACHE_KEY = 'matplan.cache'

// Hur långt runt ett datum vi hämtar data
export const rangeFor = (center) => ({ from: addDays(center, -35), to: addDays(center, 120) })

function loadCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY))
    return c?.data ? c : null
  } catch {
    return null
  }
}

export function useAppData({ code, centerDate, onBadCode }) {
  const cached = useMemo(loadCache, [])
  const [data, setData] = useState(cached?.data ?? null)
  const [range, setRange] = useState(cached?.range ?? null)
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' && !navigator.onLine)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [pending, setPending] = useState([]) // ändringar som väntar på att sparas
  const [pendingMeals, setPendingMeals] = useState({})

  const skew = useRef(0) // servertid minus enhetens tid
  const rangeRef = useRef(range)
  const busy = useRef(false)
  const now = useCallback(() => Date.now() + skew.current, [])

  const refresh = useCallback(
    async (center) => {
      if (!code || busy.current) return
      busy.current = true
      const r = center ? rangeFor(center) : rangeRef.current ?? rangeFor(centerDate)
      try {
        const res = await fetchState(code, r.from, r.to)
        skew.current = Date.parse(res.server_now) - Date.now()
        rangeRef.current = r
        setRange(r)
        setData(res)
        setOffline(false)
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ data: res, range: r }))
        } catch { /* full lagring är inte kritiskt */ }
      } catch (e) {
        if (e instanceof ApiError || e?.kind) {
          if (e.kind === 'bad_code') onBadCode?.()
          else if (e.kind === 'network') setOffline(true)
          else setToast('Kunde inte hämta uppgifter. Försöker igen strax.')
        } else setOffline(true)
      } finally {
        busy.current = false
        setLoading(false)
      }
    },
    [code, centerDate, onBadCode],
  )

  // Första hämtningen, och ny hämtning om man bläddrar utanför det hämtade området
  useEffect(() => {
    if (!code) return
    const r = rangeRef.current
    const inside = r && centerDate >= addDays(r.from, 7) && centerDate <= addDays(r.to, -7)
    if (!inside) refresh(centerDate)
    else setLoading(false)
  }, [code, centerDate, refresh])

  // Uppdatera regelbundet, när appen blir synlig och när nätet kommer tillbaka
  useEffect(() => {
    if (!code) return
    const tick = () => document.visibilityState === 'visible' && navigator.onLine && refresh()
    const id = setInterval(tick, CONFIG.pollMs)
    const onVisible = () => tick()
    const onOnline = () => { setOffline(false); refresh() }
    const onOffline = () => setOffline(true)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [code, refresh])

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(id)
  }, [toast])

  const persons = useMemo(() => (data?.persons ?? []).map((p) => new Person(p)), [data])
  const changes = useMemo(() => [...(data?.changes ?? []), ...pending], [data, pending])
  const meals = useMemo(() => {
    const map = new Map((data?.meals ?? []).map((m) => [`${m.day}|${m.meal_type}`, m]))
    for (const [k, v] of Object.entries(pendingMeals)) v ? map.set(k, v) : map.delete(k)
    return map
  }, [data, pendingMeals])

  // Skickar en rad till databasen och visar den direkt (optimistiskt) tills svaret kommit.
  // message: null = låt databasen behålla/tömma meddelandet, text = sätt meddelandet.
  const sendAttendance = useCallback(
    async (personId, day, eats, message, eatsChanged, failText) => {
      if (offline) return false
      const tmp = {
        person_id: personId, day, meal_type: CONFIG.maltid, eats,
        message: message ?? '', eats_changed: eatsChanged,
        created_at: new Date(now()).toISOString(),
      }
      setPending((p) => [...p, tmp])
      try {
        await setAttendance(code, personId, day, eats, message, CONFIG.maltid)
        await refresh()
        return true
      } catch (e) {
        if (e.kind === 'bad_code') onBadCode?.()
        else if (e.kind === 'network') { setOffline(true); setToast('Ingen anslutning. Ändringen sparades inte.') }
        else if (e.kind === 'past') setToast('Dagen har passerat och kan inte ändras.')
        else setToast(failText)
        return false
      } finally {
        setPending((p) => p.filter((x) => x !== tmp))
      }
    },
    [code, offline, refresh, now, onBadCode],
  )

  // Anmäl (eats = true) eller avanmäl (eats = false). Meddelandet töms när läget ändras.
  const toggleAttendance = useCallback(
    (personId, day, eats) => sendAttendance(personId, day, eats, null, true, 'Ändringen kunde inte sparas. Försök igen.'),
    [sendAttendance],
  )

  // Ändra bara meddelandet, läget (eats) lämnas som det är. Tom text tar bort meddelandet.
  const saveMessage = useCallback(
    (personId, day, eats, message) =>
      sendAttendance(personId, day, eats, message.trim(), false, 'Meddelandet kunde inte sparas. Försök igen.'),
    [sendAttendance],
  )

  const saveMeal = useCallback(
    async (day, { dish, cook_ids, served_at, comment }) => {
      if (offline) return false
      const key = `${day}|${CONFIG.maltid}`
      const clean = {
        dish: dish.trim(), cook_ids: cook_ids ?? [], served_at: served_at || null, comment: comment.trim(),
      }
      const empty = !clean.dish && clean.cook_ids.length === 0 && !clean.served_at && !clean.comment
      setPendingMeals((m) => ({
        ...m,
        [key]: empty ? null : { day, meal_type: CONFIG.maltid, ...clean },
      }))
      try {
        await setMeal(code, day, clean, CONFIG.maltid)
        await refresh()
        return true
      } catch (e) {
        if (e.kind === 'bad_code') onBadCode?.()
        else if (e.kind === 'network') { setOffline(true); setToast('Ingen anslutning. Maten sparades inte.') }
        else if (e.kind === 'past') setToast('Dagen har passerat och kan inte ändras.')
        else setToast('Maten kunde inte sparas. Försök igen.')
        return false
      } finally {
        setPendingMeals((m) => { const n = { ...m }; delete n[key]; return n })
      }
    },
    [code, offline, refresh, onBadCode],
  )

  return { data, range, persons, changes, meals, offline, loading, toast, now, toggleAttendance, saveMessage, saveMeal, refresh }
}
