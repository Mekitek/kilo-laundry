const ease = (from: number, to: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return u * u * (3 - 2 * u)
}
const between = (p: number, a: number, b: number, c: number, d: number) => ease(a, b, p) * (1 - ease(c, d, p))

/** What is heard at a place of the trip, 0 to 7. sea, drum and deep add up to 1. air 0 = ears under water. */
export function mixAt(p: number) {
  const drum = between(p, 1.66, 1.98, 2.68, 2.98), deep = between(p, 3.6, 3.98, 4.72, 5)
  // The water also runs over the lens on the way into the drum.
  const gulp = between(p, 1.62, 1.84, 1.86, 2.08)
  return { sea: 1 - drum - deep, drum, deep, air: Math.max(0, 1 - drum * 0.45 - deep * 0.94 - gulp * 0.6), evening: ease(4.95, 5.5, p) }
}
export type Mix = ReturnType<typeof mixAt>
