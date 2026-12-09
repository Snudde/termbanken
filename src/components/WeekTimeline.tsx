import { addDays, DAY_NAMES, isoWeek, mondayOf, shortDate, ymd } from '../lib/dates'
import { TAGS, tagColor } from '../lib/tags'
import type { Term } from '../lib/types'
import { TagLabel } from './TagLabel'

type Props = {
  /** Dagens datum, satt av föräldern så att renderingen är förutsägbar. */
  now: Date
  terms: Term[]
  weekOffset: number
  onWeekChange: (offset: number) => void
  filter: string
  onFilterChange: (tag: string) => void
  onOpen: (term: Term) => void
}

/** Veckans tidslinje: en kolumn per dag med små kort (term + tagg). */
export function WeekTimeline({ now, terms, weekOffset, onWeekChange, filter, onFilterChange, onOpen }: Props) {
  const monday = addDays(mondayOf(now), weekOffset * 7)
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const today = ymd(now)

  const visible = filter ? terms.filter((t) => t.tag === filter) : terms
  const byDay = new Map<string, Term[]>()
  for (const t of visible) byDay.set(t.day, [...(byDay.get(t.day) ?? []), t])

  // Måndag–fredag alltid, helgen bara om något hördes då.
  const shown = days.filter((d, i) => i < 5 || byDay.has(ymd(d)))
  const usedTags = new Set(terms.map((t) => t.tag))

  return (
    <section aria-labelledby="wk">
      <div className="weekbar">
        <h2 id="wk">
          Vecka {isoWeek(monday)}
          <small>
            {shortDate(monday)} – {shortDate(days[6])}
          </small>
        </h2>
        <div className="nav">
          <button onClick={() => onWeekChange(weekOffset - 1)} aria-label="Förra veckan">←</button>
          <button onClick={() => onWeekChange(0)} disabled={weekOffset === 0}>Denna vecka</button>
          <button onClick={() => onWeekChange(weekOffset + 1)} aria-label="Nästa vecka">→</button>
        </div>
      </div>

      <div className="filter" aria-label="Filtrera på tagg">
        <button className="chip" aria-pressed={!filter} onClick={() => onFilterChange('')}>Alla</button>
        {TAGS.filter((t) => usedTags.has(t.name)).map((t) => (
          <button
            key={t.name}
            className="chip"
            aria-pressed={filter === t.name}
            onClick={() => onFilterChange(filter === t.name ? '' : t.name)}
          >
            <i className="sq" style={{ '--c': tagColor(t.name) } as React.CSSProperties} />
            {t.name}
          </button>
        ))}
      </div>

      <div className="week" style={{ '--n': shown.length } as React.CSSProperties}>
        {shown.map((d) => {
          const key = ymd(d)
          const list = byDay.get(key) ?? []
          return (
            <div key={key} className={key === today ? 'day today' : 'day'}>
              <div className="dh">
                <h3>{DAY_NAMES[(d.getDay() + 6) % 7]}</h3>
                <span>{shortDate(d)}</span>
              </div>
              <div className="cards">
                {list.length === 0 && <span className="none">Inga termer</span>}
                {list.map((t) => {
                  // Samma regel som quizet: utan egen eller AI-beskrivning finns inget att öva på.
                  const todo = !t.description.trim() && !t.aiDescription?.trim()
                  return (
                    <button key={t.id} className={todo ? 'card todo' : 'card'} onClick={() => onOpen(t)}>
                      <b>{t.term}</b>
                      <TagLabel tag={t.tag} />
                      {todo && <small className="todo-note">Saknar beskrivning</small>}
                      {t.createdBy && <small className="by">{t.createdBy}</small>}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
