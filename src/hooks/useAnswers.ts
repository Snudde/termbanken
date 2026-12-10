import { useCallback, useEffect, useState } from 'react'
import type { AnswersData, AnswersRepo } from '../lib/answersRepo'

const EMPTY: AnswersData = { answers: [], names: new Map() }

/** Läser alla quizsvar och laddar om när någon i gruppen svarar. */
export function useAnswers(repo: AnswersRepo | null) {
  const [data, setData] = useState<AnswersData>(EMPTY)
  const [loading, setLoading] = useState(Boolean(repo))
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    if (!repo) return
    try {
      setData(await repo.list())
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Kunde inte läsa topplistan.')
    } finally {
      setLoading(false)
    }
  }, [repo])

  useEffect(() => {
    if (!repo) return
    void reload()
    return repo.subscribe(() => void reload())
  }, [repo, reload])

  return { ...data, loading, error, reload }
}
