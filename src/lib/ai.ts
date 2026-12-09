import { supabase } from './supabase'
import { UserError } from './types'

/** AI-knapparna visas bara när appen är kopplad till Supabase (där AI-funktionen körs). */
export const aiAvailable = supabase !== null

/**
 * Ber Edge Function `describe` om en AI-beskrivning av termen.
 * API-nyckeln till Claude finns bara på servern, aldrig i webbläsaren.
 */
export async function describeTerm(term: string, existing?: string): Promise<string> {
  const data = await invoke<{ text?: string }>('describe', { term, existing: existing || undefined })
  if (!data?.text) throw new UserError('AI gav inget svar. Försök igen.')
  return data.text
}

export type Verdict = 'rätt' | 'delvis' | 'fel'
export type Grade = { verdict: Verdict; feedback: string }

/**
 * Ber Edge Function `grade` bedöma ett fritextsvar mot termens beskrivningar.
 * Bedömningen är generös med ordval men sträng med sakfel.
 */
export async function gradeAnswer(term: string, reference: string, answer: string): Promise<Grade> {
  const data = await invoke<Partial<Grade>>('grade', { term, reference, answer })
  if (data?.verdict !== 'rätt' && data?.verdict !== 'delvis' && data?.verdict !== 'fel')
    throw new UserError('AI gav inget betyg. Bedöm dig själv den här gången.')
  return { verdict: data.verdict, feedback: data.feedback ?? '' }
}

async function invoke<T>(fn: string, body: Record<string, unknown>): Promise<T | null> {
  if (!supabase) throw new UserError('AI kräver att appen är kopplad till Supabase.')
  const { data, error } = await supabase.functions.invoke<T>(fn, { body })
  if (error) {
    // FunctionsHttpError bär serverns svar; visa dess felmeddelande om det finns.
    const res = await (error as { context?: Response }).context?.json?.().catch(() => null)
    throw new UserError(res?.error ?? 'Kunde inte nå AI just nu. Försök igen om en stund.')
  }
  return data
}
