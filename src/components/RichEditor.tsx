import { useRef, useState } from 'react'
import { RichText } from './RichText'

type Props = {
  id: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  maxLength?: number
}

type Format = 'bold' | 'italic' | 'underline' | 'code' | 'link' | 'list'

const WRAP: Record<'bold' | 'italic' | 'underline', [string, string, string]> = {
  bold: ['**', '**', 'fet text'],
  italic: ['*', '*', 'kursiv text'],
  underline: ['<u>', '</u>', 'understruken text'],
}

/**
 * Textruta för beskrivningar med en verktygsrad som skriver Markdown åt en,
 * kortkommandon (Ctrl+B, I, U, E, K) och en flik för att förhandsgranska.
 */
export function RichEditor({ id, value, onChange, placeholder, maxLength }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const [preview, setPreview] = useState(false)

  /** Byter ut markeringen mot ny text och markerar [selStart, selEnd) i den nya texten. */
  const replace = (start: number, end: number, insert: string, selStart: number, selEnd: number) => {
    const next = value.slice(0, start) + insert + value.slice(end)
    if (maxLength && next.length > maxLength) return
    onChange(next)
    // Efter att React ritat om textrutan: sätt fokus och markering.
    setTimeout(() => {
      const el = ref.current
      if (!el) return
      el.focus()
      el.setSelectionRange(start + selStart, start + selEnd)
    }, 0)
  }

  const apply = (f: Format) => {
    const el = ref.current
    if (!el) return
    const { selectionStart: s, selectionEnd: e } = el
    const selected = value.slice(s, e)

    if (f === 'link') {
      // [markerad text](https://) med adressen markerad, redo att klistra in.
      const label = selected || 'länktext'
      const url = 'https://'
      const insert = `[${label}](${url})`
      const at = label.length + 3
      return selected
        ? replace(s, e, insert, at, at + url.length)
        : replace(s, e, insert, 1, 1 + label.length)
    }

    if (f === 'code') {
      const lineStart = value.lastIndexOf('\n', s - 1) + 1
      const lineEndAt = value.indexOf('\n', e)
      const lineEnd = lineEndAt === -1 ? value.length : lineEndAt
      const emptyLine = !selected && !value.slice(lineStart, lineEnd).trim()

      if (selected.includes('\n') || emptyLine) {
        // Kodblock: ``` på egna rader runt koden, med koden markerad.
        const before = s > 0 && value[s - 1] !== '\n' ? '\n' : ''
        const after = e < value.length && value[e] !== '\n' ? '\n' : ''
        const inner = selected || 'kod'
        const open = `${before}\`\`\`\n`
        return replace(s, e, `${open}${inner}\n\`\`\`${after}`, open.length, open.length + inner.length)
      }

      // Kod i löptext: `kod`. Innehåller koden själv en backtick behövs dubbla.
      const inner = selected || 'kod'
      const [open, close] = inner.includes('`') ? ['`` ', ' ``'] : ['`', '`']
      return replace(s, e, open + inner + close, open.length, open.length + inner.length)
    }

    if (f === 'list') {
      // Lägg "- " först på varje markerad rad (eller på raden där markören står).
      const lineStart = value.lastIndexOf('\n', s - 1) + 1
      const block = value.slice(lineStart, e)
      const listed = block
        .split('\n')
        .map((l) => (l.startsWith('- ') ? l : `- ${l}`))
        .join('\n')
      return replace(lineStart, e, listed, listed.length, listed.length)
    }

    const [open, close, fallback] = WRAP[f]
    const inner = selected || fallback
    replace(s, e, open + inner + close, open.length, open.length + inner.length)
  }

  const onKeyDown = (ev: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(ev.ctrlKey || ev.metaKey)) return
    const map: Record<string, Format> = { b: 'bold', i: 'italic', u: 'underline', e: 'code', k: 'link' }
    const f = map[ev.key.toLowerCase()]
    if (f) {
      ev.preventDefault()
      apply(f)
    }
  }

  const tools: { f: Format; label: React.ReactNode; title: string }[] = [
    { f: 'bold', label: <b>F</b>, title: 'Fet (Ctrl+B)' },
    { f: 'italic', label: <i>K</i>, title: 'Kursiv (Ctrl+I)' },
    { f: 'underline', label: <u>U</u>, title: 'Understruken (Ctrl+U)' },
    { f: 'code', label: <code>&lt;/&gt;</code>, title: 'Kod (Ctrl+E)' },
    { f: 'list', label: '• Lista', title: 'Punktlista' },
    { f: 'link', label: '🔗 Länk', title: 'Länk (Ctrl+K)' },
  ]

  return (
    <div className="editor">
      <div className="toolbar" role="toolbar" aria-label="Formatering" aria-controls={id}>
        {tools.map((t) => (
          <button
            key={t.f}
            type="button"
            title={t.title}
            aria-label={t.title}
            onMouseDown={(e) => e.preventDefault()} // behåll markeringen i textrutan
            onClick={() => apply(t.f)}
            disabled={preview}
          >
            {t.label}
          </button>
        ))}
        <span className="grow" />
        <button type="button" className="mode" aria-pressed={preview} onClick={() => setPreview((p) => !p)}>
          {preview ? 'Redigera' : 'Förhandsgranska'}
        </button>
      </div>
      {preview ? (
        <div className="preview" aria-live="polite">
          {value.trim() ? <RichText text={value} /> : <p className="hint">Inget att visa än.</p>}
        </div>
      ) : (
        <textarea
          id={id}
          ref={ref}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          maxLength={maxLength}
        />
      )}
    </div>
  )
}
