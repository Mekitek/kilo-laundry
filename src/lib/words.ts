// Water words. The name and the titles on the sea are drawn in the canvas (src/world/words.ts), so that the mouse can stir them.

export type Box = { x: number; y: number; w: number; h: number }
/** The way of the mouse or a finger since the last picture, in CSS pixels. drop: 1 for a tap. */
export type Stroke = { from: readonly [number, number]; to: readonly [number, number]; drop: number }

/** Letters need as many dots as the screen has, on phones at least 1.5. */
export const sharpEnough = (sharp: number, dpr: number) => sharp >= Math.min(dpr, 1.5) - 0.01
/** Who writes the words right now. A canvas that is too coarse for letters gets them only while they move. */
export const inCanvas = (sharp: number, dpr: number, stir: { awake: boolean }) => sharpEnough(sharp, dpr) || stir.awake

/** Seconds from the last touch until the words stand still again. */
export const HEALED = 2.4
/** The wave is computed in steps of this length, in seconds. */
const STEP = 1 / 120, MOST_STEPS = 6
/** How near to the words a hand has to be. */
const REACH = 70

export function createStir() {
  let last: [number, number] | null = null, now: [number, number] | null = null, drop = 0, left = 0, rest = 0
  const near = (boxes: readonly Box[], [x, y]: readonly [number, number]) => boxes.some((b) => x > b.x - REACH && x < b.x + b.w + REACH && y > b.y - REACH && y < b.y + b.h + REACH)
  return {
    move(x: number, y: number) {
      now = [x, y]
      last ??= now
    },
    /** The mouse has left, or the finger. */
    lift() {
      last = now = null
    },
    tap(x: number, y: number) {
      last = now = [x, y]
      drop = 1
    },
    /** What happened since the last picture. boxes: the words that are seen. */
    take(boxes: readonly Box[]): Stroke | null {
      if (!last || !now) return null
      const stroke = { from: last, to: now, drop }
      last = now
      drop = 0
      if (!stroke.drop && stroke.from[0] === stroke.to[0] && stroke.from[1] === stroke.to[1]) return null
      if (!near(boxes, stroke.from) && !near(boxes, stroke.to)) return null
      left = HEALED
      return stroke
    },
    get awake() { return left > 0 },
    /** 1 while a hand is there, then it fades out, so that the last tremble ends softly. */
    get strength() { return Math.min(1, left / 0.9) ** 1.5 },
    /** Lets time pass. Gives the steps that the wave has to go. */
    pass(dt: number): number {
      if (left <= 0) return 0
      left = Math.max(0, left - dt)
      rest += dt
      const steps = Math.floor(rest / STEP + 1e-6)
      rest -= steps * STEP
      return Math.min(MOST_STEPS, steps)
    },
  }
}

type Rect = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>
export type Run = { text: string; left: number; top: number; height: number }
/** Words with their places on the page, put together to lines: the letters keep the distances of the font. */
export function wordRuns(words: readonly (readonly [text: string, at: Rect])[]): Run[] {
  const runs: Run[] = []
  for (const [text, { left, top, width, height }] of words) {
    if (!width || !height) continue
    const run = runs.at(-1)
    if (run && Math.abs(run.top - top) < 1) run.text += ` ${text}`
    else runs.push({ text, left, top, height })
  }
  return runs
}
