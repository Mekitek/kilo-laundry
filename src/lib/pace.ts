/** Phones with a 120 or 144 Hz screen would draw twice as much for no visible gain, only heat. ms = time since the last drawn picture. */
export const skipFrame = (ms: number) => ms < 9.8

/** How fast time runs in the world. A big sea is slow: quick waves look nervous, and every late picture shows. */
export const flow = (place: 'sea' | 'drum' | 'deep', calm: boolean) => (place === 'sea' ? 0.55 : 1) * (calm ? 0.4 : 1)
/** How fast the splash of a click runs, and the hollow under the mouse. They answer a hand, so they stay quick. */
export const handFlow = (calm: boolean) => (calm ? 0.7 : 1)

const LOOK = 45, WAIT = 6000, LONGEST_WAIT = 60_000
/**
 * Keeps the pictures even. A screen with 100 beats a second and a page that is ready after 9 to 14 ms gives pictures after 1, 2, 1, 1, 3 beats:
 * many, but they stutter. Then every second beat is better: fewer pictures, all the same time apart.
 * After a while it tries every beat again, because the computer may only have been busy. If that fails, it waits twice as long for the next try.
 */
export function createPacer() {
  let last = 0, drawn = 0, beat = 0, half = false, since = 0, wait = WAIT, trying = false, bad = 0, gaps: number[] = []
  const full = () => {
    half = trying = false
    bad = 0
    gaps = []
  }
  return {
    get half() { return half },
    /** Called at every beat of the screen with its time in ms. Draw now? */
    draw(now: number) {
      if (half && now - since > wait) {
        full()
        trying = true
        wait = Math.min(LONGEST_WAIT, wait * 2)
      }
      // A little under one and a half: the screen may have become slower, and 90 to 60 Hz is just that much.
      if (half && now - drawn < beat * 1.4) return false
      drawn = now
      gaps.push(now - last)
      last = now
      if (half || gaps.length < LOOK) return true
      const sorted = [...gaps].sort((a, b) => a - b)
      beat = sorted[LOOK >> 4]
      // Half of 90 Hz is 45 pictures. Below that, uneven is still better than few.
      bad = beat < 11.6 && gaps.filter((g) => g > beat * 1.5).length > LOOK * 0.12 ? bad + 1 : 0
      gaps = []
      if (bad === 2 || (bad && trying)) {
        half = true
        since = now
      }
      trying = false
      return true
    },
    /** Another place may be easier to draw: tries every beat again, unless it has only just slowed down. */
    again(now: number) {
      wait = WAIT
      if (half && now - since > 4000) full()
    },
    /** The pictures have become sharper or softer: what was measured before does not count any more. */
    fresh() {
      wait = WAIT
      full()
    },
  }
}

/**
 * The time of the quickest run. A graphics chip sleeps until there is work, and its first pictures take up to seven times as long: what
 * counts is the time after it has woken up. So it works for a while, and stops when the times do not fall any more.
 * rest: a breath for the browser. awake: the chip has been working already.
 */
export async function settled(measure: () => number, rest: () => Promise<void> = async () => {}, awake = false): Promise<number> {
  let best = Infinity, all = 0, same = 0, breath = 0
  while (all < 1000 && (all < (awake ? 80 : 300) || same < 4)) {
    if (all - breath > 45) {
      breath = all
      await rest()
    }
    const ms = measure()
    all += ms
    same = ms < best * 0.93 ? 0 : same + 1
    best = Math.min(best, ms)
  }
  return best
}

const REST = 600, AT_LAST = 4000
/** When may the picture get a new size? That takes a moment, which nobody sees while the page stands still. All times in ms. */
export function createQuiet() {
  let moved = -Infinity, asked = 0
  return {
    /** The page moves. */
    move(now: number) { moved = now },
    ask(now: number) { asked = now },
    now: (now: number) => now - moved > REST || now - asked > AT_LAST,
  }
}

/** Shares out the heavy work: shadows in one picture, glass in the next. So all pictures take the same time. What is new comes at once. */
export function createTurns() {
  let odd = false, last: string | null = null, had = false
  return Object.assign((place: string, lenses: boolean) => {
    const fresh = place !== last
    odd = fresh || !odd
    const turn = { shadows: odd, glass: fresh || !odd || (lenses && !had) }
    last = place
    had = lenses
    return turn
  }, { fresh() { last = null } })
}
