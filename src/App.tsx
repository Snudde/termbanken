import { useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Board } from './components/Board'
import { Login } from './components/Login'
import { useTab } from './hooks/useTab'
import { useTheme } from './hooks/useTheme'
import { createDemoRepo } from './lib/demoRepo'
import { supabase } from './lib/supabase'
import { createSupabaseRepo } from './lib/supabaseRepo'
import { createAnswersRepo } from './lib/answersRepo'

export default function App() {
  const { theme, toggle } = useTheme()
  const { tab, setTab } = useTab()
  const repo = useMemo(() => (supabase ? createSupabaseRepo(supabase) : createDemoRepo()), [])
  // Quizsvaren (topplistan) finns bara i delat läge.
  const answersRepo = useMemo(() => (supabase ? createAnswersRepo(supabase) : null), [])

  // undefined = vet inte än, null = utloggad
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)
  useEffect(() => {
    if (!supabase) return
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  // Visningsnamnet från profiles. Saknas det visas e-postadressen i stället.
  const userId = session?.user.id
  const [myName, setMyName] = useState<{ id: string; name: string } | null>(null)
  useEffect(() => {
    if (!supabase || !userId) return
    let active = true
    void supabase
      .from('profiles')
      .select('name')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (active && data) setMyName({ id: userId, name: (data as { name: string }).name })
      })
    return () => {
      active = false
    }
  }, [userId])
  const whoAmI = (myName?.id === userId && myName?.name) || session?.user.email

  const signedIn = !supabase || session

  return (
    <>
      <header className="band head-band">
        <div className="wrap top">
          <div>
            <h1>Termbanken</h1>
            <p>Orden vi hör på LIA:n, dag för dag. Lägg in en term när du hör den, klicka på ett kort för att läsa förklaringen.</p>
          </div>
          <div className="row">
            <span className={supabase ? 'status on' : 'status'}>
              {supabase ? 'Delad bank' : 'Demoläge'}
            </span>
            <button onClick={toggle} aria-label="Byt mellan ljust och mörkt läge">
              {theme === 'dark' ? '☀ Ljust' : '☾ Mörkt'}
            </button>
            {signedIn && (
              <button
                className="pri jump"
                onClick={() => {
                  setTab('tidslinje')
                  // Vänta en bildruta så att formuläret hinner visas om man kom från quizet.
                  requestAnimationFrame(() => {
                    document.getElementById('term-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    document.getElementById('fTerm')?.focus({ preventScroll: true })
                  })
                }}
              >
                + Ny term
              </button>
            )}
            {supabase && session && whoAmI && <span className="who">Inloggad som {whoAmI}</span>}
            {supabase && session && (
              <button className="link" onClick={() => void supabase?.auth.signOut()}>Logga ut</button>
            )}
          </div>
        </div>
        {signedIn && (
          <nav className="wrap tabs" aria-label="Vyer">
            <button className="tab" aria-current={tab === 'tidslinje' ? 'page' : undefined} onClick={() => setTab('tidslinje')}>
              Tidslinje
            </button>
            <button className="tab" aria-current={tab === 'quiz' ? 'page' : undefined} onClick={() => setTab('quiz')}>
              Quiz
            </button>
          </nav>
        )}
      </header>

      {supabase && session === undefined && <p className="band hint">Laddar…</p>}
      {supabase && session === null && (
        <main className="band">
          <div className="wrap">
            <Login db={supabase} />
          </div>
        </main>
      )}
      {signedIn && <Board repo={repo} answersRepo={answersRepo} userId={userId ?? null} tab={tab} />}
    </>
  )
}
