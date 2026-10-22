import type { PublicUser } from '../data/types'

/** "Name · City, ST", or just the name for people who keep their location hidden. */
export function byline(author: PublicUser) {
  return author.city ? `${author.name} · ${author.city}, ${author.state}` : author.name
}
