// Person-klassen. Vad en person får göra styrs av egenskaperna här,
// så du ändrar behörigheter på ett ställe.

export const TYP = { BOENDE: 'boende', GAST: 'gast' }

// Behörigheter per typ. Lägg till fler rader här vid behov.
const BEHORIGHETER = {
  [TYP.BOENDE]: { kanRedigeraMatlista: true },
  [TYP.GAST]: { kanRedigeraMatlista: false },
}

export class Person {
  constructor({ id, name, kind, default_days }) {
    this.id = id
    this.namn = name
    this.typ = kind
    // Sju värden, måndag till söndag: true = äter hemma som standard
    this.standardVeckodagar = default_days
  }

  get kanRedigeraMatlista() {
    return BEHORIGHETER[this.typ]?.kanRedigeraMatlista ?? false
  }

  get typText() {
    return this.typ === TYP.BOENDE ? 'Boende' : 'Gäst'
  }

  // veckodagIndex: måndag = 0 ... söndag = 6
  aterHemmaStandard(veckodagIndex) {
    return Boolean(this.standardVeckodagar?.[veckodagIndex])
  }

  get initial() {
    return (this.namn || '?').trim().charAt(0).toUpperCase()
  }
}
