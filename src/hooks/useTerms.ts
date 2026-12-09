import { useCallback, useEffect, useState } from 'react'
import type { Term, TermsRepo } from '../lib/types'

/** Läser alla termer och laddar om när någon (du eller en kollega) ändrar något. */
export function useTerms(repo: TermsRepo) {
  const [terms, setTerms] = useState<Term[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      setTerms(await repo.list())
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Kunde inte läsa termerna.')
    } finally {
      setLoading(false)
    }
  }, [repo])

  useEffect(() => {
    void reload()
    return repo.subscribe(() => void reload())
  }, [repo, reload])

  return { terms, loading, error, reload }
}
