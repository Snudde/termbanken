import { useEffect, useState } from 'react'
import { weekOffsetOf } from '../lib/dates'
import type { TermInput, TermsRepo } from '../lib/types'
import { useTerms } from '../hooks/useTerms'
import { useAnswers } from '../hooks/useAnswers'
import type { AnswersRepo } from '../lib/answersRepo'
import type { Verdict } from '../lib/quizStats'
import { QuizStats } from './QuizStats'
import type { Tab } from '../hooks/useTab'
import { Quiz } from './Quiz'
import { TermDialog } from './TermDialog'
import { TermForm } from './TermForm'
import { WeekTimeline } from './WeekTimeline'

type Props = {
  repo: TermsRepo
  /** Quizsvaren för topplistan, eller null i demoläge. */
  answersRepo: AnswersRepo | null
  userId: string | null
  tab: Tab
}

/** Huvudvyn: fliken Tidslinje (tidslinje, formulär, öppet kort) eller fliken Quiz. */
export function Board({ repo, answersRepo, userId, tab }: Props) {
  const { terms, loading, error } = useTerms(repo)
  const stats = useAnswers(answersRepo)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [focusIds, setFocusIds] = useState<string[] | null>(null)
  const [weekOffset, setWeekOffset] = useState(0)
  const [filter, setFilter] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)

  // "Idag" uppdateras varje minut, så att dagsmarkeringen flyttar sig över midnatt.
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])

  // Slå upp det öppna kortet i den senaste listan, så att det uppdateras live.
  const open = terms.find((t) => t.id === openId) ?? null

  const shared = repo.mode === 'supabase'

  const add = async (input: TermInput) => {
    await repo.add(input)
    setWeekOffset(weekOffsetOf(input.day)) // hoppa till veckan där termen hamnade
  }

  const update = async (id: string, input: TermInput) => {
    await repo.update(id, input)
    setWeekOffset(weekOffsetOf(input.day)) // om dagen flyttats, följ med till rätt vecka
  }

  // Sparar ett quizsvar. Misslyckas det visas felet i panelen, men quizet fortsätter.
  const saveAnswer = async (answers: AnswersRepo, termId: string, verdict: Verdict) => {
    try {
      await answers.add(termId, verdict)
      setSaveError(null)
      void stats.reload()
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Kunde inte spara svaret till topplistan.')
    }
  }

  if (tab === 'quiz') {
    return (
      <main className="band main-band">
        <div className={answersRepo ? 'wrap quiz-layout' : 'wrap'}>
          <div>
            {error && <p className="msg error">Kunde inte läsa banken: {error}</p>}
            {loading ? (
              <p className="hint">Laddar termer…</p>
            ) : (
              <Quiz
                terms={terms}
                focusIds={focusIds}
                onExitFocus={() => setFocusIds(null)}
                onAnswer={answersRepo ? (termId, verdict) => void saveAnswer(answersRepo, termId, verdict) : undefined}
              />
            )}
          </div>
          {answersRepo && (
            <QuizStats
              answers={stats.answers}
              names={stats.names}
              terms={terms}
              userId={userId}
              now={now}
              loading={stats.loading}
              error={stats.error ?? saveError}
              onPractice={(ids) => {
                setFocusIds(ids)
                document.querySelector('.quiz')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
            />
          )}
        </div>
      </main>
    )
  }

  return (
    <main className="band main-band">
      <div className="wrap main">
        <div>
          {error && <p className="msg error">Kunde inte läsa banken: {error}</p>}
          {loading ? (
            <p className="hint">Laddar termer…</p>
          ) : (
            <WeekTimeline
              now={now}
              terms={terms}
              weekOffset={weekOffset}
              onWeekChange={setWeekOffset}
              filter={filter}
              onFilterChange={setFilter}
              onOpen={(t) => setOpenId(t.id)}
            />
          )}
          {repo.mode === 'demo' && (
            <p className="note">Demoläge: termerna sparas bara i din webbläsare. Koppla Supabase för en delad bank (se README).</p>
          )}
        </div>

        <TermForm editing={null} shared={shared} onSave={add} />
      </div>

      {open && (
        <TermDialog
          key={open.id}
          term={open}
          onClose={() => setOpenId(null)}
          shared={shared}
          onUpdate={(input) => update(open.id, input)}
          onDelete={async () => {
            await repo.remove(open.id)
            setOpenId(null)
          }}
          onSaveAi={(text) => repo.update(open.id, { aiDescription: text })}
        />
      )}
    </main>
  )
}
