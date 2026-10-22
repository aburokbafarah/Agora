import PagePlaceholder from '../components/PagePlaceholder'

export default function NotFound() {
  return (
    <PagePlaceholder
      title="Nothing here."
      line="That page doesn’t exist."
      action={{ label: 'Go home', to: '/' }}
    />
  )
}
