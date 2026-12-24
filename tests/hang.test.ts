// The shop cards hang on a rope like laundry.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MOST_TILT, createSwing, createTies, gust, layDown, ropeLine, tieRopes } from '../src/lib/hang.ts'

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
  // Corners measured in the browser: card of 400 x 300 at 40, 400 with perspective(900px) rotateX(0.3rad) rotateZ(0.05rad) around the middle of its upper edge.
  const turn = { x: 240, y: 400, a: 0.3, s: 0.05 }
  for (const [x, y, seenX, seenY] of [[40, 400, 40.903, 390.482], [440, 400, 440.408, 409.581], [40, 700, 2.687, 705.773], [440, 700, 445.665, 729.267]]) {
    const [left, top] = layDown(turn, x, y)
    near(left, seenX, 0.02)
    near(top, seenY, 0.02)
  }
  assert.deepEqual(layDown({ x: 240, y: 400, a: 0, s: 0 }, 60, 500), [60, 500])
})
test('two pictures at the very same moment do not break the wind', () => {
  let wind = gust(0, 0.02, 1 / 60)
  assert.ok(wind < 0 && wind > -0.22, `${wind}`)
  for (const moved of [0, 0.1]) assert.equal(gust(wind, moved, 0), wind)
  for (let i = 0; i < 300; i++) wind = gust(wind, 0, 1 / 60)
  near(wind, 0, 1e-6)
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

const card = (shop: 0 | 1, left: number, right: number, top: number) => ({ shop, light: 1, pegs: [[left, top], [right, top]] as [number, number][] })
const rings: [number, number][] = [[610, 290], [820, 270]]
test('on a wide screen one rope goes from card to card through the rings of both buoys', () => {
  const [rope, ...more] = tieRopes([card(0, 96, 384, 410), card(1, 1056, 1344, 410)], rings, 1440)
  assert.equal(more.length, 0)
  assert.deepEqual(rope.points.slice(1, 7).map(([x]) => x), [96, 384, 610, 820, 1056, 1344])
  assert.ok(rope.points[0][0] < 0 && rope.points[7][0] > 1440)
  assert.equal(rope.sags.length, rope.points.length - 1)
})
test('with buoys right over the cards it stays under them, so that it does not cross their numbers', () => {
  const [rope, ...more] = tieRopes([card(0, 78, 330, 675), card(1, 670, 925, 675)], [[378, 378], [562, 354]], 1000)
  assert.equal(more.length, 0)
  assert.deepEqual(rope.points.slice(1, 5).map(([x]) => x), [78, 330, 670, 925])
  assert.equal(rope.points.length, 6)
  assert.equal(rope.sags.length, 5)
})
test('a card alone on a phone has a rope from edge to edge', () => {
  const [rope] = tieRopes([card(0, 63, 327, 530)], rings, 390)
  assert.ok(rope.points[0][0] < 0 && rope.points[3][0] > 390)
})
test('a card on the right half is tied to its own buoy, so that the rope does not cross the title', () => {
  const [first] = tieRopes([card(0, 492, 780, 112)], [[250, 155], [322, 145]], 844)
  assert.deepEqual(first.points[0].slice(0, 2), [250, 155])
  // It leaves the card at its corner, not across its words.
  assert.ok(first.points[1][0] < 440 && Math.abs(first.points[1][1] - 112) < 1)
  const [second] = tieRopes([card(1, 492, 780, 112)], [[250, 155], [322, 145]], 844)
  assert.deepEqual(second.points[0].slice(0, 2), [322, 145])
  // Its buoy is not in the picture: then the rope ends at the peg.
  const [alone] = tieRopes([card(1, 492, 780, 112)], [[250, 155], null], 844)
  assert.deepEqual(alone.points[0].slice(0, 2), [492, 112])
})
test('no card, no rope', () => assert.deepEqual(tieRopes([], rings, 1440), []))
test('the rope stays on its buoys while the cards fade after a jump, and finds them again later', () => {
  const ties = createTies(), here = [[500, 200], [600, 180]] as [number, number][], elsewhere = [null, null]
  assert.deepEqual(ties.at(true, () => here), here)
  ties.leave()
  assert.deepEqual(ties.at(true, () => elsewhere), here)
  assert.deepEqual(ties.at(true, () => elsewhere), here)
  ties.at(false, () => elsewhere)
  const moved = [[510, 210], [610, 190]] as [number, number][]
  assert.deepEqual(ties.at(true, () => moved), moved)
})
test('a jump to the shops ties the rope to the buoys that are there', () => {
  const ties = createTies(), there = [[500, 200], [600, 180]] as [number, number][]
  ties.leave()
  ties.at(false, () => [null, null])
  assert.deepEqual(ties.at(true, () => there), there)
})
