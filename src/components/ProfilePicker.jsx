import { TYP } from '../lib/person.js'

export default function ProfilePicker({ persons, currentId, onPick, onClose, onChangeCode }) {
  const group = (typ) => persons.filter((p) => p.typ === typ)
  const section = (title, list) =>
    list.length > 0 && (
      <section>
        <h2 className="picker-group">{title}</h2>
        <div className="picker-grid">
          {list.map((p) => (
            <button
              key={p.id} type="button"
              className={'picker-btn' + (p.id === currentId ? ' current' : '')}
              onClick={() => onPick(p.id)}
            >
              <span className="avatar">{p.initial}</span>
              <span>{p.namn}</span>
            </button>
          ))}
        </div>
      </section>
    )

  return (
    <main className="gate picker">
      <h1 className="gate-title">Vem är du?</h1>
      <p className="gate-lead">Välj ditt namn. Du kan byta senare genom att trycka på namnet uppe i hörnet.</p>
      {section('Boende', group(TYP.BOENDE))}
      {section('Gäster', group(TYP.GAST))}
      {persons.length === 0 && <p className="hint">Inga personer är inlagda ännu. Lägg till dem i Supabase.</p>}
      <div className="picker-foot">
        {onClose && <button type="button" className="btn" onClick={onClose}>Avbryt</button>}
        <button type="button" className="btn quiet" onClick={onChangeCode}>Byt familjekod</button>
      </div>
    </main>
  )
}
