// The bubble around the clean shirt at the end of the trip. A hand on it pushes the film in, makes waves and turns the shirt.
// A click pops it: the film tears where it was touched, the shirt spins while a new colour washes down over it, a new film
// closes from below, and the stamp comes down with the next word. src/world/film.ts and sets/sea.ts draw what is said here.

export type Direction = readonly [x: number, y: number, z: number]
/** Its size in the world. */
export const BIG = 1.78
/** On the stamp, one after the other. */
export const WORDS = ['BERSIH', 'WANGI', 'RAPI'] as const

/** Seconds from the click. The tear is quick first, then slower. */
export const TEAR = 0.5, TEAR_POWER = 1.6
const WASH = [0.16, 1.05], SPIN = [0.04, 1.6], CLOSE = [1.12, 1.82], STAMP = 1.9, LAND = 2.06
export const LIFE = 2.7
/** Angle of a hole that has taken the whole film: half a turn, and a little more because its edge is not even. */
export const ALL = Math.PI + 0.3
/** The shirt from top to bottom, as the water runs. */
const TOP = 1.4
const UP: Direction = [0, 1, 0], FRONT: Direction = [0, 0, 1]
/** How deep a hand presses the film in, as part of its size. */
export const DENT = 0.13
const STEP = 1 / 120

const part = (from: number, to: number, t: number) => Math.min(1, Math.max(0, (t - from) / (to - from)))
const smooth = (u: number) => u * u * (3 - 2 * u)
const unit = ([x, y, z]: Direction): Direction => {
  const length = Math.hypot(x, y, z)
  return length > 1e-6 ? [x / length, y / length, z / length] : FRONT
}
/** Goes to its aim and swings a little past it. */
export const createSpring = (stiff: number, damp: number) => ({
  at: 0, speed: 0,
  pass(aim: number, dt: number) {
    this.speed += ((aim - this.at) * stiff - this.speed * damp) * dt
    this.at += this.speed * dt
    if (Math.abs(this.speed) < 1e-4 && Math.abs(aim - this.at) < 1e-4) {
      this.at = aim
      this.speed = 0
    }
  },
})

export function createBubbleToy() {
  const yaw = createSpring(46, 6), pitch = createSpring(46, 6), dent = createSpring(150, 11), wobble = createSpring(90, 3.4), jump = createSpring(60, 7)
  let hand: Direction | null = null, touch: Direction = FRONT, tear: Direction = FRONT
  let stir = 0, phase = 0, age: number | null = null, count = 0, landed = false

  const step = (dt: number) => {
    const to = hand ?? touch, follow = hand && Math.abs(dent.at) < 0.004 ? 1 : 1 - Math.exp(-dt * 14)
    const next = unit([touch[0] + (to[0] - touch[0]) * follow, touch[1] + (to[1] - touch[1]) * follow, touch[2] + (to[2] - touch[2]) * follow])
    // Only the way of a hand that is already there makes waves.
    if (follow < 1) stir += Math.hypot(next[0] - touch[0], next[1] - touch[1], next[2] - touch[2]) * 1.5
    touch = next
    stir = Math.min(1, stir) * Math.exp(-dt * 1.5)
    phase += dt * 10
    const film = age === null
    dent.pass(hand && film ? DENT : 0, dt)
    yaw.pass(hand ? hand[0] * 0.85 : 0, dt)
    pitch.pass(hand ? -hand[1] * 0.5 : 0, dt)
    wobble.pass(0, dt)
    jump.pass(0, dt)
    if (age === null) return
    const before = age
    age += dt
    const passes = (moment: number) => before < moment && age! >= moment
    if (passes(CLOSE[1])) {
      wobble.speed += 0.95
      stir = Math.max(stir, 0.5)
      touch = UP
    }
    if (passes(LAND)) {
      // The stamp pushes the shirt back, and the film trembles from there.
      pitch.speed -= 2.2
      jump.speed -= 1.1
      wobble.speed -= 0.8
      stir = 1
      touch = hand ?? FRONT
      landed = true
    }
    if (age >= LIFE) age = null
  }

  return {
    get busy() { return age !== null },
    /** Where a hand is on the film, seen from its middle. null: nowhere. */
    aim(direction: Direction | null) {
      if (direction && !hand && age === null) wobble.speed += 0.55
      hand = direction && unit(direction)
    },
    /** Not while the last pop still runs. */
    pop(direction: Direction): boolean {
      if (age !== null) return false
      age = 0
      count++
      tear = unit(direction)
      jump.speed += 1.9
      return true
    },
    /** It trembles by itself, to show that it can be touched. */
    nudge() {
      if (age !== null || hand) return
      wobble.speed += 0.55
      stir = Math.max(stir, 0.55)
      touch = unit([0.5, -0.5, 0.7])
    },
    /** True once after the stamp has come down. */
    landed() {
      const was = landed
      landed = false
      return was
    },
    pass(dt: number) {
      for (let left = Math.min(dt, LIFE + 1); left > 1e-9; left -= STEP) step(Math.min(STEP, left))
    },
    get now() {
      const t = age ?? LIFE, on = age !== null, closing = t >= CLOSE[0], down = part(STAMP, LAND, t), stamped = !on || t >= STAMP
      return {
        /** Seconds since the click, for the drops. -1: none fly. */
        age: age ?? -1,
        touch, dent: dent.at, stir, phase, wobble: wobble.at,
        /** Angle of the hole in the film around axis. */
        axis: on && closing ? UP : tear,
        hole: !on ? 0 : closing ? ALL * (1 - smooth(part(CLOSE[0], CLOSE[1], t))) : ALL * (1 - (1 - part(0, TEAR, t)) ** TEAR_POWER),
        yaw: yaw.at, pitch: pitch.at, jump: jump.at,
        spin: on ? Math.PI * 2 * (1 - (1 - part(SPIN[0], SPIN[1], t)) ** 2.6) * (t < SPIN[1] ? 1 : 0) : 0,
        /** How wild the cloth flaps, 0 to 1. */
        flap: on ? smooth(part(0, 0.2, t)) * (1 - smooth(part(0.9, 1.9, t))) : 0,
        /** Height of the water that washes the shirt. Above it is the new colour, below it the old one with the old word. */
        wash: on ? TOP - 2 * TOP * part(WASH[0], WASH[1], t) : -9,
        colour: count % WORDS.length, colourOld: (count + WORDS.length - 1) % WORDS.length,
        word: (count + (stamped ? 0 : WORDS.length - 1)) % WORDS.length,
        inkOld: on && !stamped ? 1 : 0, inkNew: stamped ? (on ? smooth(part(0, 0.5, down)) : 1) : 0,
        /** Size of the stamp on its way down, 1 = on the cloth. */
        press: 1 + (on && stamped ? (1 - down * down) * 0.8 : 0),
      }
    },
  }
}
export type BubbleToy = ReturnType<typeof createBubbleToy>
export type BubbleShot = BubbleToy['now']
