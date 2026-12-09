/** Ett statusmeddelande med ton: fel (rött), klart (grönt med bock) eller info (grått). */
export type Note = { text: string; tone: 'error' | 'ok' | 'info' }

export const errorNote = (text: string): Note => ({ text, tone: 'error' })
export const okNote = (text: string): Note => ({ text, tone: 'ok' })
export const infoNote = (text: string): Note => ({ text, tone: 'info' })

export function Msg({ note }: { note: Note | null }) {
  return (
    <p className={note ? `msg ${note.tone}` : 'msg'} role="status">
      {note?.text}
    </p>
  )
}
