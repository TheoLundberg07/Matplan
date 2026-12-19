// Enkla tester för datum- och sen-logiken. Kör: npm test
import assert from 'node:assert/strict'
import { zonedToUtcMs, addDays, weekdayIndex, startOfWeek, isoWeek, todayStr } from '../src/lib/dates.js'
import { deadlineMs, isLate, resolveDay, personEats, personState } from '../src/lib/status.js'
import { joinNamn, kockarFor, kockText, tidText } from '../src/lib/text.js'
import { Person } from '../src/lib/person.js'
import { CONFIG } from '../src/config.js'

// Testerna ska ge samma resultat oavsett vilken deadline du valt i config.js,
// så de kör alltid med 23:59 dagen innan.
CONFIG.deadline = { dagarFore: 1, tid: '23:59' }

let n = 0
const t = (name, fn) => { fn(); n++; console.log('ok  ', name) }
const iso = (ms) => new Date(ms).toISOString()

t('vintertid: deadline för 16 dec = 16 dec 00:00 svensk tid', () => {
  assert.equal(iso(deadlineMs('2026-12-16')), '2026-12-15T23:00:00.000Z')
})
t('sommartid: deadline för 1 juli = 1 juli 00:00 svensk tid', () => {
  assert.equal(iso(deadlineMs('2027-07-01')), '2027-06-30T22:00:00.000Z')
})
t('sommartidsbyte 2027-03-28 (deadline dagen efter ligger i sommartid)', () => {
  assert.equal(iso(deadlineMs('2027-03-29')), '2027-03-28T22:00:00.000Z')
  assert.equal(iso(deadlineMs('2027-03-28')), '2027-03-27T23:00:00.000Z')
})
t('zonedToUtcMs', () => {
  assert.equal(iso(zonedToUtcMs('2026-12-15', '12:00')), '2026-12-15T11:00:00.000Z')
  assert.equal(iso(zonedToUtcMs('2027-07-01', '12:00')), '2027-07-01T10:00:00.000Z')
})
t('todayStr använder svensk tid (23:30 UTC är redan nästa dag)', () => {
  assert.equal(todayStr(Date.parse('2026-12-15T23:30:00Z')), '2026-12-16')
})
t('veckodagar och veckor', () => {
  assert.equal(weekdayIndex('2026-12-14'), 0) // måndag
  assert.equal(weekdayIndex('2026-12-20'), 6) // söndag
  assert.equal(startOfWeek('2026-12-17'), '2026-12-14')
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(isoWeek('2026-12-15'), 51)
})
t('sen ändring', () => {
  assert.equal(isLate('2026-12-15T22:59:59Z', '2026-12-16'), false) // 23:59:59 svensk tid
  assert.equal(isLate('2026-12-15T23:00:00Z', '2026-12-16'), true) // 00:00 svensk tid
})

const mk = (name, kind, days) => new Person({ id: name, name, kind, default_days: days })
const alla = [true, true, true, true, true, true, true]
const ingen = [false, false, false, false, false, false, false]
const boende = mk('Ellen', 'boende', alla)
const onsFri = mk('Kim', 'boende', [true, true, false, true, true, true, true]) // aldrig hemma onsdag
const gast = mk('Sam', 'gast', ingen)
const persons = [boende, onsFri, gast]
const D = '2026-12-16' // onsdag
const ch = (p, eats, at) => ({ person_id: p.id, day: D, meal_type: 'middag', eats, message: '', eats_changed: true, created_at: at })
// Rad som bara ändrar meddelandet (läget är oförändrat)
const msg = (p, eats, text, at) => ({ person_id: p.id, day: D, meal_type: 'middag', eats, message: text, eats_changed: false, created_at: at })
const EARLY = '2026-12-14T10:00:00Z'
const EARLY2 = '2026-12-14T11:00:00Z'
const LATE = '2026-12-16T09:00:00Z'
const LATE2 = '2026-12-16T10:00:00Z'
const names = (r) => r.entries.map((e) => `${e.person.namn}:${e.eats ? 'äter' : 'struken'}${e.late ? ':sen' : ''}`)

