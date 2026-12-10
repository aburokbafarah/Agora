// "Find your community" / "Find your area": smooth-scroll to the map section and move focus to its
// heading (a plain jump for people who ask for reduced motion). The map section is located by its heading.
const MAP_HEADING_ID = 'find-community-title'

export function scrollToMap(reducedMotion: boolean) {
  const heading = document.getElementById(MAP_HEADING_ID)
  const section = heading?.closest('section') ?? heading
  section?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
  if (heading) {
    if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1')
    heading.focus({ preventScroll: true })
  }
}
