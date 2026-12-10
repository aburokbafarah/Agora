import { useDocumentTitle } from '../hooks/useDocumentTitle'
import CloseIcon from '@mui/icons-material/Close'
import HistoryIcon from '@mui/icons-material/History'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { analyticsClient, type Analysis } from '../api/analytics'
import { api, errorMessage } from '../api/client'
import { ResultCard } from '../features/explore/ResultCard'
import { AREA, EXAMPLES, isTract, isTrendUnavailable, placeLabel, prefillQuestion, trendAlternative } from '../features/explore/questions'
import './explore.css'

// Ray's typed client over the app's existing API transport.
const analytics = analyticsClient(api)
const MAX_QUESTION = 500
const HISTORY_SIZE = 10

type Answer = { analysis: Analysis; alternative?: Analysis | null }
type Entry = { id: number; question: string; area: string | null; answer?: Answer; error?: string }

/** Ask the data: plain-language questions answered by Ray's analytics engine, open to everyone. */
export default function ExplorePage() {
  useDocumentTitle('Explore data')
  const [params, setParams] = useSearchParams()
  const areaParam = params.get('area')
  const initialArea = areaParam && AREA.test(areaParam) ? areaParam : null
  // ?q= restores a question; ?topic=&area= (links from issue pages and For You) builds one. Never auto-submits.
  const [draft, setDraft] = useState(() => (params.get('q') ?? prefillQuestion(params.get('topic'), initialArea)).slice(0, MAX_QUESTION))
  // A tract is sent as the area value (its code never appears in the question); counties are named in the question.
  const [area, setArea] = useState<string | null>(initialArea && isTract(initialArea) ? initialArea : null)
  const [history, setHistory] = useState<Entry[]>([])
  const [currentId, setCurrentId] = useState<number | null>(null)
  const nextId = useRef(1)
  // The query string this page last wrote; any other URL change came from outside.
  const [ownSearch, setOwnSearch] = useState(() => params.toString())
  const controller = useRef<AbortController | null>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  // The question box grows with its text (up to the CSS max-height), so long questions are never cut off.
  useLayoutEffect(() => {
    const box = input.current
    if (!box) return
    box.style.height = 'auto'
    if (box.scrollHeight) box.style.height = `${box.scrollHeight + 2}px`
  }, [draft])
  useEffect(() => () => controller.current?.abort(), [])

  const current = history.find(entry => entry.id === currentId) ?? null
  // Loading = the question on screen has neither an answer nor an error yet.
  const pending = !!current && !current.answer && !current.error

  // Question text and area live in the URL, replacing the entry so Back leaves the page in one click.
  const syncUrl = (question: string, nextArea: string | null) => {
    const next = new URLSearchParams()
    if (question) next.set('q', question)
    if (nextArea) next.set('area', nextArea)
    setOwnSearch(next.toString())
    setParams(next, { replace: true })
  }

  // A URL change the page didn't make (the navbar icon, a new "Explore this data" link) starts over from it.
  const search = params.toString()
  const [seenSearch, setSeenSearch] = useState(search)
  if (search !== seenSearch) {
    setSeenSearch(search)
    if (search !== ownSearch) {
      setOwnSearch(search)
      const nextArea = areaParam && AREA.test(areaParam) ? areaParam : null
      setDraft((params.get('q') ?? prefillQuestion(params.get('topic'), nextArea)).slice(0, MAX_QUESTION))
      setArea(nextArea && isTract(nextArea) ? nextArea : null)
      setCurrentId(null)
    }
  }
  // Leaving the current question behind: stop its request (in an effect, not during render).
  useEffect(() => { if (currentId === null) controller.current?.abort() }, [currentId])

  async function ask(question: string, askArea: string | null, reuseId?: number) {
    const text = question.trim()
    if (!text || pending) return
    controller.current?.abort()
    const signal = (controller.current = new AbortController()).signal
    const id = reuseId ?? nextId.current++
    setCurrentId(id)
    setHistory(old => [{ id, question: text, area: askArea }, ...old.filter(e => e.id !== id)].slice(0, HISTORY_SIZE))
    syncUrl(text, askArea)
    try {
      const analysis = await analytics.query({ question: text, area: askArea }, signal)
      let alternative: Analysis | null = null
      // A trend the data can't support: show how the place compares across areas instead.
      if (isTrendUnavailable(analysis)) {
        const instead = trendAlternative(text, askArea, analysis)
        if (instead) alternative = await analytics.query(instead, signal).catch(() => null)
      }
      // Cancelled at any point (including during the trend follow-up, whose own errors are swallowed).
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
      setHistory(old => old.map(e => e.id === id ? { ...e, answer: { analysis, alternative }, error: undefined } : e))
    } catch (e) {
      // A question abandoned mid-request (a newer question, or the page starting over) leaves the history.
      if (signal.aborted) setHistory(old => old.filter(entry => entry.id !== id || entry.answer || entry.error))
      else setHistory(old => old.map(entry => entry.id === id ? { ...entry, error: errorMessage(e) } : entry))
    }
  }

  const pickExample = (question: string) => { setDraft(question); setArea(null); syncUrl(question, null); input.current?.focus() }
  const restore = (entry: Entry) => { setCurrentId(entry.id); setDraft(entry.question); setArea(entry.area); syncUrl(entry.question, entry.area) }

  return (
    <main id="main-content" className="workspace explore-page">
      <header className="ex-header">
        <h1 className="ex-script">Ask the data</h1>
        <p className="ex-intro">Ask a question about Indiana communities and get an answer built from public data, with sources.</p>
      </header>

      <section className="ex-ask" aria-label="Ask a question">
        <form className="ex-form" role="search" onSubmit={e => { e.preventDefault(); void ask(draft, area) }}>
          <label htmlFor="ex-question" className="ex-sr-only">Your question</label>
          <textarea id="ex-question" ref={input} rows={2} maxLength={MAX_QUESTION} autoComplete="off" value={draft}
            placeholder="e.g. Which 5 Indiana counties have the highest uninsured rate?" onChange={e => setDraft(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void ask(draft, area) } }} />
          <button type="submit" className="ex-submit" disabled={pending || !draft.trim()}>{pending ? 'Asking…' : 'Ask'}</button>
        </form>
        {area && (
          <p className="ex-area-chip">
            <span>Area: {placeLabel(area)}</span>
            <button type="button" aria-label="Remove the selected area" onClick={() => { setArea(null); syncUrl(draft, null) }}><CloseIcon fontSize="inherit" /></button>
          </p>
        )}
        <ExampleChips onPick={pickExample} label="Try an example" />
      </section>

      <div className="ex-layout">
        <section className="ex-results" aria-live="polite" aria-busy={pending}>
          {!current && <p className="ex-empty">Pick an example above or type your own question. Answers use the latest CDC and Census data loaded in Agora.</p>}
          {current && <h2 className="ex-question">“{current.question}”</h2>}
          {current && !current.answer && !current.error && <AnswerSkeleton />}
          {current?.error && (
            <div className="ex-error" role="alert">
              <p>{current.error}</p>
              <button type="button" className="ex-button-secondary" onClick={() => void ask(current.question, current.area, current.id)}>Retry</button>
            </div>
          )}
          {current?.answer && <AnswerView answer={current.answer} onPick={pickExample} />}
        </section>

        {history.length > 1 && (
          <aside className="ex-history" aria-label="Earlier questions">
            <h2><HistoryIcon fontSize="small" aria-hidden="true" /> Earlier questions</h2>
            <ul>
              {history.map(entry => (
                <li key={entry.id}>
                  <button type="button" className={entry.id === currentId ? 'is-current' : ''} aria-current={entry.id === currentId ? 'true' : undefined} onClick={() => restore(entry)}>{entry.question}</button>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </main>
  )
}

function ExampleChips({ onPick, label }: { onPick: (question: string) => void; label: string }) {
  return (
    <div className="ex-chips" role="group" aria-label={label}>
      {EXAMPLES.map(example => <button key={example} type="button" className="ex-chip" onClick={() => onPick(example)}>{example}</button>)}
    </div>
  )
}

function AnswerView({ answer, onPick }: { answer: Answer; onPick: (question: string) => void }) {
  const { analysis, alternative } = answer
  if (isTrendUnavailable(analysis)) {
    // Only promise a comparison when one is shown, and name what it compares across.
    const shown = alternative?.status === 'ok' ? alternative : null
    const across = shown?.plan.geography === 'tract' ? 'tracts' : 'counties'
    return <>
      <div className="ex-card ex-info">
        <InfoOutlinedIcon aria-hidden="true" />
        <p>{shown
          ? <>Trends need data from more than one year. Agora currently has 2023 data, so here&apos;s how this compares across {across} instead.</>
          : <>Trends need data from more than one year. Agora currently has 2023 data, so a trend can&apos;t be shown yet.</>}</p>
      </div>
      {shown && <ResultCard analysis={shown} title="How this compares" />}
    </>
  }
  if (analysis.status === 'needs_clarification') {
    return (
      <div className="ex-card ex-unmatched">
        <p className="ex-answer">I couldn&apos;t match that to Agora&apos;s data. Try one of these:</p>
        <ExampleChips onPick={onPick} label="Example questions" />
        <p className="ex-hint">{analysis.message}</p>
      </div>
    )
  }
  if (analysis.status === 'unavailable') {
    return <div className="ex-card ex-info"><InfoOutlinedIcon aria-hidden="true" /><p>{analysis.message}</p></div>
  }
  return <ResultCard analysis={analysis} />
}

const AnswerSkeleton = () => (
  <div className="ex-card ex-skeleton" role="status" aria-label="Loading the answer"><span /><span /><span /><span /></div>
)
