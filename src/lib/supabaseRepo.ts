import type { SupabaseClient } from '@supabase/supabase-js'
import { isTag } from './tags'
import { UserError, type Term, type TermInput, type TermsRepo } from './types'

/** Raden som den ser ut i tabellen public.terms. */
type Row = {
  id: string
  term: string
  description: string
  tag: string
  ai_description: string | null
  day: string
  created_at: string
  created_by: string | null
}

const toTerm = (r: Row, names: Map<string, string>): Term => ({
  id: r.id,
  term: r.term,
  description: r.description,
  tag: isTag(r.tag) ? r.tag : 'Verktyg',
  aiDescription: r.ai_description,
  day: r.day,
  createdAt: r.created_at,
  createdBy: (r.created_by && names.get(r.created_by)) || null,
})

/** Gör om databasfel till begripliga meddelanden. */
const fail = (error: { code?: string; message: string }): never => {
  if (error.code === '23505') throw new UserError('Den termen finns redan i banken.')
  if (error.code === '42501') throw new UserError('Du har inte behörighet att ändra i banken.')
  // Check-villkoret: oftast en ny tagg vars migration inte körts i Supabase än.
  if (error.code === '23514') throw new UserError('Databasen godkänner inte den här taggen än. Kör den senaste migrationen i Supabase.')
  throw new Error(error.message)
}

export function createSupabaseRepo(db: SupabaseClient): TermsRepo {
  return {
    mode: 'supabase',

    async list() {
      const [terms, profiles] = await Promise.all([
        db
          .from('terms')
          .select('id, term, description, tag, ai_description, day, created_at, created_by')
          .order('day')
          .order('created_at'),
        db.from('profiles').select('id, name'),
      ])
      if (terms.error) fail(terms.error)
      // Saknas profiles-tabellen (migrationen inte körd) visas termerna ändå, utan namn.
      const people = (profiles.data ?? []) as { id: string; name: string }[]
      const names = new Map(people.map((p) => [p.id, p.name]))
      return (terms.data as Row[]).map((r) => toTerm(r, names))
    },

    subscribe(onChange) {
      // Realtid: alla ändringar i tabellen, från vem som helst, triggar en omladdning.
      const channel = db
        .channel('terms-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'terms' }, () => onChange())
        .subscribe()
      return () => {
        void db.removeChannel(channel)
      }
    },

    async add(input: TermInput) {
      const { error } = await db.from('terms').insert({
        term: input.term,
        description: input.description,
        tag: input.tag,
        day: input.day,
      })
      if (error) fail(error)
    },

    async update(id, patch) {
      const row: Partial<Row> = {}
      if (patch.term !== undefined) row.term = patch.term
      if (patch.description !== undefined) row.description = patch.description
      if (patch.tag !== undefined) row.tag = patch.tag
      if (patch.day !== undefined) row.day = patch.day
      if (patch.aiDescription !== undefined) row.ai_description = patch.aiDescription
      const { error } = await db.from('terms').update(row).eq('id', id)
      if (error) fail(error)
    },

    async remove(id) {
      const { error } = await db.from('terms').delete().eq('id', id)
      if (error) fail(error)
    },
  }
}
