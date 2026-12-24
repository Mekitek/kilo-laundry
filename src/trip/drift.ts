const ease = (from: number, to: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return u * u * (3 - 2 * u)
}
/** The panel scrolls away after this part of the scene, so all labels have passed by then. */
const PASS = 0.72

/** Place of label i of n while the services scene runs from 0 to 1. x: 1 = right, -1 = left. All come from the right and leave to the left, away from the title. */
export function drift(p: number, i: number, n: number) {
  const s = (p * n) / PASS - i
  const enter = i === 0 ? 1 : ease(-0.02, 0.2, s)
  const leave = i === n - 1 ? 0 : ease(0.82, 1.02, s)
  const side = i % 2 ? -1 : 1
  return {
    x: (1 - enter) * 0.9 - leave * 0.9,
    y: (1 - enter) * 0.7 - leave * 0.75 + Math.sin(s * 3.1 + i) * 0.03,
    turn: side * (0.16 + (1 - enter) - leave * 0.8) + Math.sin(s * 4 + i * 2) * 0.12,
    opacity: enter * (1 - leave),
  }
}

/** From here on the camera is out of the water and sees the bright sky over the shops. */
export const SKY = 4.9
/** How clearly the words under water show while their scene runs from 0 to 1. They are gone when the camera comes up. */
export const underAir = (p: number) => 1 - ease(0.8, SKY - 4 - 0.005, p)

/** The BERSIH stamp comes down on the shirt in the last scene. */
export function stampAt(p: number) {
  const down = Math.min(1, Math.max(0, (p - 0.34) / 0.2))
  return { scale: 1 + (1 - down * down) * 1.4, opacity: ease(0.34, 0.42, p) }
}
