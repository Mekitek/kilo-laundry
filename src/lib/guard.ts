import type { Level } from './level.ts'

const WINDOW = 1.5
/** Longer than this between two pictures is a pause. A few of them in a row are no pause: the device is that slow. */
const LONG = 0.5, PAUSES = 3
/** Below this nobody can use the page, so there is no time for small steps. */
const STUCK = 8
const MOST_STEPS = 4

/** Dots per CSS pixel that look sharp on every phone. The best 3D sites draw no more there. */
const SHARP = 1.55
/**
 * Fewer pictures a second than this, and the picture gets softer. A computer may drop some: the wheel hides it. On a phone the finger
 * lies on the page and every late picture shows, so there smooth comes before sharp. Until it would look blurred: then only real need counts.
 */
export const leastFps = (level: Level, dots: number) => (level === 'full' ? 38 : dots > SHARP ? 54 : 40)
/** Trying a sharper picture jolts twice when it fails. A phone that looks sharp already does not need it. */
export const mayRise = (level: Level, dots: number) => level === 'full' || dots < SHARP

/**
 * Watches the time between frames. Says "softer" when the picture has to get less sharp, and "least" once, when even that is too slow.
 * "sharper": all is smooth and canSharpen() says there is room. If that costs smoothness, "softer" takes it back and it stays there.
 * It also says "sharper" when the last step down has changed nothing: then the dots are not what is slow.
 */
export function createGuard(canSharpen: () => boolean = () => false, least: () => number = () => leastFps('full', 1)) {
  let time = 0, frames = 0, long = 0, slow = 0, crawling = 0, calm = 0, steps = 0, done = false, before = 0, tried = 0, settled = false
  return (dt: number): 'softer' | 'sharper' | 'least' | null => {
    long = dt > LONG ? long + 1 : 0
    if (done || (long && long < PAUSES)) return null
    time += dt
    frames++
    if (time < WINDOW) return null
    const fps = frames / time
    time = frames = 0
    if (tried) {
      const smooth = fps > tried * 0.88
      tried = 0
      if (!smooth) {
        settled = true
        return 'softer'
      }
    }
    calm = fps > 50 ? calm + 1 : 0
    if (calm >= 2 && !settled && canSharpen()) {
      calm = 0
      tried = fps
      return 'sharper'
    }
    slow = fps < least() ? slow + 1 : 0
    // The step has helped. What comes later is another matter.
    if (!slow) before = 0
    crawling = fps < 24 ? crawling + 1 : 0
    if ((steps === MOST_STEPS || fps < STUCK) && crawling >= 2) {
      done = true
      return 'least'
    }
    // Some phones show 30 pictures a second at most, others wait for their processor. Fewer dots only blur there.
    if (slow >= 2 && before && fps > 27 && fps < before * 1.08) {
      before = slow = 0
      steps = MOST_STEPS
      return 'sharper'
    }
    if (slow >= 2 && steps < MOST_STEPS) {
      before = fps
      settled = true
      slow = 0
      steps++
      return 'softer'
    }
    return null
  }
}

/** Milliseconds for one picture, and what its dots may take of them. */
const PICTURE = 14, CHIP = 9
/** Most dots per CSS pixel on a phone, and what is left of them after the world died there (src/lib/restart.ts). */
const PHONE_DOTS = [2.25, 1.5, 1.1]
/** Drawn dots per CSS pixel, and the longest time in milliseconds one picture may take at the least of them. chip: most time for the dots alone. */
export type Limits = { most: number; least: number; worst: number; chip?: number }
/**
 * On a computer the picture is as fine as the screen, or the effects get lighter: a stretched picture shows big pixels there.
 * On phones the dots are tiny, 1.5 already looks sharp. An old computer with the lighter pictures gets more dots instead.
 */
export const sharpLimits = (level: Level, dpr: number, light = 0): Limits => level === 'full'
  ? { most: Math.min(dpr, 2), least: Math.min(dpr, 1.25), worst: 32 }
  : { most: Math.min(Math.max(dpr, 1.5), PHONE_DOTS[light]), least: Math.min(PHONE_DOTS[light], Math.max(1, Math.min(dpr, 1.2))), worst: 70, chip: CHIP }

/** One step: about a third less to draw. */
const SOFTER = 0.82
/** The last resort, for devices that crawl: about half to draw. */
const RESCUE = 0.75
/** Dots per CSS pixel right now, and the steps the guard asks for. */
export function createSharpness(start: number, { most, least }: Limits) {
  let now = start, back = 0, floor = least
  return {
    get now() { return now },
    /** Can it get visibly sharper? */
    get room() { return now < most * 0.95 },
    get lowest() { return now <= floor },
    sharper() {
      back = now
      now = Math.min(most, now / SOFTER)
    },
    /** Takes the last step up back, or goes one down. */
    softer() {
      now = Math.max(floor, back || now * SOFTER)
      back = 0
    },
    /** Softer than it should be, but it moves. */
    rescue() {
      now = floor = least * RESCUE
      back = 0
    },
  }
}

/** What a picture costs at `most` dots per CSS pixel, measured at fewer. */
export function scaled({ full, half }: { full: number; half: number }, at: number, most: number) {
  const pixels = (full - half) / 0.75, rest = full - pixels, more = pixels * (most / at) ** 2
  return { full: rest + more, half: rest + more / 4 }
}
/**
 * How sharp to start. full and half = milliseconds for one picture at the most allowed sharpness and at half of it.
 * The difference tells what the pixels cost, the rest stays the same at any sharpness. Most of that rest is the processor, which
 * works beside the graphics chip: the pixels always get 9 ms. On phones never more: the browser puts the page together on the same
 * chip, and it gets slower when it is warm. null = too slow for this level.
 */
export function sharpFor({ full, half }: { full: number; half: number }, { most, least, worst, chip = Infinity }: Limits): number | null {
  const pixels = Math.max(0.01, (full - half) / 0.75), rest = Math.max(0, full - pixels)
  if (rest + pixels * (least / most) ** 2 > worst) return null
  return Math.min(most, Math.max(least, most * Math.sqrt(Math.min(chip, Math.max(CHIP, PICTURE - rest)) / pixels)))
}
/**
 * The sharpness to start with. pace: milliseconds for one picture at so many dots, and at half of them. Counted up from few dots it can come
 * out too well, when the memory of the chip gets short for example. So the answer is tried too: later a change would be a jolt in the scene.
 */
export async function findSharpness(pace: (dots: number, awake: boolean) => Promise<{ full: number; half: number }>, limits: Limits, at: number) {
  const look = async (dots: number, awake: boolean) => sharpFor(scaled(await pace(dots, awake), dots, limits.most), limits)
  const first = await look(at, false)
  return first && first > at * 1.05 ? Math.min(first, (await look(first, true)) ?? limits.least) : first
}
