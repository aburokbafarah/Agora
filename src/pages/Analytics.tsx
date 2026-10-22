import { motion } from 'framer-motion'
import { ArrowLeft, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import ProfileStrip from '../components/ProfileStrip'
import QuestionPanel from '../components/QuestionPanel'
import { getDatasets, profileDataset, uploadDataset } from '../data/api'
import type { Dataset, DatasetProfile } from '../data/types'

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024
const ease = [0.2, 0.8, 0.2, 1] as const

export default function Analytics() {
  const [params, setParams] = useSearchParams()
  const selectedId = Number(params.get('dataset')) || null
  const question = params.get('q') ?? ''
  const [datasets, setDatasets] = useState<Dataset[] | null>(null)
  const [profile, setProfile] = useState<{ id: number; profile: DatasetProfile } | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    let active = true
    getDatasets().then((list) => { if (active) setDatasets(list) })
    return () => { active = false }
  }, [])

  const selected = datasets?.find((d) => d.id === selectedId) ?? null

  useEffect(() => {
    if (!selected) return
    let active = true
    profileDataset(selected.id).then((p) => { if (active) setProfile({ id: selected.id, profile: p }) })
    return () => { active = false }
  }, [selected])

  // Picking a dataset clears any question; asking keeps the dataset. Both live in the URL.
  const pick = (id: number | null) => setParams(id ? { dataset: String(id) } : {})
  const ask = (q: string) => selected && setParams({ dataset: String(selected.id), q })

  const readFile = async (file: File | undefined) => {
    if (!file) return
    setUploadError(null)
    if (!/\.csv$/i.test(file.name) && file.type !== 'text/csv') return setUploadError('That isn’t a CSV file.')
    if (file.size > MAX_UPLOAD_BYTES) return setUploadError('Keep files under 2 MB.')
    setUploading(true)
    try {
      const dataset = await uploadDataset(file.name.replace(/\.csv$/i, ''), await file.text())
      setDatasets((list) => [...(list ?? []), dataset])
      pick(dataset.id)
    } catch (err) {
      setUploadError((err as Error).message)
    } finally {
      setUploading(false)
    }
  }

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    void readFile(event.target.files?.[0])
    event.target.value = ''
  }

  const onDrop = (event: DragEvent) => {
    event.preventDefault()
    setDragging(false)
    void readFile(event.dataTransfer.files[0])
  }

  return (
    <main className="analytics">
      <h1>Ask the data.</h1>

      {!selected ? (
        <>
          <p className="analytics-lead">Pick a dataset to start.</p>
          <ul className="dataset-grid">
            {datasets === null
              ? Array.from({ length: 4 }, (_, i) => <li key={i} className="dataset-skeleton" aria-hidden="true" />)
              : (
                <>
                  {/* The samples, then anything uploaded this session (uploads last until reload). */}
                  {datasets.map((d, i) => (
                    <motion.li key={d.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: i * 0.04, ease }}>
                      <button type="button" className="dataset-card" onClick={() => pick(d.id)}>
                        <span className="dataset-name">{d.name}</span>
                        <span className="dataset-line">{d.description}</span>
                        <span className="dataset-rows"><strong>{d.rows.length}</strong> rows</span>
                      </button>
                    </motion.li>
                  ))}
                  <motion.li initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: datasets.length * 0.04, ease }}>
                    <label
                      className={`dataset-card dataset-upload${dragging ? ' is-dragging' : ''}`}
                      onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={onDrop}
                    >
                      <input className="sr-only" type="file" accept=".csv,text/csv" onChange={onFileChange} disabled={uploading} />
                      <Upload size={32} aria-hidden="true" />
                      <span className="dataset-name">{uploading ? 'Reading…' : 'Upload CSV'}</span>
                      <span className="dataset-line">Drop a file or tap to choose. It’s read right here in your browser.</span>
                    </label>
                    {uploadError && <p className="auth-error" role="alert">{uploadError}</p>}
                  </motion.li>
                </>
              )}
          </ul>
        </>
      ) : (
        <motion.div className="analytics-picked" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease }}>
          <button type="button" className="issue-back analytics-change" onClick={() => pick(null)}>
            <ArrowLeft size={18} aria-hidden="true" /> Pick another dataset
          </button>
          <h2>{selected.name}</h2>
          <p className="analytics-source">{selected.sourceName}</p>
          {profile?.id === selected.id
            ? <ProfileStrip profile={profile.profile} />
            : <div className="profile-skeleton" aria-hidden="true" />}
          <QuestionPanel key={selected.id} datasetId={selected.id} question={question} onAsk={ask} />
        </motion.div>
      )}
    </main>
  )
}
