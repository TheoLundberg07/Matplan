import { useState } from 'react'
import { isDemo } from '../lib/api.js'

export default function CodeScreen({ error, onSubmit }) {
  const [value, setValue] = useState('')
  const submit = (e) => {
    e.preventDefault()
    if (value.trim()) onSubmit(value.trim())
  }
  return (
    <main className="gate">
      <h1 className="gate-title">Vem äter hemma?</h1>
      <p className="gate-lead">Skriv in familjekoden för att öppna middagslistan. Du behöver bara göra det en gång på den här enheten.</p>
      <form onSubmit={submit} className="gate-form">
        <label htmlFor="code">Familjekod</label>
        <input
          id="code" type="password" autoComplete="off" autoCapitalize="none" autoCorrect="off"
          value={value} onChange={(e) => setValue(e.target.value)} autoFocus
        />
        {error && <p className="form-error" role="alert">Koden stämmer inte. Kontrollera stavningen och försök igen.</p>}
        <button type="submit" className="btn primary" disabled={!value.trim()}>Öppna</button>
        {isDemo && <p className="hint">Demoläge: koden är <strong>demo</strong>.</p>}
      </form>
    </main>
  )
}
