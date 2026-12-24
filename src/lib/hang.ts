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
