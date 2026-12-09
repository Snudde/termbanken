import { addDays, mondayOf, ymd } from './dates'
import type { TagName } from './tags'
import { UserError, type Term, type TermsRepo } from './types'

const KEY = 'termbanken-demo-v1'

/** Exempeltermer från LIA-anteckningarna, utspridda över måndag och tisdag denna vecka. */
function seed(): Term[] {
  const mon = mondayOf(new Date())
  const rows: [string, TagName, string, number][] = [
    ['Horisontell och vertikal integration', 'Affär', 'Två sätt för ett företag att växa. Vertikal: man tar över fler led i sin egen värdekedja. Horisontell: man går ihop med företag i samma led, ofta konkurrenter.', 0],
    ['Inversion of Control (IoC)', 'Arkitektur', 'Ramverket styr flödet och skapar dina beroenden i stället för att din kod gör det själv. Dependency Injection är det vanligaste sättet.', 0],
    ['Infrastructure as Code (IaC)', 'DevOps', 'Servrar, nätverk och databaser beskrivs i versionshanterade kodfiler i stället för att klickas fram i en portal.', 0],
    ['IDP', 'DevOps', 'Två vanliga betydelser: Internal Developer Platform (intern självbetjäningsplattform för utvecklare) eller Identity Provider (sköter inloggning och tokens). Kontexten avgör.', 0],
    ['Databricks', 'Data', 'Molnplattform för data engineering, analys och maskininlärning byggd kring Apache Spark.', 1],
    ['BFF (Backend For Frontend)', 'Arkitektur', 'Ett backend-lager byggt för en specifik frontend, som hämtar och formar data från flera tjänster.', 1],
    ['MFA (Multi Factor Authentication)', 'Säkerhet', 'Inloggning som kräver minst två olika typer av bevis, t.ex. lösenord plus kod i mobilen.', 1],
    ['Micro-frontends', 'Frontend', 'En stor frontend delas upp i fristående delar som olika team äger och deployar själva.', 1],
    ['Reverse proxy (YARP)', 'Backend', 'En server som tar emot alla anrop och skickar dem vidare till rätt tjänst. YARP är Microsofts .NET-bibliotek för det.', 1],
    ['Vertical split', 'Frontend', 'Micro-frontends delas upp så att varje team äger hela sidor, en micro-frontend per URL.', 1],
    ['Shadow DOM', 'Frontend', 'Ger ett element ett eget inkapslat DOM-träd, så att CSS inte läcker in eller ut. Grunden för Web Components.', 1],
  ]
  return rows.map(([term, tag, description, dayOffset], i) => ({
    id: `demo-${i}`,
    term,
    tag,
    description,
    aiDescription: null,
    day: ymd(addDays(mon, dayOffset)),
    createdAt: new Date(2000, 0, 1, 9, i).toISOString(),
    createdBy: null,
  }))
}

/**
 * Demoläge: termerna sparas bara i den här webbläsaren (localStorage).
 * Används när Supabase inte är konfigurerat, t.ex. vid första `npm run dev`.
 */
export function createDemoRepo(): TermsRepo {
  const listeners = new Set<() => void>()

  const read = (): Term[] => {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) return JSON.parse(raw) as Term[]
    } catch {
      /* trasig eller blockerad lagring: börja om med exemplen */
    }
    return seed()
  }
  const write = (terms: Term[]) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(terms))
    } catch {
      /* lagring blockerad: ändringen lever tills sidan laddas om */
    }
    memory = terms
    listeners.forEach((l) => l())
  }
  let memory = read()

  const assertUnique = (term: string, exceptId?: string) => {
    if (memory.some((t) => t.id !== exceptId && t.term.toLowerCase() === term.toLowerCase()))
      throw new UserError('Den termen finns redan i banken.')
  }

  return {
    mode: 'demo',
    async list() {
      return [...memory]
    },
    subscribe(onChange) {
      listeners.add(onChange)
      return () => listeners.delete(onChange)
    },
    async add(input) {
      assertUnique(input.term)
      write([
        ...memory,
        { ...input, id: crypto.randomUUID(), aiDescription: null, createdAt: new Date().toISOString(), createdBy: null },
      ])
    },
    async update(id, patch) {
      if (patch.term) assertUnique(patch.term, id)
      write(memory.map((t) => (t.id === id ? { ...t, ...patch } : t)))
    },
    async remove(id) {
      write(memory.filter((t) => t.id !== id))
    },
  }
}
