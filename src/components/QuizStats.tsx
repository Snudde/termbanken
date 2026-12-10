import { useState } from 'react'
import { hardestTerms, leaderboard, startOfWeek, streak, type Answer } from '../lib/quizStats'
import type { Term } from '../lib/types'
import { TagLabel } from './TagLabel'

type Props = {
  answers: Answer[]
  names: Map<string, string>
  terms: Term[]
  userId: string | null
  now: Date
  loading: boolean
  error: string | null
  onPractice: (termIds: string[]) => void
}

/** Sidopanelen bredvid quizet: topplista, din svit och gruppens svåraste termer. */
export function QuizStats({ answers, names, terms, userId, now, loading, error, onPractice }: Props) {
  const [range, setRange] = useState<'vecka' | 'totalt'>('vecka')

  if (error) {
    return (
      <aside className="stats" aria-label="Quizstatistik">
        <p className="msg error">{error}</p>
      </aside>
    )
  }
  if (loading) {
    return (
      <aside className="stats" aria-label="Quizstatistik">
        <p className="hint">Laddar topplistan…</p>
      </aside>
    )
  }

  const rows = leaderboard(answers, names, range === 'vecka' ? startOfWeek(now) : null)
  const mine = userId ? streak(answers, userId) : { current: 0, best: 0 }
  const hard = hardestTerms(answers, terms)

  return (
    <aside className="stats" aria-label="Quizstatistik">
      <section className="stat">
        <div className="stat-head">
          <h3>Topplista</h3>
          <div className="seg" role="group" aria-label="Period">
            <button aria-pressed={range === 'vecka'} onClick={() => setRange('vecka')}>Vecka</button>
            <button aria-pressed={range === 'totalt'} onClick={() => setRange('totalt')}>Totalt</button>
          </div>
        </div>
        {rows.length === 0 ? (
          <p className="hint">
            {range === 'vecka' ? 'Ingen har svarat den här veckan än. Bli först!' : 'Inga svar än.'}
          </p>
        ) : (
          <table className="board">
            <thead>
              <tr>
                <th scope="col"><span className="sr">Plats</span></th>
                <th scope="col">Namn</th>
                <th scope="col" title="Rätt ger 2, delvis 1">Poäng</th>
                <th scope="col" title="Antal besvarade kort">Svar</th>
                <th scope="col" title="Andel av möjliga poäng">Träff</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.userId} className={r.userId === userId ? 'me' : undefined}>
                  <td>{i + 1}.</td>
                  <th scope="row">
                    {r.name}
                    {r.userId === userId && <span className="you"> (du)</span>}
                  </th>
                  <td className="pts">{r.points}</td>
                  <td>{r.answers}</td>
                  <td>{r.hitRate} %</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="fine">Rätt ger 2 poäng, delvis 1. Veckan börjar på måndag.</p>
      </section>

      <section className="stat">
        <h3>Din svit</h3>
        <p className="streak">
          <span className="big">{mine.current}</span>
          <span>rätt i rad</span>
        </p>
        <p className="fine">Rekord: {mine.best} i rad</p>
      </section>

      <section className="stat">
        <h3>Gruppens svåraste</h3>
        {hard.length === 0 ? (
          <p className="hint">Inga missar än. Snyggt!</p>
        ) : (
          <>
            <ol className="hard">
              {hard.map((h) => (
                <li key={h.term.id}>
                  <span className="hard-term">{h.term.term}</span>
                  <span className="hard-meta">
                    <TagLabel tag={h.term.tag} />
                    <span>{h.misses} av {h.tries} missade</span>
                  </span>
                </li>
              ))}
            </ol>
            <button onClick={() => onPractice(hard.map((h) => h.term.id))}>Öva på dessa</button>
          </>
        )}
        <p className="fine">Räknar de senaste 5 svaren per term. Fel och delvis räknas som miss.</p>
      </section>
    </aside>
  )
}
