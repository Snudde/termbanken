import type { TagName } from './tags'

/** En term som den visas i appen. */
export type Term = {
  id: string
  term: string
  description: string
  tag: TagName
  aiDescription: string | null
  /** Dagen termen hördes, YYYY-MM-DD (lokal tid). */
  day: string
  createdAt: string
  /** Namnet på den som lade till termen, om det är känt. */
  createdBy: string | null
}

/** Det man fyller i när man lägger till eller redigerar en term. */
export type TermInput = {
  term: string
  description: string
  tag: TagName
  day: string
}

/** Gemensamt gränssnitt för var termerna sparas (Supabase eller demoläge). */
export interface TermsRepo {
  mode: 'supabase' | 'demo'
  list(): Promise<Term[]>
  /** Anropar onChange när något ändrats, även av andra. Returnerar en avregistrering. */
  subscribe(onChange: () => void): () => void
  add(input: TermInput): Promise<void>
  update(id: string, patch: Partial<TermInput> & { aiDescription?: string | null }): Promise<void>
  remove(id: string): Promise<void>
}

/** Fel som är värt att visa för användaren som det är. */
export class UserError extends Error {}
