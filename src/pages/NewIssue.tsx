import { useNavigate } from 'react-router-dom'
import IssueForm from '../components/IssueForm'
import type { IssueFormValues } from '../components/IssueForm'
import { useMockAuth } from '../context/useMockAuth'
import { createIssue } from '../data/api'
import type { NewIssue as NewIssueInput } from '../data/types'

export default function NewIssue() {
  const { user } = useMockAuth()
  const navigate = useNavigate()

  // Local issues start in your own city; most people raise what's near them.
  const initial: IssueFormValues = {
    title: '',
    scope: 'local',
    categoryId: null,
    city: user?.city ?? '',
    state: user?.state ?? '',
    summary: '',
  }

  const save = async (input: NewIssueInput) => {
    const created = await createIssue(input)
    navigate(`/issues/${created.id}`, { replace: true })
  }

  return <IssueForm heading="Raise an issue." initial={initial} submitLabel="Post issue" cancelTo="/issues" onSubmit={save} />
}