t('standard: boende äter, gäst inte, veckodagsschema gäller', () => {
  const r = resolveDay({ persons, changes: [], date: D })
  assert.deepEqual(names(r), ['Ellen:äter'])
  assert.equal(r.count, 1)
  assert.equal(weekdayIndex('2026-12-15'), 1)
  assert.deepEqual(names(resolveDay({ persons, changes: [], date: '2026-12-15' })), ['Ellen:äter', 'Kim:äter'])
})
t('tidig avanmälan: personen försvinner ur listan', () => {
  const r = resolveDay({ persons, changes: [ch(boende, false, EARLY)], date: D })
  assert.deepEqual(names(r), [])
})
t('tidig anmälan av gäst: vanlig rad', () => {
  const r = resolveDay({ persons, changes: [ch(gast, true, EARLY)], date: D })
  assert.deepEqual(names(r), ['Ellen:äter', 'Sam:äter'])
  assert.equal(r.lateEvents.length, 0)
})
t('sen avanmälan: överstruken och räknas inte', () => {
  const r = resolveDay({ persons, changes: [ch(boende, false, LATE)], date: D })
  assert.deepEqual(names(r), ['Ellen:struken:sen'])
  assert.equal(r.count, 0)
  assert.equal(r.lateEvents.length, 1)
})
t('sen avanmälan och sen ångring: röd och räknas, båda syns i loggen', () => {
  const r = resolveDay({ persons, changes: [ch(boende, false, LATE), ch(boende, true, LATE2)], date: D })
  assert.deepEqual(names(r), ['Ellen:äter:sen'])
  assert.equal(r.count, 1)
  assert.equal(r.lateEvents.length, 2)
})
t('sen anmälan av gäst: röd och räknas', () => {
  const r = resolveDay({ persons, changes: [ch(gast, true, LATE)], date: D })
  assert.deepEqual(names(r), ['Ellen:äter', 'Sam:äter:sen'])
  assert.equal(r.count, 2)
})
t('tidig avanmälan följd av tidig anmälan: vanlig rad', () => {
  const r = resolveDay({ persons, changes: [ch(boende, false, EARLY), ch(boende, true, EARLY2)], date: D })
  assert.deepEqual(names(r), ['Ellen:äter'])
})
t('personEats följer senaste ändringen', () => {
  assert.equal(personEats({ person: boende, changes: [], date: D }), true)
  assert.equal(personEats({ person: gast, changes: [], date: D }), false)
  assert.equal(personEats({ person: gast, changes: [ch(gast, true, EARLY)], date: D }), true)
})
t('behörigheter styrs av typ', () => {
  assert.equal(boende.kanRedigeraMatlista, true)
  assert.equal(gast.kanRedigeraMatlista, false)
})

// ---- Meddelanden ----
t('meddelande i tid: namnet förblir vanligt, meddelandet följer med', () => {
  const r = resolveDay({ persons, changes: [msg(boende, true, 'Kommer hem 18:00', EARLY)], date: D })
  assert.deepEqual(names(r), ['Ellen:äter'])
  assert.equal(r.entries[0].message, 'Kommer hem 18:00')
})
t('sent meddelande gör inte namnet rött och hamnar inte i banderollen', () => {
  const r = resolveDay({ persons, changes: [msg(boende, true, 'Kommer hem 20:00', LATE)], date: D })
  assert.deepEqual(names(r), ['Ellen:äter'])
  assert.equal(r.lateEvents.length, 0)
})
t('sen anmälan följd av meddelande: fortfarande röd, tiden är anmälans tid', () => {
  const r = resolveDay({ persons, changes: [ch(gast, true, LATE), msg(gast, true, 'Kommer 19:00', LATE2)], date: D })
  const sam = r.entries.find((e) => e.person.namn === 'Sam')
  assert.equal(sam.late, true)
  assert.equal(sam.at, LATE)
  assert.equal(sam.message, 'Kommer 19:00')
  assert.equal(r.lateEvents.length, 1)
})
t('tidig avanmälan med meddelande: syns som notering, inte i listan och inte i antalet', () => {
  const r = resolveDay({ persons, changes: [ch(boende, false, EARLY), msg(boende, false, 'Äter borta', EARLY2)], date: D })
  assert.deepEqual(names(r), [])
  assert.equal(r.count, 0)
  assert.deepEqual(r.notes.map((e) => `${e.person.namn}:${e.message}`), ['Ellen:Äter borta'])
})
t('sen avanmälan med meddelande: överstruken och meddelandet följer med', () => {
  const r = resolveDay({ persons, changes: [ch(boende, false, LATE), msg(boende, false, 'Äter hos kompis', LATE2)], date: D })
  assert.deepEqual(names(r), ['Ellen:struken:sen'])
  assert.equal(r.entries[0].message, 'Äter hos kompis')
  assert.equal(r.notes.length, 0)
})
t('gamla rader utan eats_changed räknas som ändringar (bakåtkompatibelt)', () => {
  const gammal = { person_id: boende.id, day: D, meal_type: 'middag', eats: false, created_at: LATE }
  assert.deepEqual(names(resolveDay({ persons, changes: [gammal], date: D })), ['Ellen:struken:sen'])
})
t('personState ger läge och meddelande', () => {
  assert.deepEqual(personState({ person: boende, changes: [], date: D }), { eats: true, message: '' })
  const rows = [ch(boende, false, EARLY), msg(boende, false, 'Äter borta', EARLY2)]
  assert.deepEqual(personState({ person: boende, changes: rows, date: D }), { eats: false, message: 'Äter borta' })
})

// ---- Kockar och tid ----
t('joinNamn', () => {
  assert.equal(joinNamn([]), '')
  assert.equal(joinNamn(['Anna']), 'Anna')
  assert.equal(joinNamn(['Anna', 'Jonas']), 'Anna och Jonas')
  assert.equal(joinNamn(['Anna', 'Jonas', 'Ellen']), 'Anna, Jonas och Ellen')
})
t('flera kockar: ordning följer personlistan, okända id:n hoppas över', () => {
  const meal = { cook_ids: ['Kim', 'Ellen', 'finns-inte'] }
  assert.deepEqual(kockarFor(meal, persons).map((p) => p.namn), ['Ellen', 'Kim'])
  assert.equal(kockText(meal, persons), 'Lagas av Ellen och Kim')
  assert.equal(kockText({}, persons), '')
  assert.equal(kockText({ cook_id: 'Ellen' }, persons), '') // gammalt format ger ingen krasch
})
t('tidText accepterar bara HH:MM', () => {
  assert.equal(tidText('18:00'), '18:00')
  assert.equal(tidText(''), '')
  assert.equal(tidText(null), '')
  assert.equal(tidText('18'), '')
})

console.log(`\n${n} tester klara`)
