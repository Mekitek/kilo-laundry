// Cards that hang on a rope like laundry. Moved by src/ui/hang.ts.

/** Radians. a: the lower edge swings to the eye (+) or away (-). s: the card turns on the rope. */
export type Tilt = { a: number; s: number }
/** x, y: the middle of the upper edge on the page. */
export type Turn = Tilt & { x: number; y: number }
export const MOST_TILT: Tilt = { a: 0.36, s: 0.06 }
/** How far the eye is away, in CSS pixels. Also in src/world/glass.ts. */
export const EYE = 900

/** One swing back and forth takes 1 / BEATS seconds. */
const BEATS = 0.82, DAMPING = 0.2
const W = 2 * Math.PI * BEATS, SLOWER = DAMPING * W, WD = W * Math.sqrt(1 - DAMPING ** 2)
/** The exact path of a damped swing, so that it does not depend on the speed of the screen. */
const swung = (x: number, v: number, dt: number): [number, number] => {
  const fade = Math.exp(-SLOWER * dt), c = Math.cos(WD * dt), s = Math.sin(WD * dt), b = (v + SLOWER * x) / WD
  return [fade * (x * c + b * s), fade * (WD * (b * c - x * s) - SLOWER * (x * c + b * s))]
}

export function createSwing() {
  let a = 0, va = 0, s = 0, vs = 0, still = true
  return {
    get a() { return a },
    get s() { return s },
    get still() { return still },
    push(toEye: number, round: number) {
      va += toEye
      vs += round
      still = false
    },
    /** Lifts it up and lets it go. */
    drop(from: Tilt) {
      a = from.a
      s = from.s
      va = vs = 0
      still = false
    },
    /** wind: where it would hang in the wind, as an angle. */
    pass(dt: number, wind: number) {
      if (still && !wind) return
      still = false;
      [a, va] = swung(a - wind, va, dt)
      a += wind;
      [s, vs] = swung(s, vs, dt)
      if (Math.abs(a) > MOST_TILT.a) {
        a = Math.sign(a) * MOST_TILT.a
        va = 0
      }
      if (Math.abs(s) > MOST_TILT.s) {
        s = Math.sign(s) * MOST_TILT.s
        vs = 0
      }
      if (!wind && Math.abs(a) < 0.003 && Math.abs(va) < 0.015 && Math.abs(s) < 0.0006 && Math.abs(vs) < 0.003) {
        a = va = s = vs = 0
        still = true
      }
    },
  }
}

/** Scrolling is a wind for the cards. moved: how far the trip went in dt seconds. */
export function gust(wind: number, moved: number, dt: number) {
  if (!dt) return wind
  const goal = Math.max(-0.22, Math.min(0.22, (-moved / dt) * 0.42))
  return wind + (goal - wind) * (1 - Math.exp(-dt * 7))
}

/** Where a point of the page goes with a turned card: the same as perspective() rotateX() rotateZ() in CSS. */
export function layDown({ x, y, a, s }: Turn, px: number, py: number): [number, number] {
  const dx = px - x, dy = py - y, along = dx * Math.cos(s) - dy * Math.sin(s), down = dx * Math.sin(s) + dy * Math.cos(s), w = 1 - (down * Math.sin(a)) / EYE
  return [x + along / w, y + (down * Math.cos(a)) / w]
}

/** A rope through points. sags: how far it hangs in each part, in pixels. */
export function ropeLine(points: readonly (readonly number[])[], sags: readonly number[], parts = 12): number[][] {
  const line = [[...points[0]]]
  for (let i = 1; i < points.length; i++) for (let k = 1; k <= parts; k++) {
    const t = k / parts
    line.push(points[i].map((to, axis) => points[i - 1][axis] * (1 - t) + to * t + (axis === 1 ? 4 * sags[i - 1] * t * (1 - t) : 0)))
  }
  return line
}

/** A card that is seen, with its left and right peg on the page. light: how clear it is, 0 to 1. */
export type Held = { shop: number; light: number; pegs: [x: number, y: number][] }
type Spot = readonly [x: number, y: number]
/** Every point that holds the rope: x, y and how clear. sags: how far it hangs in between. */
export type Rope = { points: [x: number, y: number, light: number][]; sags: number[] }

/** Where the rope is tied. After a jump the cards fade over the old picture, and until they are gone the rope stays on the old buoys. */
export function createTies() {
  let rings: readonly (Spot | null)[] = [], leaving = false
  return {
    leave: () => void (leaving = true),
    /** seen: are there cards? look: where the rings are right now. */
    at(seen: boolean, look: () => readonly (Spot | null)[]) {
      if (!seen) leaving = false
      else if (!leaving) rings = look()
      return rings
    },
  }
}

/** Which way the rope goes. rings: where it can be tied on the buoys of shop 1 and 2, null when they are not in the picture. */
export function tieRopes(cards: readonly Held[], rings: readonly (Spot | null)[], width: number): Rope[] {
  if (!cards.length) return []
  const hold = ([x, y]: Spot, light: number): Rope['points'][number] => [x, y, light], edge = (x: number, { pegs, light }: Held) => hold([x, pegs[0][1] - width * 0.02 - 18], light)
  const pegs = (card: Held) => card.pegs.map((peg) => hold(peg, card.light)), right = width + 12
  if (cards.length > 1) {
    const [a, b] = cards, [ringA, ringB] = rings, light = Math.min(a.light, b.light)
    /** Not so steep that it hangs in front of the buoy. */
    const flat = (peg: Spot, ring: Spot) => Math.abs(ring[0] - peg[0]) > Math.abs(ring[1] - peg[1]) * 0.7
    const tied = ringA && ringB && flat(a.pegs[1], ringA) && flat(b.pegs[0], ringB) ? [hold(ringA, light), hold(ringB, light)] : []
    return [{ points: [edge(-12, a), ...pegs(a), ...tied, ...pegs(b), edge(right, b)], sags: [4, 3, ...(tied.length ? [26, 30, 26] : [16]), 3, 4] }]
  }
  const [card] = cards, ring = rings[card.shop]
  if (card.pegs[0][0] < width * 0.4) return [{ points: [edge(-12, card), ...pegs(card), edge(right, card)], sags: [5, 3, 5] }]
  // Along the upper edge to the corner first, and from there to the buoy.
  const [[x, y], [bx, by]] = card.pegs, corner: Spot = [x - (bx - x) * 0.2, y - (by - y) * 0.2]
  return [ring ? { points: [hold(ring, card.light), hold(corner, card.light), ...pegs(card), edge(right, card)], sags: [14, 0, 3, 5] } : { points: [...pegs(card), edge(right, card)], sags: [3, 5] }]
}
