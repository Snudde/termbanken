import type { Note } from '../lib/notes'

/** Visar ett statusmeddelande i rätt färg (se lib/notes.ts). */
export function Msg({ note }: { note: Note | null }) {
  return (
    <p className={note ? `msg ${note.tone}` : 'msg'} role="status">
      {note?.text}
    </p>
  )
}
