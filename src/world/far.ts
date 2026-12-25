// How far the eye sees: where the sea melts into the sky, and where Mount Agung has to stand so that it does not float above that line.

/** Between these distances from the eye the sea turns into sky. */
export const HAZE = [19, 50] as const
const step = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
/** How much of the sea still shows that far away: 1 all, 0 nothing. */
export const seaLeft = (dist: number) => (1 - step(HAZE[0], HAZE[1], dist)) ** 2

/** wide: half its width at the foot. deep: depth as part of the width. sunk: how deep the rim lies under water. */
export const AGUNG = { wide: 27, deep: 0.8, high: 10.5, sunk: 0.4 }
/** The foot is lost in mist from height a to b, and higher by `more` where the sea is already pale, between those distances. */
export const MIST = { a: -0.3, b: 0.3, more: 1.2, pale: [31, 37] } as const
/** How clear the mountain is at this height and distance: 0 only mist, 1 clear. */
export const agungClear = (h: number, dist: number) => step(MIST.a, MIST.b + MIST.more * step(MIST.pale[0], MIST.pale[1], dist), h)
/** Its height over the sea. r: 0 at the top, 1 at the rim, which lies under water. */
export const agungHeight = (r: number) => AGUNG.high * Math.exp(-r * 3.1) * (1 - r) ** 0.35 - AGUNG.sunk

/** Its place on the map, west to east, with the shops and with the clean shirt, and how much of its height is left there. Never right behind a buoy, the collar of the shirt or a title. */
export const agungFor = (aspect: number) => (aspect < 0.85 ? { shops: 12, end: 7, high: 1 } : aspect < 1.45 ? { shops: 4, end: -2, high: 1 } : { shops: 17, end: -2, high: 0.8 })

const REAL = -66, AWAY = 35
/**
 * Where to put it for an eye at this place. x: its place on the map.
 * The real one is so far behind that the sea at its foot has long turned into sky. This one is as big in the picture
 * and in the same direction, but near enough to stand in water that still shows. So it moves along with the eye.
 */
export function agungAt(eye: { x: number; z: number }, x: number): { x: number; z: number; size: number } {
  const size = AWAY / (eye.z - REAL)
  return { x: eye.x + (x - eye.x) * size, z: eye.z - AWAY, size }
}
