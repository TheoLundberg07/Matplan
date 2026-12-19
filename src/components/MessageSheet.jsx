import { useEffect, useRef, useState } from 'react'

// Förslag som passar läget. De fyller bara i fältet, man kan ändra texten.
const FORSLAG = {
  eats: ['Kommer hem 18:00', 'Kommer lite senare', 'Tar med en gäst'],
  away: ['Äter borta', 'Äter hos kompis', 'Äter på jobbet'],
}

// Litet fönster underifrån för att skriva ett meddelande till sin anmälan
export default function MessageSheet({ eats, initial, dayLabel, onSave, onClose }) {
  const [text, setText] = useState(initial)
  const input = useRef(null)

  useEffect(() => {
    input.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const submit = (e) => {
    e.preventDefault()
    onSave(text)
    onClose()
  }
  const remove = () => {
    onSave('')
    onClose()
  }

  return (
    <div className="sheet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" onSubmit={submit}>
        <h2 id="sheet-title" className="sheet-title">Meddelande för {dayLabel}</h2>
        <p className="sheet-lead">Alla ser det under ditt namn.</p>

        <label htmlFor="msg" className="visually-hidden">Meddelande</label>
        <input
          id="msg" ref={input} value={text} onChange={(e) => setText(e.target.value)}
          maxLength={140} placeholder={eats ? 'Till exempel: kommer hem 18:00' : 'Till exempel: äter borta'}
          autoComplete="off"
        />
        <div className="choices suggestions">
          {FORSLAG[eats ? 'eats' : 'away'].map((f) => (
            <button key={f} type="button" className="choice" onClick={() => setText(f)}>{f}</button>
          ))}
        </div>

        <div className="row">
          <button type="submit" className="btn primary">Spara</button>
          <button type="button" className="btn" onClick={onClose}>Avbryt</button>
          {initial && <button type="button" className="btn quiet" onClick={remove}>Ta bort</button>}
        </div>
      </form>
    </div>
  )
}
