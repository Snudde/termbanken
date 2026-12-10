import { useRef, useState } from 'react'
import { aiAvailable, gradeAnswer, type Verdict } from '../lib/ai'
import { UserError, type Term } from '../lib/types'
import { RichText } from './RichText'
import { TagLabel } from './TagLabel'

type Result = { verdict: Verdict; feedback: string } | { verdict: null; feedback: string }
type Score = Record<Verdict, number>

/** Termer går bara att fråga om om det finns en förklaring att jämföra mot. */
const askable = (t: Term) => Boolean(t.description.trim() || t.aiDescription?.trim())

const referenceOf = (t: Term) =>
  [t.description.trim(), t.aiDescription?.trim()].filter(Boolean).join('\n\n')

/** Slumpar ett kort, men undviker de senast frågade så länge det går. */
function pickNext(pool: Term[], recent: string[]): Term | null {
  if (pool.length === 0) return null
  const keep = Math.min(recent.length, Math.max(0, pool.length - 1), 5)
  const avoid = new Set(recent.slice(-keep))
  const choices = pool.filter((t) => !avoid.has(t.id))
  const from = choices.length ? choices : pool
  return from[Math.floor(Math.random() * from.length)]
}

const LABEL: Record<Verdict, string> = { rätt: 'Rätt', delvis: 'Delvis', fel: 'Fel' }

type Props = {
  terms: Term[]
  /** Anropas med varje bedömt svar (inte Hoppa över), för topplistan. */
  onAnswer?: (termId: string, verdict: Verdict) => void
  /** Öva bara på de här termerna (t.ex. gruppens svåraste), eller null för alla. */
  focusIds?: string[] | null
  onExitFocus?: () => void
}

/**
 * Quizet: ett slumpat kort, ett fritextsvar och en bedömning från AI
 * (eller självbedömning i demoläge och om AI inte svarar).
 */
