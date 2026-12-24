// The camera and everything that changes with scrolling, as one paused GSAP timeline. Time = progress, 0 to 7.
import { gsap } from 'gsap'

/** Part of the screen that no text covers. x and y: its middle, -1 to 1. w and h: its size as part of the screen. */
export type Free = { x: number; y: number; w: number; h: number }
export type View = { aspect: number; counter: Free; end: Free }
export type Place = 'sea' | 'drum' | 'deep'

const start = {
  // free camera: where it stands and where it looks
  px: 0, py: 0, pz: 0, lx: 0, ly: 0, lz: 0,
  // camera that rides on the machine, same meaning. lock 1 = only this one counts
  mx: 0, my: 1.9, mz: 7, nx: 0, ny: 1.35, nz: 0.95, lock: 0,
  /** screen place of the thing it looks at, -1 to 1 */
  sx: 0, sy: 0,
  fov: 30, near: 0.5,
  // machine
  lean: 0, door: 0, lift: 0, calm: 0,
  // sea: height of the waves, how far shirt and basket have moved away, 0 morning to 1 sunset
  swell: 1, apart: 0, day: 0,
  /** shirt in its bubble: 0 under water, 1 above */
  rise: 0,
  // soft focus near and far, bubbles on the lens
  blurNear: 1, blurFar: 1, lens: 1,
  // cover: height of the water on the lens (0 bottom, 1 top), whole-screen cover, 0 water to 1 foam
  line: -0.2, veil: 0, tone: 0,
}
export type Shot = typeof start

export const CUTS = [1.86, 2.86, 3.87, 4.87]
export const setAt = (p: number): Place => (p < CUTS[0] ? 'sea' : p < CUTS[1] ? 'drum' : p < CUTS[2] ? 'sea' : p < CUTS[3] ? 'deep' : 'sea')
/** The hero toys leave the stage for good when the trip goes under water. */
export const actAt = (p: number): 'toys' | 'shops' => (p < 4.5 ? 'toys' : 'shops')

/** Where the sea ends in front of the visitor, and how much nearer it comes when the camera has to stand far back, as on small screens. */
export const SEA_NEAR = 13.4
export const seaShift = (cameraZ: number) => Math.max(0, cameraZ - 15)

export const SHIRT_END = { x: 17.6, z: 1 }
export const buoysFor = (aspect: number) => (aspect < 0.85 ? [{ x: -1.4, z: 2 }, { x: 4.6, z: 1 }] : aspect < 1.45 ? [{ x: -1.0, z: 0.5 }, { x: 4.6, z: -0.6 }] : [{ x: 0.4, z: 1.2 }, { x: 2.5, z: -1.9 }])
const FULL = 1.25, EMPTY = -0.2

