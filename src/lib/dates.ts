/** Datumhjälpare. Allt räknas i lokal tid; toISOString används aldrig för dagar. */

export const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const parseYmd = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (d: Date, n: number) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export const mondayOf = (d: Date) => {
  const m = new Date(d)
  m.setHours(0, 0, 0, 0)
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7))
  return m
}

/** Antal veckor mellan denna veckas måndag och måndagen för ett visst datum. */
export const weekOffsetOf = (day: string) =>
  Math.round((mondayOf(parseYmd(day)).getTime() - mondayOf(new Date()).getTime()) / 6048e5)

export const isoWeek = (d: Date) => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const k = t.getUTCDay() || 7
  t.setUTCDate(t.getUTCDate() + 4 - k)
  return Math.ceil(((t.getTime() - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7)
}

export const DAY_NAMES = ['Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lördag', 'Söndag']

export const shortDate = (d: Date) => d.toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' })

export const longDate = (day: string) =>
  parseYmd(day).toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'long' })
