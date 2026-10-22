import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import IssueForm from '../components/IssueForm'
import PagePlaceholder from '../components/PagePlaceholder'
import { useMockAuth } from '../context/useMockAuth'
import { getIssue, updateIssue } from '../data/api'
import type { IssueSummary, NewIssue } from '../data/types'

export default function EditIssue() {
  const { id } = useParams()
  const issueId = Number(id)
  const { user } = useMockAuth()
  const navigate = useNavigate()
  // undefined = loading, null = not found
  const [issue, setIssue] = useState<IssueSummary | null | undefined>(undefined)

  useEffect(() => {
    let active = true
    getIssue(issueId).then((found) => { if (active) setIssue(found) })
    return () => { active = false }
  }, [issueId])

  if (issue === undefined) return null
  if (issue === null) {
    return <PagePlaceholder title="Issue not found." line="It may have been removed." action={{ label: 'Browse issues', to: '/issues' }} />
  }
  if (!user || issue.authorId !== user.id) {
    return (
      <PagePlaceholder
        title="Not yours to edit."
        line="Only the person who raised this issue can change it."
        action={{ label: 'Back to the issue', to: `/issues/${issue.id}` }}
      />
    )
  }

  const save = async (input: NewIssue) => {
    await updateIssue(issue.id, input)
    navigate(`/issues/${issue.id}`, { replace: true })
  }

  return (
    <IssueForm
      heading="Edit your issue."
      initial={{
        title: issue.title,
        scope: issue.scope,
        categoryId: issue.categoryId,
        city: issue.city ?? user.city,
        state: issue.state ?? user.state,
        summary: issue.summary,
      }}
      submitLabel="Save changes"
      cancelTo={`/issues/${issue.id}`}
      onSubmit={save}
    />
  )
}
