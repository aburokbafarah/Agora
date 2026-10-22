import type { User } from '../types'
import { cities, type CityKey } from './cities'

function at(key: CityKey) {
  return cities[key]
}

// Interests are category ids: 1 Housing, 2 Environment, 3 Education, 4 Health,
// 5 Transportation, 6 Public Safety, 7 Economy & Jobs, 8 Democracy & Voting.
export const users: User[] = [
  { id: 1, name: 'Maya Thompson', email: 'maya.thompson@example.com', ...at('South Bend, IN'), bio: 'Grad student. Bikes everywhere.', interests: [5, 2, 3], visible: true, createdAt: '2026-08-30T14:02:00Z' },
  { id: 2, name: 'Daniel Okafor', email: 'daniel.okafor@example.com', ...at('Chicago, IL'), bio: 'Tenant organizer on the West Side.', interests: [1, 7, 8], visible: true, createdAt: '2026-08-31T09:15:00Z' },
  { id: 3, name: 'Priya Raman', email: 'priya.raman@example.com', ...at('Chicago, IL'), bio: 'ER nurse.', interests: [4, 6], visible: false, createdAt: '2026-09-01T18:40:00Z' },
  { id: 4, name: 'Luis Herrera', email: 'luis.herrera@example.com', ...at('Houston, TX'), bio: 'Lives two blocks from a refinery.', interests: [2, 4], visible: true, createdAt: '2026-09-02T12:05:00Z' },
  { id: 5, name: 'Grace Kim', email: 'grace.kim@example.com', ...at('Seattle, WA'), bio: 'Middle school science teacher.', interests: [3, 2, 1], visible: true, createdAt: '2026-09-03T16:22:00Z' },
  { id: 6, name: 'Marcus Bell', email: 'marcus.bell@example.com', ...at('Detroit, MI'), bio: 'Small business owner.', interests: [7, 5, 6], visible: true, createdAt: '2026-09-04T10:48:00Z' },
  { id: 7, name: 'Hannah Schultz', email: 'hannah.schultz@example.com', ...at('Minneapolis, MN'), interests: [8, 1], visible: false, createdAt: '2026-09-05T20:31:00Z' },
  { id: 8, name: 'Andre Johnson', email: 'andre.johnson@example.com', ...at('Atlanta, GA'), bio: 'Poll worker every November.', interests: [8, 3, 7], visible: true, createdAt: '2026-09-07T13:00:00Z' },
  { id: 9, name: 'Sofia Martinez', email: 'sofia.martinez@example.com', ...at('Phoenix, AZ'), bio: 'Heat and water nerd.', interests: [2, 4, 1], visible: true, createdAt: '2026-09-09T17:12:00Z' },
  { id: 10, name: 'Ethan Brooks', email: 'ethan.brooks@example.com', ...at('Indianapolis, IN'), interests: [5, 7], visible: false, createdAt: '2026-09-12T08:55:00Z' },
  { id: 11, name: 'Aisha Rahman', email: 'aisha.rahman@example.com', ...at('New York, NY'), bio: 'Subway rider, public health researcher.', interests: [4, 5, 1], visible: true, createdAt: '2026-09-15T22:10:00Z' },
  { id: 12, name: 'Tom Nguyen', email: 'tom.nguyen@example.com', ...at('New Orleans, LA'), bio: 'Fisherman. Coast keeper.', interests: [2, 6], visible: true, createdAt: '2026-09-18T11:37:00Z' },
]
