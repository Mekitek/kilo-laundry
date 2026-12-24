// Water between two places of the page. The old place is kept as a picture and bends at the water line, the new one is there already.
import type { Way } from '../trip/steps.ts'

export const FLOOD_SECONDS = 1.15
/** The swell on the line is 0.052 high. */
const LOW = -0.11, HIGH = 1.11

/** Height of the water line after t, 0 to 1. 0 = lower edge of the screen, 1 = upper edge. */
export function floodLine(t: number, way: Way): number {
  const rise = (1 - Math.cos(Math.PI * t)) / 2
  return LOW + (HIGH - LOW) * (way === 'up' ? rise : 1 - rise)
}

/** Who asks for water, and how far it has come. */
export function createFlood() {
  let asked: Way | null = null, answers: (() => void)[] = [], now: { way: Way; at: number } | null = null
  const answer = () => {
    const all = answers
    asked = null
    answers = []
    for (const go of all) go()
  }
  return {
    /** The next picture has to be kept. */
    get wanted() { return asked !== null },
    get now() { return now },
    /** go: moves the page, as soon as the old place is kept. */
    ask(way: Way, go: () => void) {
      asked = way
      answers.push(go)
    },
    kept() {
      if (!asked) return
      now = { way: asked, at: 0 }
      answer()
    },
    /** No picture will come. */
    skip: answer,
    pass(dt: number) {
      if (now && (now.at += dt / FLOOD_SECONDS) > 1 - 1e-9) now = null
    },
  }
}
