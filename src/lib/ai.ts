import { supabase } from './supabase'
import { UserError } from './types'

/** AI-knapparna visas bara när appen är kopplad till Supabase (där AI-funktionen körs). */
export const aiAvailable = supabase !== null

/**
 * Ber Edge Function `describe` om en AI-beskrivning av termen.
 * API-nyckeln till Claude finns bara på servern, aldrig i webbläsaren.
 */
export async function describeTerm(term: string, existing?: string): Promise<string> {
  if (!supabase) throw new UserError('AI kräver att appen är kopplad till Supabase.')
  const { data, error } = await supabase.functions.invoke<{ text?: string; error?: string }>('describe', {
    body: { term, existing: existing || undefined },
  })
  if (error) {
    // FunctionsHttpError bär serverns svar; visa dess felmeddelande om det finns.
    const body = await (error as { context?: Response }).context?.json?.().catch(() => null)
    throw new UserError(body?.error ?? 'Kunde inte nå AI just nu. Försök igen om en stund.')
  }
  if (!data?.text) throw new UserError('AI gav inget svar. Försök igen.')
  return data.text
}