export function createRig(view: View) {
  const { aspect } = view, tall = aspect < 0.85
  // Narrow screens get a wider lens, so that the three toys always fit.
  const fov = tall ? Math.min(62, (Math.atan(0.178 / aspect) * 360) / Math.PI) : aspect < 1.5 ? (Math.atan((Math.tan(Math.PI / 12) * 1.5) / aspect) * 360) / Math.PI : 30
  const T = Math.tan((fov * Math.PI) / 360)
  const fit = (w: number, h: number, free: Free) => Math.max(w / (2 * T * aspect * free.w), h / (2 * T * free.h))
  const counter = fit(2.75, 0.95, view.counter), end = fit(4.1, 4.1, view.end), door = fit(2.9, 4.5, { x: 0, y: 0, w: 1, h: 1 })
  const buoys = buoysFor(aspect)

  const s: Shot = { ...start, fov }
  Object.defineProperty(s, '_gsap', { writable: true, enumerable: false }) // where GSAP keeps its notes
  Object.assign(s, tall ? { px: 1.12, py: 5, pz: 16.1, lx: 1.12, ly: 0.35, sy: 0.13 } : { px: 1.2, py: 3.4, pz: 14.2, lx: 1.2, ly: 0.95, sy: 0.08 })
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } })
  const move = (from: number, to: number, vars: Partial<Shot>, ease = 'sine.inOut') => void tl.to(s, { ...vars, ease, duration: to - from }, from)
  const set = (at: number, vars: Partial<Shot>) => void tl.set(s, vars, at)

  // hero to the machine
  move(0, 0.34, { pz: s.pz - 0.5 }, 'none')
  move(0.32, 1, { lock: 1, sy: 0 }, 'power2.inOut')
  set(0, { mx: 0.4, my: 2.4, mz: door + 1.6, ny: 1.4 })
  move(0.32, 1.05, { mx: 0, my: 1.95, mz: 0.95 + door, ny: tall ? 1.4 : 1.72 })
  move(0.2, 0.9, { swell: 0.4, blurNear: 0, lens: 0 })
  move(0.4, 1, { calm: 1, apart: 1, lift: 0.4, blurFar: 0.7 })
  // dive: lean back first, swing forward, door open, in
  set(1.05, { near: 0.08 })
  move(1.04, 1.24, { lean: -0.15 }, 'power2.out')
  move(1.24, 1.4, { lean: 0.05 }, 'power2.in')
  move(1.4, 1.52, { lean: 0 })
  move(1.2, 1.56, { door: 1 }, 'back.out(1.1)')
  move(1.36, 1.9, { mz: 0.5, my: 1.2, ny: 1.13, nz: -0.4 }, 'power2.in')
  move(1.62, 1.82, { line: FULL }, 'power1.in')
  move(1.9, 2.07, { line: EMPTY }, 'power1.out')

  // out of the drum through foam, to the panel
  set(2.4, { tone: 1 })
  move(2.7, 2.83, { veil: 1 }, 'power1.in')
  set(2.85, { near: 0.5, door: 0, lean: 0, mx: -0.5, my: 3.1, mz: 0.95 + counter * 0.72, nx: 0, ny: 2.65, nz: 0.95, sx: view.counter.x, sy: view.counter.y, blurFar: 0.8 })
  move(2.85, 3.12, { mx: 0, my: 3.25, mz: 0.95 + counter }, 'power2.out')
  move(2.88, 2.99, { veil: 0 }, 'power1.out')
  set(3.3, { tone: 0 })

  // under water
  move(3.52, 3.86, { my: 1.6, ny: 1.9, mz: 0.95 + counter * 0.86 }, 'power1.in')
  move(3.62, 3.83, { line: FULL }, 'power1.in')
  set(3.85, { veil: 1 })
  set(3.88, { line: EMPTY })
  move(3.885, 3.99, { veil: 0 }, 'power1.out')

  // up again, two shops at sunset
  move(4.72, 4.83, { veil: 1 }, 'power1.in')
  set(4.845, { line: FULL })
  const [a, b] = buoys
  const near = tall ? 10.6 : 0
  // A phone on its side has all its words on the right. The buoys stand beside them, a little further away.
  const beside = !tall && view.end.x < -0.1
  set(4.86, tall
    ? { lock: 0, sx: 0.5, sy: 0.2, px: a.x + 0.4, py: 2.6, pz: a.z + near, lx: a.x, ly: 1.1, lz: a.z, swell: 0.62, calm: 0.5, apart: 0, lift: 0, day: 0.3, blurFar: 0.35, lens: 0.5 }
    : { lock: 0, sx: beside ? view.end.x + 0.2 : 0, sy: aspect < 1.45 ? 0.05 : -0.02, px: 1.2, py: 2.7, pz: beside ? 20 : 15.6, lx: 1.2, ly: 1.15, lz: 0, swell: 0.62, calm: 0.5, apart: 0, lift: 0, day: 0.3, blurFar: 0.35, lens: 0.5 })
  set(4.885, { veil: 0 })
  move(4.89, 4.995, { line: EMPTY }, 'power1.out')
  move(4.95, 5.5, { day: 1 })
  if (tall) move(5.16, 5.44, { px: b.x - 0.4, pz: b.z + near + 1.2 + Math.max(0, aspect - 0.53) * 15, lx: b.x, lz: b.z, sx: 0, sy: 0.3 })
  else move(5, 5.7, { px: 1.9, lx: 1.5 })

  // the clean shirt
  move(5.72, 6.12, { px: SHIRT_END.x - (tall ? 0 : 0.8), py: 2.7, pz: SHIRT_END.z + end, lx: SHIRT_END.x, ly: 2.2, lz: SHIRT_END.z, sx: view.end.x, sy: view.end.y, lens: 0.9 })
  move(5.95, 6.34, { rise: 1 }, 'back.out(1.3)')
  move(6.4, 7, { px: SHIRT_END.x + (tall ? 0.2 : 0.3) }, 'none')

  // Play through once, so that every step knows where it starts from.
  tl.time(tl.duration()).time(0)
  return {
    fov,
    at(p: number): Readonly<Shot> {
      tl.time(Math.min(tl.duration(), Math.max(0, p)))
      return s
    },
    dispose: () => void tl.kill(),
  }
}
export type Rig = ReturnType<typeof createRig>
