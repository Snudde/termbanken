import { useEffect, useState } from 'react'

export type Tab = 'tidslinje' | 'quiz'

const read = (): Tab => (window.location.hash === '#quiz' ? 'quiz' : 'tidslinje')

/** Aktiv flik, sparad i adressens #, så att man kan länka till quizet och bakåtknappen fungerar. */
export function useTab() {
  const [tab, setTabState] = useState<Tab>(read)

  useEffect(() => {
    const onHash = () => setTabState(read())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const setTab = (next: Tab) => {
    if (next === tab) return
    // Tidslinjen är startvyn och får ingen #, så adressen förblir ren.
    if (next === 'quiz') window.location.hash = 'quiz'
    else history.pushState(null, '', window.location.pathname + window.location.search)
    setTabState(next)
  }

  return { tab, setTab }
}
