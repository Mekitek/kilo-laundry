// The BERSIH stamp in the last scene. Scrolling only calls it: it falls and lifts by the clock, so nobody finds it half way when the page rests.
const ease = (from: number, to: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return u * u * (3 - 2 * u)
}
/** Places in the last scene, 0 to 1: from here it comes, and before here it goes. The shirt has come out of the sea by then (src/world/rig.ts). */
const COME = 0.36, GO = 0.3
/** Seconds for the way down and up. */
const FALL = 0.36, LIFT = 0.24

export function createStamp() {
  let down = 0, wanted = false
  return {
    /** p: place in the last scene. dt: real seconds. */
    pass(p: number, dt: number) {
      wanted = p >= (wanted ? GO : COME)
      down = wanted ? Math.min(1, down + dt / FALL) : Math.max(0, down - dt / LIFT)
    },
    get now() { return { scale: 1 + (1 - down * down) * 1.4, opacity: ease(0, 0.4, down) } },
    /** The first word is on the cloth: from here the bubble may burst. */
    get landed() { return down === 1 },
  }
}
