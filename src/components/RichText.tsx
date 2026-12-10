import { lazy, Suspense } from 'react'

// Markdown-biblioteken är stora, så de laddas först när en beskrivning ska visas.
// Det håller första sidladdningen (tidslinjen) liten.
const Impl = lazy(() => import('./RichTextImpl'))

type Props = { text: string; className?: string }

/** Visar en beskrivning med formatering. Medan biblioteket laddas visas texten oformaterad. */
export function RichText(props: Props) {
  return (
    <Suspense
      fallback={
        <div className={props.className ? `rich ${props.className}` : 'rich'}>
          <p style={{ whiteSpace: 'pre-wrap' }}>{props.text}</p>
        </div>
      }
    >
      <Impl {...props} />
    </Suspense>
  )
}
