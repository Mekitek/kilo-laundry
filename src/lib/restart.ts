const RECENT = 60_000, MOST = 3
/** Waits before the browser is asked for graphics again. */
const ASK = [500, 1200, 2500, 4500]
/** The same behind the card that stands in for the page. A browser that blames a page for a stop can say no for two minutes. */
export const WAITS = [4000, 12_000, 30_000, 60_000, 90_000]

/** How much lighter a world can get: 0 as planned, then fewer dots, then no smooth edges either. */
export const MOST_LIGHT = 2
/** Kept in this tab, so that a page that is loaded again does not start with the world that has just died. */
export const LIGHT_KEY = 'kilo-laundry-ringan'
export function readLight(text: string | null) {
  const light = Number(text)
  return Number.isInteger(light) && light > 0 ? Math.min(MOST_LIGHT, light) : 0
}

/**
 * away: the page was in the background, where phones take the graphics from it. refused: the browser gives none right now, or a file
 * did not come. start: the world died while it was built. run: it died in front of the visitor.
 */
export type Blow = 'away' | 'refused' | 'start' | 'run'
/** The graphics chip can stop the 3D world at any time. Says how long to wait, if the next one must be lighter, and when to stop. */
export function createRestarts() {
  let died: number[] = [], asked = 0
  return (blow: Blow, now: number): { wait: number; lighter: boolean; stop: boolean } => {
    if (blow === 'refused') {
      const wait = ASK[asked++]
      return { wait: wait ?? 0, lighter: false, stop: !wait }
    }
    asked = 0
    if (blow === 'away') return { wait: ASK[0], lighter: false, stop: false }
    died = [...died.filter((time) => now - time < RECENT), now]
    return { wait: ASK[died.length - 1] ?? 0, lighter: blow === 'start' || died.length > 1, stop: died.length > MOST }
  }
}