export function Quiz({ terms, onAnswer, focusIds = null, onExitFocus }: Props) {
  const all = terms.filter(askable)
  const focused = focusIds ? all.filter((t) => focusIds.includes(t.id)) : []
  // Har alla termer i övningen tagits bort övar man på alla igen.
  const pool = focused.length ? focused : all
  const [currentId, setCurrentId] = useState<string | null>(() => pickNext(pool, [])?.id ?? null)
  const [recent, setRecent] = useState<string[]>([])
  const [answer, setAnswer] = useState('')
  const [phase, setPhase] = useState<'answer' | 'grading' | 'result'>('answer')
  const [result, setResult] = useState<Result | null>(null)
  const [selfGrade, setSelfGrade] = useState(false)
  const [msg, setMsg] = useState('')
  const [score, setScore] = useState<Score>({ rätt: 0, delvis: 0, fel: 0 })
  const answerRef = useRef<HTMLTextAreaElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)

  // Om kortet tagits bort, saknar beskrivning nu, eller inte ingår i övningen man
  // just startat, väljs ett nytt (utom mitt i en AI-bedömning).
  const current = pool.find((t) => t.id === currentId) ?? null
  if (!current && pool.length > 0 && phase !== 'grading') {
    setCurrentId(pickNext(pool, recent)?.id ?? null)
    if (phase === 'result') {
      setPhase('answer')
      setAnswer('')
      setResult(null)
      setSelfGrade(false)
    }
  }

  const record = (verdict: Verdict, feedback: string) => {
    if (current) onAnswer?.(current.id, verdict)
    setResult({ verdict, feedback })
    setScore((s) => ({ ...s, [verdict]: s[verdict] + 1 }))
    setPhase('result')
    setTimeout(() => nextRef.current?.focus(), 0)
  }

  const grade = async () => {
    if (!current) return
    if (!answer.trim()) {
      setMsg('Skriv ett försök först, även ett halvt svar räknas.')
      answerRef.current?.focus()
      return
    }
    setMsg('')
    if (!aiAvailable) {
      setSelfGrade(true)
      setResult({ verdict: null, feedback: 'Jämför ditt svar med förklaringen nedan och bedöm dig själv.' })
      setPhase('result')
      return
    }
    setPhase('grading')
    try {
      const g = await gradeAnswer(current.term, referenceOf(current), answer.trim())
      record(g.verdict, g.feedback)
    } catch (e) {
      setSelfGrade(true)
      setResult({
        verdict: null,
        feedback: e instanceof UserError ? e.message : 'Kunde inte nå AI. Bedöm dig själv den här gången.',
      })
      setPhase('result')
    }
  }

  const dontKnow = () => {
    if (!current) return
    setMsg('')
    record('fel', 'Ingen fara. Läs förklaringen, så sitter den bättre nästa gång.')
  }

  const next = () => {
    const seen = current ? [...recent, current.id] : recent
    setRecent(seen.slice(-10))
    setCurrentId(pickNext(pool, seen)?.id ?? null)
    setAnswer('')
    setResult(null)
    setSelfGrade(false)
    setMsg('')
    setPhase('answer')
    setTimeout(() => answerRef.current?.focus(), 0)
  }

  const total = score.rätt + score.delvis + score.fel

  if (!current) {
    return (
      <section className="quiz">
        <div className="qcard">
          <h2>Inga kort att öva på än</h2>
          <p className="hint">Quizet frågar om termer som har en beskrivning. Lägg in några under fliken Tidslinje först.</p>
        </div>
      </section>
    )
  }

  return (
    <section className="quiz" aria-labelledby="qWord">
      {focused.length > 0 && (
        <p className="focus-bar">
          <span>Övar på gruppens svåraste termer ({focused.length} kort)</span>
          <button className="link" onClick={onExitFocus}>Tillbaka till alla kort</button>
        </p>
      )}
      <div className="qcard">
        <div className="qhead">
          <span>Förklara med egna ord</span>
          <TagLabel tag={current.tag} />
        </div>
        <h2 id="qWord" className="word">{current.term}</h2>

        <div>
          <label htmlFor="ans">Vad betyder det?</label>
          <textarea
            id="ans"
            ref={answerRef}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && phase === 'answer') void grade()
            }}
            readOnly={phase !== 'answer'}
            placeholder="Skriv som om du förklarade för en kollega. Exempel räknas."
            maxLength={2000}
          />
        </div>

        {phase !== 'result' && (
          <div className="row">
            <button className="pri" onClick={grade} disabled={phase === 'grading'}>
              {phase === 'grading' ? 'AI läser ditt svar…' : 'Rätta mitt svar'}
            </button>
            <button onClick={dontKnow} disabled={phase === 'grading'}>Vet inte, visa</button>
            <button className="link" onClick={next} disabled={phase === 'grading'}>Hoppa över</button>
          </div>
        )}
        <p className={msg ? 'msg error' : 'msg'} role="status">{msg}</p>

        {phase === 'result' && result && (
          <div className="res" aria-live="polite">
            <div className={`stamp v-${result.verdict ?? 'facit'}`}>
              {result.verdict ? LABEL[result.verdict] : 'Facit'}
            </div>
            <p className="fb">{result.feedback}</p>

            <div className="ref">
              <h4>Bankens förklaring</h4>
              {current.description.trim() && <RichText text={current.description} />}
              {current.aiDescription?.trim() && (
                <div className="aiRef">
                  <span>AI-beskrivning:</span>
                  <RichText text={current.aiDescription} />
                </div>
              )}
            </div>

            {selfGrade && result.verdict === null && (
              <div className="row self">
                <span className="hint">Hur gick det?</span>
                {(['rätt', 'delvis', 'fel'] as Verdict[]).map((v) => (
                  <button key={v} onClick={() => { setSelfGrade(false); record(v, 'Självbedömt.') }}>
                    {LABEL[v]}
                  </button>
                ))}
              </div>
            )}

            {result.verdict !== null && (
              <div className="row">
                <button ref={nextRef} className="pri" onClick={next}>Nästa kort</button>
              </div>
            )}
          </div>
        )}
      </div>

      <p className="score" aria-live="polite">
        {total === 0
          ? `${pool.length} kort att öva på. Ctrl+Enter rättar.`
          : `Den här omgången: ${score.rätt} rätt · ${score.delvis} delvis · ${score.fel} fel`}
      </p>
    </section>
  )
}
