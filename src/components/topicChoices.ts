// The three followable topics, in the site's topic colors (--topic-* in index.css).
export const TOPIC_CHOICES = [
  { id: 'housing', label: 'Housing', color: 'var(--topic-housing)' },
  { id: 'health', label: 'Health', color: 'var(--topic-health)' },
  { id: 'road_safety', label: 'Road safety', color: 'var(--topic-road-safety)' },
] as const
export const topicChoice = (id: string) => TOPIC_CHOICES.find(topic => topic.id === id)
