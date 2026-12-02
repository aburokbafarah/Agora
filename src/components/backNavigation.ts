// Where "Back" goes when there is no earlier page in this app to return to.
export function backFallback(pathname: string) {
  return /^\/issues\/[^/]+\/?$/.test(pathname) ? '/issues' : '/'
}

// React Router gives the first history entry the key "default". A <Navigate replace> redirect on
// that first entry (e.g. /devplan.html → /devplan) gets a new key, so also check React Router's
// own history index, which is 0 for the first entry (and stays 0 after a refresh of it).
export function landedDirectly(key: string) {
  const state = window.history.state as { idx?: unknown } | null
  return key === 'default' || state?.idx === 0
}
