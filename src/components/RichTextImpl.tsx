import Markdown from 'react-markdown'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'

/**
 * Vilka element och länkar som får visas. Beskrivningar skrivs av andra,
 * så allt annat (skript, bilder, iframes, onclick, javascript:-länkar) rensas bort.
 * <u> tillåts eftersom Markdown saknar egen syntax för understruken text.
 */
const schema = {
  ...defaultSchema,
  tagNames: ['p', 'br', 'strong', 'em', 'u', 'del', 'a', 'ul', 'ol', 'li', 'code', 'pre', 'blockquote'],
  attributes: { a: ['href'] },
  protocols: { href: ['http', 'https', 'mailto'] },
}

/**
 * Visar en beskrivning skriven i Markdown: radbrytningar, **fet**, *kursiv*,
 * <u>understruken</u>, listor och [länkar](https://…). Länkar öppnas i en ny flik.
 */
export default function RichTextImpl({ text, className }: { text: string; className?: string }) {
  return (
    <div className={className ? `rich ${className}` : 'rich'}>
      <Markdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, schema]]}
        components={{
          // En länk vars adress rensats bort (t.ex. javascript:) visas som vanlig text.
          a: ({ href, children }) =>
            href ? (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            ) : (
              <span>{children}</span>
            ),
        }}
      >
        {text}
      </Markdown>
    </div>
  )
}
