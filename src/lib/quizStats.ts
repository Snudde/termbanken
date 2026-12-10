import { mondayOf } from './dates'
import type { Term } from './types'
import type { Verdict } from './ai'

export type { Verdict }

/** Ett sparat quizsvar. */
export type Answer = {
  userId: string
  termId: string | null
  verdict: Verdict
  createdAt: string
}

/** Poäng per betyg: rätt ger 2, delvis 1, fel 0. */
export const POINTS: Record<Verdict, number> = { rätt: 2, delvis: 1, fel: 0 }

export type LeaderRow = {
  userId: string
  name: string
  points: number
  answers: number
  /** Andel av möjliga poäng, 0–100. */
  hitRate: number
}

/** Topplistan, sorterad på poäng. `since` begränsar till svar från och med den tiden. */
export function leaderboard(answers: Answer[], names: Map<string, string>, since: Date | null): LeaderRow[] {
  const rows = new Map<string, LeaderRow>()
  for (const a of answers) {
    if (since && new Date(a.createdAt) < since) continue
    const r = rows.get(a.userId) ?? {
      userId: a.userId,
      name: names.get(a.userId) ?? 'Okänd',
      points: 0,
      answers: 0,
      hitRate: 0,
    }
    r.points += POINTS[a.verdict]
    r.answers += 1
    rows.set(a.userId, r)
  }
  return [...rows.values()]
    .map((r) => ({ ...r, hitRate: Math.round((r.points / (r.answers * 2)) * 100) }))
    .sort((a, b) => b.points - a.points || b.hitRate - a.hitRate || a.name.localeCompare(b.name, 'sv'))
}

/** Början på den här veckan (måndag 00:00, lokal tid). */
export const startOfWeek = (now: Date) => mondayOf(now)

/** Antal rätt i rad just nu, och den längsta sviten någonsin, för en användare. */
export function streak(answers: Answer[], userId: string): { current: number; best: number } {
  const mine = answers
    .filter((a) => a.userId === userId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  let current = 0
  let best = 0
  for (const a of mine) {
    current = a.verdict === 'rätt' ? current + 1 : 0
    best = Math.max(best, current)
  }
  return { current, best }
}

export type HardTerm = { term: Term; misses: number; tries: number }

/** Hur många av de senaste svaren per term som räknas. Lär man sig termen faller den ur listan. */
const RECENT_PER_TERM = 5

/**
 * Gruppens svåraste termer: flest fel eller delvis bland de senaste svaren på termen.
 * Bara termer som finns kvar och som quizet kan fråga om tas med.
 */
export function hardestTerms(answers: Answer[], terms: Term[], limit = 3): HardTerm[] {
  const byId = new Map(terms.map((t) => [t.id, t]))
  const perTerm = new Map<string, Answer[]>()
  for (const a of answers) {
    if (!a.termId || !byId.has(a.termId)) continue
    const list = perTerm.get(a.termId) ?? []
    list.push(a)
    perTerm.set(a.termId, list)
  }
  const out: HardTerm[] = []
  for (const [id, list] of perTerm) {
    const recent = list.sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(-RECENT_PER_TERM)
    const misses = recent.filter((a) => a.verdict !== 'rätt').length
    if (misses > 0) out.push({ term: byId.get(id)!, misses, tries: recent.length })
  }
  return out
    .sort((a, b) => b.misses - a.misses || b.misses / b.tries - a.misses / a.tries)
    .slice(0, limit)
}
