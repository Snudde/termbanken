import { useEffect, useState } from 'react'
import { weekOffsetOf } from '../lib/dates'
import type { Term, TermInput, TermsRepo } from '../lib/types'
import { useTerms } from '../hooks/useTerms'
import type { Tab } from '../hooks/useTab'
import { Quiz } from './Quiz'
import { TermDialog } from './TermDialog'
import { TermForm } from './TermForm'
import { WeekTimeline } from './WeekTimeline'

/** Huvudvyn: fliken Tidslinje (tidslinje, formulär, öppet kort) eller fliken Quiz. */
export function Board({ repo, tab }: { repo: TermsRepo; tab: Tab }) {
  const { terms, loading, error } = useTerms(repo)
  const [weekOffset, setWeekOffset] = useState(0)
  const [filter, setFilter] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [editing, setEditing] = useState<Term | null>(null)

  // "Idag" uppdateras varje minut, så att dagsmarkeringen flyttar sig över midnatt.
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])

  // Slå upp det öppna kortet i den senaste listan, så att det uppdateras live.
  const open = terms.find((t) => t.id === openId) ?? null

  const save = async (input: TermInput) => {
    if (editing) {
      await repo.update(editing.id, input)
      setEditing(null)
    } else {
      await repo.add(input)
    }
    setWeekOffset(weekOffsetOf(input.day)) // hoppa till veckan där termen hamnade
  }

  const startEdit = () => {
    setEditing(open)
    setOpenId(null)
    document.getElementById('term-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  if (tab === 'quiz') {
    return (
      <main className="band main-band">
        <div className="wrap">
          {error && <p className="msg error">Kunde inte läsa banken: {error}</p>}
          {loading ? <p className="hint">Laddar termer…</p> : <Quiz terms={terms} />}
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

        <TermForm key={editing?.id ?? 'new'} editing={editing} shared={repo.mode === 'supabase'} onSave={save} onCancel={() => setEditing(null)} />
      </div>

      {open && (
        <TermDialog
          key={open.id}
          term={open}
          onClose={() => setOpenId(null)}
          onEdit={startEdit}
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
