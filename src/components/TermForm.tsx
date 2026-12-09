import { useState } from 'react'
import { aiAvailable, describeTerm } from '../lib/ai'
import { ymd } from '../lib/dates'
import { TAGS, type TagName } from '../lib/tags'
import { UserError, type Term, type TermInput } from '../lib/types'
import { Msg, errorNote, infoNote, okNote, type Note } from './Msg'
import { TagLabel } from './TagLabel'

type Props = {
  /** Termen som redigeras, eller null för en ny. Byt `key` på komponenten när den ändras. */
  editing: Term | null
  /** Sant när banken delas med gruppen (Supabase), falskt i demoläge. */
  shared: boolean
  onSave: (input: TermInput) => Promise<void>
  onCancel: () => void
}

/** Formuläret för ny term: titel, tagg ur taggbanken, beskrivning och dag. */
export function TermForm({ editing, shared, onSave, onCancel }: Props) {
  const [term, setTerm] = useState(editing?.term ?? '')
  const [tag, setTag] = useState<TagName | ''>(editing?.tag ?? '')
  const [description, setDescription] = useState(editing?.description ?? '')
  const [day, setDay] = useState(() => editing?.day ?? ymd(new Date()))
  const [busy, setBusy] = useState<'save' | 'ai' | null>(null)
  const [msg, setMsg] = useState<Note | null>(null)

  const suggest = async () => {
    if (!term.trim()) return setMsg(errorNote('Skriv termen först.'))
    setBusy('ai')
    setMsg(infoNote('AI skriver ett förslag…'))
    try {
      setDescription(await describeTerm(term.trim()))
      setMsg(infoNote('Läs igenom och ändra innan du sparar.'))
    } catch (e) {
      setMsg(errorNote(e instanceof UserError ? e.message : 'Kunde inte nå AI just nu.'))
    } finally {
      setBusy(null)
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!term.trim()) return setMsg(errorNote('Skriv en term.'))
    if (!tag) return setMsg(errorNote('Välj en tagg.'))
    setBusy('save')
    try {
      await onSave({ term: term.trim(), tag, description: description.trim(), day })
      setMsg(okNote(editing ? 'Ändringen är sparad.' : shared ? 'Sparad. Alla i gruppen ser den nu.' : 'Sparad i din webbläsare.'))
      if (!editing) {
        setTerm('')
        setTag('')
        setDescription('')
        setDay(ymd(new Date()))
      }
    } catch (err) {
      setMsg(errorNote(err instanceof UserError ? err.message : 'Kunde inte spara. Försök igen.'))
    } finally {
      setBusy(null)
    }
  }

  return (
    <form id="term-form" className="form" onSubmit={submit} aria-labelledby="fh">
      <h2 id="fh">{editing ? 'Redigera term' : 'Ny term'}</h2>

      <div>
        <label htmlFor="fTerm">Term</label>
        <input id="fTerm" value={term} onChange={(e) => setTerm(e.target.value)} autoComplete="off" placeholder="t.ex. Feature flags" maxLength={100} />
      </div>

      <div>
        <span className="lab" id="tagLab">Tagg</span>
        <div className="tags" role="radiogroup" aria-labelledby="tagLab">
          {TAGS.map((t) => (
            <button
              type="button"
              key={t.name}
              className="chip"
              role="radio"
              aria-checked={tag === t.name}
              onClick={() => setTag(t.name)}
            >
              <TagLabel tag={t.name} />
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="fDef">Beskrivning</label>
        <textarea id="fDef" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Förklara med egna ord, eller låt AI föreslå." maxLength={2000} />
      </div>

      {aiAvailable && (
        <div className="row">
          <button type="button" className="link" onClick={suggest} disabled={busy !== null}>
            ✦ Låt AI föreslå beskrivning
          </button>
        </div>
      )}

      <div>
        <label htmlFor="fDate">Dag</label>
        <input id="fDate" type="date" value={day} onChange={(e) => setDay(e.target.value || ymd(new Date()))} />
      </div>

      <div className="row">
        <button type="submit" className="pri" disabled={busy !== null}>
          {editing ? 'Spara ändringen' : 'Spara term'}
        </button>
        {editing && (
          <button type="button" className="link" onClick={onCancel}>Avbryt</button>
        )}
      </div>
      <Msg note={msg} />
    </form>
  )
}
