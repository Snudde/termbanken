import { useState } from 'react'
import { aiAvailable, describeTerm } from '../lib/ai'
import { ymd } from '../lib/dates'
import { TAGS, type TagName } from '../lib/tags'
import { UserError, type Term, type TermInput } from '../lib/types'
import { errorNote, infoNote, okNote, type Note } from '../lib/notes'
import { Msg } from './Msg'
import { RichEditor } from './RichEditor'
import { TagLabel } from './TagLabel'

type Props = {
  /** Termen som redigeras, eller null för en ny. */
  editing: Term | null
  /** Sant när banken delas med gruppen (Supabase), falskt i demoläge. */
  shared: boolean
  /** Prefix för fältens id, så att formuläret kan finnas på två ställen samtidigt. */
  idPrefix?: string
  onSave: (input: TermInput) => Promise<void>
  onCancel?: () => void
}

/**
 * Formuläret för en term: titel, tagg ur taggbanken, beskrivning och dag.
 * Utan `editing` är det formuläret "Ny term" på sidan; med `editing` ligger det i det öppna kortet.
 */
export function TermForm({ editing, shared, idPrefix = 'f', onSave, onCancel }: Props) {
  const id = (name: string) => `${idPrefix}${name}`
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
      // Vid redigering byter kortet tillbaka till visningsläget och visar ändringen direkt.
      if (!editing) {
        setMsg(okNote(shared ? 'Sparad. Alla i gruppen ser den nu.' : 'Sparad i din webbläsare.'))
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
    <form
      id={editing ? undefined : 'term-form'}
      className={editing ? 'form inline' : 'form'}
      onSubmit={submit}
      aria-labelledby={id('h')}
    >
      <h2 id={id('h')}>{editing ? 'Redigera term' : 'Ny term'}</h2>

      <div>
        <label htmlFor={id('Term')}>Term</label>
        <input id={id('Term')} value={term} onChange={(e) => setTerm(e.target.value)} autoComplete="off" placeholder="t.ex. Feature flags" maxLength={100} />
      </div>

      <div>
        <span className="lab" id={id('TagLab')}>Tagg</span>
        <div className="tags" role="radiogroup" aria-labelledby={id('TagLab')}>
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
        <label htmlFor={id('Def')}>Beskrivning</label>
        <RichEditor
          id={id('Def')}
          value={description}
          onChange={setDescription}
          placeholder="Förklara med egna ord, eller låt AI föreslå. Markera text och använd knapparna för fet, kursiv, länkar m.m."
          maxLength={2000}
        />
      </div>

      {aiAvailable && (
        <div className="row">
          <button type="button" className="link" onClick={suggest} disabled={busy !== null}>
            ✦ Låt AI föreslå beskrivning
          </button>
        </div>
      )}

      <div>
        <label htmlFor={id('Date')}>Dag</label>
        <input id={id('Date')} type="date" value={day} onChange={(e) => setDay(e.target.value || ymd(new Date()))} />
      </div>

      <div className="row">
        <button type="submit" className="pri" disabled={busy !== null}>
          {editing ? 'Spara ändringen' : 'Spara term'}
        </button>
        {onCancel && (
          <button type="button" className="link" onClick={onCancel} disabled={busy === 'save'}>Avbryt</button>
        )}
      </div>
      <Msg note={msg} />
    </form>
  )
}
