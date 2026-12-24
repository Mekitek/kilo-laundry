// The shop cards hang on a rope like laundry.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MOST_TILT, createSwing, layDown, ropeLine } from '../src/lib/hang.ts'

const near = (a: number, b: number, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`)
const run = (swing: ReturnType<typeof createSwing>, seconds: number, fps: number, wind = 0) => {
  for (let i = 0; i < Math.round(seconds * fps); i++) swing.pass(1 / fps, wind)
}

test('a card that nobody touched hangs still, so its text is sharp', () => {
  const swing = createSwing()
  run(swing, 1, 60)
  assert.equal(swing.still, true)
  assert.deepEqual([swing.a, swing.s], [0, 0])
})
test('a push swings it to both sides and it comes to rest by itself', () => {
  const swing = createSwing()
  swing.push(-1.2, 0.2)
  let least = 0, most = 0
  for (let i = 0; i < 120; i++) {
    swing.pass(1 / 60, 0)
    least = Math.min(least, swing.a)
    most = Math.max(most, swing.a)
  }
  assert.ok(least < -0.1 && most > 0.04, `${least} ${most}`)
  run(swing, 6, 60)
  assert.equal(swing.still, true)
  assert.equal(swing.a, 0)
})
test('slow and fast screens swing alike', () => {
  const at = [24, 60, 99].map((fps) => {
    const swing = createSwing()
    swing.push(-1, 0.15)
    run(swing, 1, fps)
    return swing
  })
  for (const swing of at) {
    near(swing.a, at[0].a, 0.004)
    near(swing.s, at[0].s, 0.001)
  }
})
test('wild hands cannot turn it so far that nobody can read it', () => {
  const swing = createSwing()
  for (let i = 0; i < 300; i++) {
    swing.push(i % 60 < 30 ? 3 : -3, i % 40 < 20 ? 1 : -1)
    swing.pass(1 / 60, 0)
    assert.ok(Math.abs(swing.a) <= MOST_TILT.a + 1e-9 && Math.abs(swing.s) <= MOST_TILT.s + 1e-9)
  }
})
test('scrolling is a wind that leans it, and it swings back when the wind stops', () => {
  const swing = createSwing()
  run(swing, 2, 60, 0.15)
  assert.ok(swing.a > 0.1 && swing.a < 0.2, `${swing.a}`)
  assert.equal(swing.still, false)
  let least = 1
  for (let i = 0; i < 90; i++) {
    swing.pass(1 / 60, 0)
    least = Math.min(least, swing.a)
  }
  assert.ok(least < -0.02, `${least}`)
})
test('the glass lies exactly where the browser draws the card', () => {
  // Numbers of the browser for: transform-origin 200px 0, perspective(900px) rotateX(0.3rad) rotateZ(0.05rad), card at 40, 400.
  const turn = { x: 240, y: 400, a: 0.3, s: 0.05 }
  assert.deepEqual(layDown({ x: 240, y: 400, a: 0, s: 0 }, 60, 500), [60, 500])
  assert.deepEqual(layDown(turn, 240, 400), [240, 400])
  // The part nearer to the eye gets larger: it stands further away from the middle.
  const [low] = layDown(turn, 440, 700), [high] = layDown(turn, 440, 400)
  assert.ok(low - 240 > high - 240)
})
test('the rope goes through its pegs and hangs between them', () => {
  const line = ropeLine([[0, 100], [100, 100], [300, 60]], [10, 0], 4)
  assert.equal(line.length, 9)
  assert.deepEqual(line[0], [0, 100])
  assert.deepEqual(line[4], [100, 100])
  assert.deepEqual(line[8], [300, 60])
  near(line[2][1], 110)
  near(line[6][1], 80)
})
