import { useState } from 'react'
import { CONFIG } from '../config.js'
import { kockarFor, kockText, tidText } from '../lib/text.js'
import { Icon } from './Icons.jsx'
import { AvatarStack } from './Names.jsx'

export default function MealCard({ meal, persons, canEdit, disabledReason, onSave }) {
  const [editing, setEditing] = useState(false)
  const [dish, setDish] = useState('')
  const [cooks, setCooks] = useState([])
  const [time, setTime] = useState('')
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)

  const cookList = kockarFor(meal, persons)
  const servedAt = tidText(meal?.served_at)
  const hasAnything = Boolean(meal && (meal.dish || meal.comment || cookList.length || servedAt))

  const open = () => {
    setDish(meal?.dish ?? '')
    setCooks(kockarFor(meal, persons).map((p) => p.id))
    setTime(servedAt)
    setComment(meal?.comment ?? '')
    setEditing(true)
  }
  const toggleCook = (id) =>
    setCooks((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]))

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    const ok = await onSave({ dish, cook_ids: cooks, served_at: time, comment })
    setSaving(false)
    if (ok) setEditing(false)
  }

  if (editing) {
    return (
      <form className="meal editing" onSubmit={submit}>
        <label htmlFor="dish">Vad blir det för mat?</label>
        <input id="dish" value={dish} onChange={(e) => setDish(e.target.value)} maxLength={200} autoFocus />

        <fieldset>
          <legend>Klockan</legend>
          <div className="choices">
            {CONFIG.middagstider.map((t) => (
              <button
                key={t} type="button" className="choice" aria-pressed={time === t}
                onClick={() => setTime(time === t ? '' : t)}
              >
                {time === t && <Icon name="check" size={16} />}{t}
              </button>
            ))}
            <input
              id="time" type="time" className="time-input" value={time}
              onChange={(e) => setTime(e.target.value)} aria-label="Annan tid"
            />
          </div>
        </fieldset>

        <fieldset>
          <legend>Vem lagar maten? Välj en eller flera</legend>
          <div className="choices">
            {persons.map((p) => {
              const on = cooks.includes(p.id)
              return (
                <button key={p.id} type="button" className="choice" aria-pressed={on} onClick={() => toggleCook(p.id)}>
                  {on && <Icon name="check" size={16} />}{p.namn}
                </button>
              )
            })}
          </div>
        </fieldset>

        <label htmlFor="comment">Kommentar</label>
        <textarea
          id="comment" rows={2} value={comment} onChange={(e) => setComment(e.target.value)}
          maxLength={500} placeholder="Till exempel: äter hos farmor"
        />
        <div className="row">
          <button type="submit" className="btn primary" disabled={saving}>{saving ? 'Sparar...' : 'Spara'}</button>
          <button type="button" className="btn" onClick={() => setEditing(false)} disabled={saving}>Avbryt</button>
        </div>
      </form>
    )
  }

  return (
    <section className="meal" aria-label="Middag">
      <div className="meal-main">
        {hasAnything ? (
          <p className="meal-dish">{meal.dish || 'Maträtt inte vald'}</p>
        ) : (
          <p className="meal-empty">Ingen mat planerad ännu</p>
        )}
        {servedAt && (
          <p className="meal-line"><Icon name="clock" size={16} /> Middag kl {servedAt}</p>
        )}
        {cookList.length > 0 && (
          <p className="meal-line"><AvatarStack persons={cookList} /> {kockText(meal, persons)}</p>
        )}
        {meal?.comment && <p className="meal-comment">{meal.comment}</p>}
        {canEdit && !hasAnything && (
          <button type="button" className="btn" onClick={open} disabled={Boolean(disabledReason)} title={disabledReason}>
            Lägg in mat
          </button>
        )}
      </div>
      {canEdit && hasAnything && (
        <button
          type="button" className="btn icon" onClick={open} aria-label="Ändra maten"
          disabled={Boolean(disabledReason)} title={disabledReason}
        >
          <Icon name="pencil" size={18} />
        </button>
      )}
    </section>
  )
}
