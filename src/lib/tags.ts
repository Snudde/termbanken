/**
 * Taggbanken. Lägg till eller byt namn här, och uppdatera samma lista
 * i supabase/migrations (check-villkoret på kolumnen tag).
 */
export const TAGS = [
  { name: 'Frontend', color: '#e4002b' },
  { name: 'Backend', color: '#1f5fd6' },
  { name: 'Arkitektur', color: '#7a4fc9' },
  { name: 'DevOps', color: '#e07b00' },
  { name: 'Moln', color: '#1495b8' },
  { name: 'Säkerhet', color: '#56636f' },
  { name: 'Data', color: '#2f9e5b' },
  { name: 'Verktyg', color: '#8a8a8a' },
  { name: 'Affär', color: '#b8860b' },
  // För termer man inte vet var de hör hemma än. Byt tagg när ni listat ut det.
  { name: 'Vet inte', color: '#e86fae' },
] as const

export type TagName = (typeof TAGS)[number]['name']

export const tagColor = (name: string) => TAGS.find((t) => t.name === name)?.color ?? '#8a8a8a'

export const isTag = (v: unknown): v is TagName => TAGS.some((t) => t.name === v)
