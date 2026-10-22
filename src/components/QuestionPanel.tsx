import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { askDataset, suggestQuestions } from '../data/api'
import type { DatasetAnswer } from '../data/types'
import AnswerChart from './AnswerChart'

type QuestionPanelProps = {
  datasetId: number
  /** The question in the URL, if any. */
  question: string
  onAsk: (question: string) => void
}

const ease = [0.2, 0.8, 0.2, 1] as const

/** Ask a plain-language question; get one chart, one short paragraph, and the steps behind it. */
export default function QuestionPanel({ datasetId, question, onAsk }: QuestionPanelProps) {
  const [draft, setDraft] = useState(question)
  const [examples, setExamples] = useState<string[]>([])
  // Results remember which question produced them, so "loading" is just "the question has moved on".
  const [result, setResult] = useState<{ question: string; answer: DatasetAnswer | null; error: string | null } | null>(null)

  useEffect(() => {
    let active = true
    suggestQuestions(datasetId).then((list) => { if (active) setExamples(list) })
    return () => { active = false }
  }, [datasetId])

  useEffect(() => {
    if (!question) return
    let active = true
    askDataset(datasetId, question)
      .then((answer) => { if (active) setResult({ question, answer, error: null }) })
      .catch((err: Error) => { if (active) setResult({ question, answer: null, error: err.message }) })
    return () => { active = false }
  }, [datasetId, question])

  const loading = Boolean(question) && result?.question !== question
  const current = result?.question === question ? result : null

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (draft.trim()) onAsk(draft.trim())
  }

  const askExample = (example: string) => {
    setDraft(example)
    onAsk(example)
  }

  return (
    <section className="question-panel" aria-label="Ask a question">
      <form className="question-form" onSubmit={submit}>
        <label className="sr-only" htmlFor="dataset-question">Ask a question about this data</label>
        <input
          id="dataset-question"
          placeholder="Ask a question about this data"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          autoComplete="off"
        />
        <button type="submit" className="question-submit" aria-label="Ask" disabled={!draft.trim() || loading}>
          <ArrowRight size={26} strokeWidth={2.5} aria-hidden="true" />
        </button>
      </form>

      {examples.length > 0 && (
        <div className="question-examples" aria-label="Example questions">
          {examples.map((example) => (
            <button key={example} type="button" className="question-chip" onClick={() => askExample(example)}>
              {example}
            </button>
          ))}
        </div>
      )}

      <div aria-live="polite" aria-busy={loading}>
        {loading && <div className="answer-skeleton" aria-hidden="true" />}
        <AnimatePresence mode="wait">
          {current?.error && (
            <motion.p key="error" className="auth-error" role="alert" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {current.error}
            </motion.p>
          )}
          {current?.answer && (
            <motion.div
              key={current.question}
              className="answer"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease }}
            >
              <AnswerChart spec={current.answer.chart} />
              <p className="answer-text">{current.answer.answer}</p>
              <SubQuestions steps={current.answer.subQuestions} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}

function SubQuestions({ steps }: { steps: string[] }) {
  const [open, setOpen] = useState(false)
  const listId = useId()
  return (
    <div className="sub-questions">
      <button type="button" className="sub-toggle" aria-expanded={open} aria-controls={listId} onClick={() => setOpen((v) => !v)}>
        How we got this ({steps.length} steps)
        <motion.span className="profile-chevron" animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown size={18} aria-hidden="true" />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ol
            id={listId}
            className="sub-list"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease }}
          >
            {steps.map((step) => <li key={step}>{step}</li>)}
          </motion.ol>
        )}
      </AnimatePresence>
    </div>
  )
}
