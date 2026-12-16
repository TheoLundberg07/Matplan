import { useState } from 'react'

export default function MealCard({ meal, persons, canEdit, disabledReason, onSave }) {
  const [editing, setEditing] = useState(false)
  const [dish, setDish] = useState('')
  const [cook, setCook] = useState('')
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)

  const cookPerson = persons.find((p) => p.id === meal?.cook_id)
  const hasAnything = meal && (meal.dish || meal.comment || cookPerson)

  const open = () => {
    setDish(meal?.dish ?? '')
    setCook(meal?.cook_id ?? '')
    setComment(meal?.comment ?? '')
    setEditing(true)
  }
  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    const ok = await onSave({ dish, cook_id: cook, comment })
    setSaving(false)
    if (ok) setEditing(false)
  }

  if (editing) {
    return (
      <form className="meal editing" onSubmit={submit}>
        <label htmlFor="dish">Vad blir det för mat?</label>
        <input id="dish" value={dish} onChange={(e) => setDish(e.target.value)} maxLength={200} autoFocus />
        <label htmlFor="cook">Vem lagar maten?</label>
        <select id="cook" value={cook} onChange={(e) => setCook(e.target.value)}>
          <option value="">Ingen vald</option>
          {persons.map((p) => <option key={p.id} value={p.id}>{p.namn}</option>)}
        </select>
        <label htmlFor="comment">Kommentar</label>
        <textarea id="comment" rows={2} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} placeholder="Till exempel: äter hos farmor" />
        <div className="row">
          <button type="submit" className="btn primary" disabled={saving}>{saving ? 'Sparar...' : 'Spara'}</button>
          <button type="button" className="btn" onClick={() => setEditing(false)} disabled={saving}>Avbryt</button>
        </div>
      </form>
    )
  }

  return (
    <section className="meal" aria-label="Middag">
      {hasAnything ? (
        <>
          <p className="meal-dish">{meal.dish || 'Maträtt inte vald'}</p>
          {cookPerson && <p className="meal-meta">Lagas av {cookPerson.namn}</p>}
          {meal.comment && <p className="meal-comment">{meal.comment}</p>}
        </>
      ) : (
        <p className="meal-empty">Ingen mat planerad ännu</p>
      )}
      {canEdit && (
        <button type="button" className="btn small" onClick={open} disabled={Boolean(disabledReason)} title={disabledReason}>
          {hasAnything ? 'Ändra maten' : 'Lägg in mat'}
        </button>
      )}
    </section>
  )
}
