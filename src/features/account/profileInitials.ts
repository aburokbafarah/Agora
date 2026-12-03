import type { Profile } from '../../api/types'

// Initials for the avatar circle (My Agora header and the navbar), e.g. "Farah Example" -> "FE".
export const profileInitials = (profile: Profile) =>
  profile.display_name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase() ?? '').join('') || profile.username.slice(0, 2).toUpperCase()
