// Navigation topics are application configuration, not imported issues or service claims.
// search: the words a topic link puts in the issue search. category: the issue category it counts.
export const topics = [
  { name: 'Housing', search: 'housing', category: 'housing', detail: 'Housing insecurity and rent' },
  { name: 'Health', search: 'health', category: 'health', detail: 'Health and access to care' },
  { name: 'Road safety', search: 'crash', category: 'road_safety', detail: 'Fatal traffic crashes' },
] as const
export type Topic = (typeof topics)[number]
export const topicSearchPath = (topic: Topic) => `/issues?q=${encodeURIComponent(topic.search)}`
