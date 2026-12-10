import { useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { errorNote, okNote } from '../lib/notes'
import { Msg } from './Msg'

/**
 * Inloggning med engångslänk via e-post. Bara personer som bjudits in i
 * Supabase kan logga in (shouldCreateUser: false), så banken är inte öppen för alla.
 */
export function Login({ db }: { db: SupabaseClient }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setState('sending')
    const { error } = await db.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: false,
        emailRedirectTo: window.location.origin + window.location.pathname,
      },
    })
    setState(error ? 'error' : 'sent')
  }

  return (
    <form className="login" onSubmit={submit}>
      <h2>Logga in</h2>
      <p className="hint">Termbanken är bara för gruppen. Skriv din e-post så skickar vi en inloggningslänk.</p>
      <div>
        <label htmlFor="email">E-post</label>
        <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="row">
        <button type="submit" className="pri" disabled={state === 'sending'}>Skicka inloggningslänk</button>
      </div>
      <Msg
        note={
          state === 'sent'
            ? okNote('Kolla din inkorg och klicka på länken.')
            : state === 'error'
              ? errorNote('Det gick inte. Är du inbjuden? Fråga den som administrerar banken.')
              : null
        }
      />
    </form>
  )
}
