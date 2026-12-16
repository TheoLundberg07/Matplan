// Datumhjälpare. Datum hanteras som strängar "ÅÅÅÅ-MM-DD" och tider räknas i vald tidszon.
import { CONFIG } from '../config.js'

const TZ = CONFIG.tidszon

function parts(ms, tz = TZ) {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
  const o = {}
  for (const p of f.formatToParts(new Date(ms))) o[p.type] = p.value
  return o
}

// Skillnad mot UTC (millisekunder) för tidszonen vid ett visst ögonblick
export function tzOffsetMs(ms, tz = TZ) {
  const p = parts(ms, tz)
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second)
  return asUtc - Math.floor(ms / 1000) * 1000
}

// "2026-12-15" + "23:59" i tidszonen -> UTC-millisekunder
export function zonedToUtcMs(dateStr, hhmm, tz = TZ) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const [h, min] = hhmm.split(':').map(Number)
  const guess = Date.UTC(y, m - 1, d, h, min)
  let utc = guess - tzOffsetMs(guess, tz)
  utc = guess - tzOffsetMs(utc, tz) // rättar till vid sommartidsbyte
  return utc
}

export function todayStr(ms = Date.now(), tz = TZ) {
  const p = parts(ms, tz)
  return `${p.year}-${p.month}-${p.day}`
}

export function dateOfMs(ms, tz = TZ) {
  return todayStr(ms, tz)
}

export function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + n))
  return t.toISOString().slice(0, 10)
}

// Måndag = 0 ... söndag = 6
export function weekdayIndex(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number)
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7
}

export function startOfWeek(dateStr) {
  return addDays(dateStr, -weekdayIndex(dateStr))
}

export function isoWeek(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d))
  const day = (t.getUTCDay() + 6) % 7
  t.setUTCDate(t.getUTCDate() - day + 3)
  const firstThu = new Date(Date.UTC(t.getUTCFullYear(), 0, 4))
  return 1 + Math.round(((t - firstThu) / 86400000 - 3 + ((firstThu.getUTCDay() + 6) % 7)) / 7)
}

const utcNoon = (dateStr) => new Date(dateStr + 'T12:00:00Z')

export function fmt(dateStr, opts) {
  return utcNoon(dateStr).toLocaleDateString('sv-SE', { ...opts, timeZone: 'UTC' })
}

export const weekdayLong = (s) => fmt(s, { weekday: 'long' })
export const weekdayShort = (s) => fmt(s, { weekday: 'short' }).replace('.', '')
export const dayNum = (s) => String(+s.slice(8, 10))
export const monthLong = (s) => fmt(s, { month: 'long' })
export const monthShort = (s) => fmt(s, { month: 'short' }).replace('.', '')

export function fmtTime(isoOrMs, tz = TZ) {
  const ms = typeof isoOrMs === 'number' ? isoOrMs : Date.parse(isoOrMs)
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(ms))
}

export function relativeLabel(dateStr, today) {
  if (dateStr === today) return 'Idag'
  if (dateStr === addDays(today, 1)) return 'Imorgon'
  if (dateStr === addDays(today, -1)) return 'Igår'
  return null
}
