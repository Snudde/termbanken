import type { SupabaseClient } from '@supabase/supabase-js'
import type { Answer, Verdict } from './quizStats'
import { UserError } from './types'

type Row = { user_id: string; term_id: string | null; verdict: Verdict; created_at: string }

export type AnswersData = { answers: Answer[]; names: Map<string, string> }

/** Quizsvaren i Supabase (tabellen public.quiz_answers). Finns bara i delat läge. */
export interface AnswersRepo {
  list(): Promise<AnswersData>
  add(termId: string, verdict: Verdict): Promise<void>
  /** Anropar onChange när någon i gruppen svarat. Returnerar en avregistrering. */
  subscribe(onChange: () => void): () => void
}

const fail = (error: { code?: string; message: string }): never => {
  // Tabellen saknas: migrationen är inte körd än.
  if (error.code === '42P01' || error.code === 'PGRST205') {
    throw new UserError('Topplistan behöver en ny tabell. Kör migrationen 20261210010000_quiz_answers.sql i Supabase.')
  }
  throw new Error(error.message)
}

export function createAnswersRepo(db: SupabaseClient): AnswersRepo {
  return {
    async list() {
      const [answers, profiles] = await Promise.all([
        db.from('quiz_answers').select('user_id, term_id, verdict, created_at').order('created_at'),
        db.from('profiles').select('id, name'),
      ])
      if (answers.error) fail(answers.error)
      const people = (profiles.data ?? []) as { id: string; name: string }[]
      return {
        answers: (answers.data as Row[]).map((r) => ({
          userId: r.user_id,
          termId: r.term_id,
          verdict: r.verdict,
          createdAt: r.created_at,
        })),
        names: new Map(people.map((p) => [p.id, p.name])),
      }
    },

    async add(termId, verdict) {
      // user_id sätts av databasen (auth.uid()), och RLS ser till att det är ens egen.
      const { error } = await db.from('quiz_answers').insert({ term_id: termId, verdict })
      if (error) fail(error)
    },

    subscribe(onChange) {
      const channel = db
        .channel('quiz-answers-changes')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'quiz_answers' }, () => onChange())
        .subscribe()
      return () => {
        void db.removeChannel(channel)
      }
    },
  }
}
