import AppsIcon from '@mui/icons-material/Apps'
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar'
import FavoriteIcon from '@mui/icons-material/Favorite'
import HomeIcon from '@mui/icons-material/Home'
import type { CSSProperties } from 'react'
import { TOPIC_CHOICES } from '../../components/topicChoices'

// Topic tiles and card bands on the Issues page. Colors are the theme variables in index.css
// (white text on each passes WCAG AA: housing 5.7:1, health 5.5:1, road safety 5.4:1).
// The id is the issue category id the API filters on; "all" means no category.
export const ALL = 'all'
const icons = { housing: HomeIcon, health: FavoriteIcon, road_safety: DirectionsCarIcon }
const tints: Record<string, [string, string]> = {
  housing: ['var(--topic-housing-tint)', 'var(--topic-housing-border)'],
  health: ['var(--topic-health-tint)', 'var(--topic-health-border)'],
  road_safety: ['var(--topic-road-safety-tint)', 'var(--topic-road-safety-border)'],
}

export const TOPIC_TILES = [
  { id: ALL, label: 'All', color: '#1f2937', tint: '#f3eadc', border: '#d7cec0', Icon: AppsIcon },
  ...TOPIC_CHOICES.map(topic => ({ ...topic, tint: tints[topic.id][0], border: tints[topic.id][1], Icon: icons[topic.id] })),
]
export type TopicTile = (typeof TOPIC_TILES)[number]

export const topicTile = (id: string | null | undefined) => TOPIC_TILES.find(tile => tile.id === id && id !== ALL)
export const isTopic = (id: string | null): id is string => !!id && id !== ALL && TOPIC_TILES.some(tile => tile.id === id)

/** CSS variables a tile or card reads: --chip (accent), --chip-tint, --chip-border. */
export const topicStyle = (tile: Pick<TopicTile, 'color' | 'tint' | 'border'>) =>
  ({ '--chip': tile.color, '--chip-tint': tile.tint, '--chip-border': tile.border }) as CSSProperties
