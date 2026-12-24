const ease = (from: number, to: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return u * u * (3 - 2 * u)
}
/** The first word is on the cloth: from here the bubble may burst. */
export const stamped = (p: number) => p >= 0.42
/** The BERSIH stamp comes down on the shirt in the last scene. */
export function stampAt(p: number) {
  const down = Math.min(1, Math.max(0, (p - 0.34) / 0.2))
  return { scale: 1 + (1 - down * down) * 1.4, opacity: ease(0.34, 0.42, p) }
}
