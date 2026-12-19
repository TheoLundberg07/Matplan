// Kontakt med Supabase. Allt går via tre databasfunktioner som kräver familjekoden.
import { createClient } from '@supabase/supabase-js'
import * as demo from './demoApi.js'

export const isDemo = import.meta.env.MODE === 'demo'
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_KEY
export const configured = isDemo || Boolean(url && key)

const supabase =
  !isDemo && configured
    ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    : null

export class ApiError extends Error {
  constructor(kind, message) {
    super(message)
    this.kind = kind // 'bad_code' | 'network' | 'past' | 'other'
  }
}

function toApiError(error) {
  const msg = String(error?.message ?? error ?? '')
  if (msg.includes('FEL_KOD')) return new ApiError('bad_code', msg)
  if (msg.includes('DAGEN_HAR_PASSERAT')) return new ApiError('past', msg)
  if (/fetch|network|load failed|timeout/i.test(msg) || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return new ApiError('network', msg)
  }
  return new ApiError('other', msg)
}

async function rpc(name, args) {
  if (isDemo) return demo[name](args)
  if (!supabase) throw new ApiError('other', 'Supabase är inte konfigurerat')
  let res
  try {
    res = await supabase.rpc(name, args)
  } catch (e) {
    throw toApiError(e)
  }
  if (res.error) throw toApiError(res.error)
  return res.data
}

export const fetchState = (code, from, to) =>
  rpc('get_state', { p_code: code, p_from: from, p_to: to })

// message: null = behåll meddelandet om anmälan inte ändras (töms annars), text = sätt meddelandet
export const setAttendance = (code, personId, day, eats, message, meal) =>
  rpc('set_attendance', {
    p_code: code, p_person: personId, p_day: day, p_eats: eats, p_message: message, p_meal: meal,
  })

export const setMeal = (code, day, { dish, cook_ids, served_at, comment }, meal) =>
  rpc('set_meal', {
    p_code: code, p_day: day, p_dish: dish, p_cooks: cook_ids, p_time: served_at ?? '',
    p_comment: comment, p_meal: meal,
  })
