import { useEffect, useRef, useState } from 'react'
import { aiAvailable, describeTerm } from '../lib/ai'
import { longDate } from '../lib/dates'
import { UserError, type Term, type TermInput } from '../lib/types'
import { errorNote, infoNote, type Note } from '../lib/notes'
import { Msg } from './Msg'
import { RichText } from './RichText'
import { TagLabel } from './TagLabel'
import { TermForm } from './TermForm'

type Props = {
  term: Term
  /** Sant när banken delas med gruppen (Supabase), falskt i demoläge. */
  shared: boolean
  onClose: () => void
  onUpdate: (input: TermInput) => Promise<void>
  onDelete: () => Promise<void>
  onSaveAi: (text: string) => Promise<void>
}

/**
 * Det öppna kortet. Visar beskrivning och AI-beskrivning, och växlar till ett
 * redigeringsformulär på plats när man klickar Redigera.
 */
export function TermDialog({ term, shared, onClose, onUpdate, onDelete, onSaveAi }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<Note | null>(null)

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])

  // Börja överst i kortet när man byter mellan visa och redigera.
  useEffect(() => {
    ref.current?.scrollTo({ top: 0 })
  }, [editing])

  const ai = async () => {
    setBusy(true)
    setMsg(infoNote('AI skriver…'))
    try {
      await onSaveAi(await describeTerm(term.term, term.description))
      setMsg(null)
    } catch (e) {
      setMsg(errorNote(e instanceof UserError ? e.message : 'Kunde inte spara AI-beskrivningen.'))
    } finally {
      setBusy(false)
    }
  }

  const del = async () => {
    if (!confirmDelete) return setConfirmDelete(true)
    setBusy(true)
    try {
      await onDelete()
    } catch (e) {
      setMsg(errorNote(e instanceof UserError ? e.message : 'Kunde inte ta bort termen.'))
      setBusy(false)
    }
  }

  const save = async (input: TermInput) => {
    await onUpdate(input)
    setEditing(false)
    setConfirmDelete(false)
  }

  return (
    <dialog
      ref={ref}
      className="dlg"
      aria-labelledby={editing ? 'eh' : 'dT'}
      onCancel={(e) => {
        e.preventDefault()
        // Esc under redigering avbryter bara redigeringen, så att inget stängs av misstag.
        if (editing) setEditing(false)
        else onClose()
      }}
      onClick={(e) => {
        // Klick på bakgrunden stänger, men inte mitt i en redigering.
        if (e.target === ref.current && !editing) onClose()
      }}
    >
      {editing ? (
        <div className="dlg-body">
          <TermForm editing={term} shared={shared} idPrefix="e" onSave={save} onCancel={() => setEditing(false)} />
        </div>
      ) : (
        <div className="dlg-body">
          <div className="meta">
            <TagLabel tag={term.tag} />
            <span>{longDate(term.day)}</span>
            {term.createdBy && <span>Tillagd av {term.createdBy}</span>}
          </div>
          <h2 id="dT">{term.term}</h2>
          {term.description.trim() ? <RichText text={term.description} /> : <p className="hint">Ingen beskrivning ännu.</p>}

          {term.aiDescription && (
            <div className="ai">
              <h4>AI-beskrivning, i webbsammanhang</h4>
              <RichText text={term.aiDescription} />
            </div>
          )}

          <Msg note={msg} />

          <div className="row">
            {aiAvailable && (
              <button onClick={ai} disabled={busy}>
                {term.aiDescription ? '✦ Ny AI-beskrivning' : '✦ AI-beskrivning'}
              </button>
            )}
            <button className="pri" onClick={onClose} autoFocus>Stäng</button>
          </div>
          <div className="row">
            <button className="link" onClick={() => setEditing(true)} disabled={busy}>Redigera</button>
            <button className="link danger" onClick={del} disabled={busy}>
              {confirmDelete ? 'Säker? Klicka igen för att ta bort' : 'Ta bort'}
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}
