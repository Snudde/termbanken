import { tagColor } from '../lib/tags'

/** Liten färgruta plus taggens namn. */
export function TagLabel({ tag }: { tag: string }) {
  return (
    <span className="tg">
      <i className="sq" style={{ '--c': tagColor(tag) } as React.CSSProperties} />
      {tag}
    </span>
  )
}
