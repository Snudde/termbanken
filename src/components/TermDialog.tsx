import { useEffect, useRef, useState } from 'react'
import { aiAvailable, describeTerm } from '../lib/ai'
import { longDate } from '../lib/dates'
import { UserError, type Term } from '../lib/types'
import { Msg, errorNote, infoNote, type Note } from './Msg'
import { TagLabel } from './TagLabel'

type Props = {
  term: Term
  onClose: () => void
  onEdit: () => void
  onDelete: () => Promise<void>
  onSaveAi: (text: string) => Promise<void>
}

/** Det öppna kortet: beskrivning, AI-beskrivning, redigera och ta bort. */
export function TermDialog({ term, onClose, onEdit, onDelete, onSaveAi }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<Note | null>(null)

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])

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

  return (
    <dialog
      ref={ref}
      className="dlg"
      aria-labelledby="dT"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose() // klick på bakgrunden
      }}
    >
      <div className="dlg-body">
        <div className="meta">
          <TagLabel tag={term.tag} />
          <span>{longDate(term.day)}</span>
          {term.createdBy && <span>Tillagd av {term.createdBy}</span>}
        </div>
        <h2 id="dT">{term.term}</h2>
        <p>{term.description || 'Ingen beskrivning ännu.'}</p>

        {term.aiDescription && (
          <div className="ai">
            <h4>AI-beskrivning, i webbsammanhang</h4>
            <p>{term.aiDescription}</p>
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
          <button className="link" onClick={onEdit}>Redigera</button>
          <button className="link danger" onClick={del} disabled={busy}>
            {confirmDelete ? 'Säker? Klicka igen för att ta bort' : 'Ta bort'}
          </button>
        </div>
      </div>
    </dialog>
  )
}
