// How the page moves: one soft glide for the wheel, and words that stand still while the 3D moves behind them.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { glide, keyPixels, wheelPixels } from '../src/trip/glide.ts'
import { restOf, SPOTS, standsAt, stepSpot, darkBehind } from '../src/trip/spots.ts'
import { CUTS } from '../src/world/rig.ts'

/** Places of the page, one for each picture, after one click of the wheel. */
const run = (hz: number, pictures: number, from = { at: 0, speed: 0 }) => Array.from({ length: pictures }, () => (from = glide(from, 100, 1 / hz))).map((s) => s.at)

test('glide: one click of the wheel never jumps, it starts soft and ends soft', () => {
  const places = [0, ...run(60, 90)], steps = places.slice(1).map((y, i) => y - places[i])
  assert.ok(Math.max(...steps) < 9, `biggest step ${Math.max(...steps)} of 100`)
  assert.ok(steps[0] < 3, `first step ${steps[0]}`)
  const top = steps.indexOf(Math.max(...steps))
  for (let i = 1; i < steps.length; i++) assert.ok(i <= top ? steps[i] >= steps[i - 1] : steps[i] <= steps[i - 1] + 0.3, `step ${i}`)
})
test('glide: arrives, within half a second for the eye, and stays there', () => {
  const places = run(60, 90)
  assert.ok(places[29] > 96, `${places[29]} after half a second`)
  assert.equal(places[89], 100)
  assert.deepEqual(glide({ at: 100, speed: 0 }, 100, 0.016), { at: 100, speed: 0 })
})
test('glide: same way on a slow and a fast screen', () => {
  const slow = run(30, 9)[8], fast = run(120, 36)[35]
  assert.ok(Math.abs(slow - fast) < 0.01, `${slow} and ${fast}`)
})
test('glide: more clicks on the way make it faster without a jolt', () => {
  let s = { at: 0, speed: 0 }
  for (let i = 0; i < 6; i++) s = glide(s, 100, 1 / 60)
  const before = s.speed, next = glide(s, 200, 1 / 60)
  assert.ok(next.speed > before)
  assert.ok(next.at - s.at < 12, `${next.at - s.at}`)
})
test('wheelPixels: lines and pages become pixels, zooming and sideways are left to the browser', () => {
  const plain = { deltaX: 0, deltaY: 0, deltaMode: 0, ctrlKey: false, shiftKey: false }
  assert.equal(wheelPixels({ ...plain, deltaY: 100 }, 800), 100)
  assert.equal(wheelPixels({ ...plain, deltaY: 3, deltaMode: 1 }, 800), 100)
  assert.equal(wheelPixels({ ...plain, deltaY: -1, deltaMode: 2 }, 800), -720)
  assert.equal(wheelPixels({ ...plain, deltaY: 100, ctrlKey: true }, 800), 0)
  assert.equal(wheelPixels({ ...plain, deltaY: 100, shiftKey: true }, 800), 0)
  assert.equal(wheelPixels({ ...plain, deltaY: 10, deltaX: 40 }, 800), 0)
})
test('keyPixels: keys that scroll glide too, all others are left alone', () => {
  assert.equal(keyPixels('ArrowDown', false, 800), 100)
  assert.equal(keyPixels('PageUp', false, 800), -720)
  assert.equal(keyPixels(' ', false, 800), 720)
  assert.equal(keyPixels(' ', true, 800), -720)
  for (const key of ['a', 'Tab', 'Enter', 'Home', 'Escape']) assert.equal(keyPixels(key, false, 800), 0)
})

const scenes = [SPOTS.beranda, SPOTS.tabung, SPOTS.harga, SPOTS.layanan, SPOTS.cabang, SPOTS.selesai]
test('words: never two scenes at once, and the 3D has a moment for itself between them', () => {
  for (let i = 1; i < scenes.length; i++) assert.ok(scenes[i][0] - scenes[i - 1][1] >= 0.2, `scene ${i}: ${scenes[i - 1][1]} to ${scenes[i][0]}`)
})
test('words: a jump from the menu lands where they stand', () => {
  for (const [p, spot] of [[0, SPOTS.beranda], [2, SPOTS.tabung], [3, SPOTS.harga], [4, SPOTS.layanan], [5, SPOTS.cabang], [6, SPOTS.selesai], [7, SPOTS.selesai]] as const) assert.equal(standsAt(p, spot), 'ada', String(p))
})
test('words: gone before the 3D cuts to another place, so that they never stand on the wrong picture', () => {
  for (const cut of CUTS) for (const spot of scenes) assert.notEqual(standsAt(cut, spot), 'ada', `${cut}`)
})
test('words: before, there, over', () => {
  assert.equal(standsAt(2.9, SPOTS.harga), 'nanti')
  assert.equal(standsAt(3.2, SPOTS.harga), 'ada')
  assert.equal(standsAt(3.9, SPOTS.harga), 'lewat')
})
test('how-to: one step at a time, the first is there after a jump, and together they fill their scene', () => {
  const steps = [0, 1, 2].map((i) => stepSpot(i, 3))
  assert.equal(standsAt(4, steps[0]), 'ada')
  for (let p = SPOTS.layanan[0]; p < SPOTS.layanan[1]; p += 0.01) assert.equal(steps.filter((s) => standsAt(p, s) === 'ada').length, 1, p.toFixed(2))
})
test('phone: the two shops come one after the other', () => {
  const [a, b] = SPOTS.toko
  assert.ok(a[1] < b[0] && a[0] === SPOTS.cabang[0] && b[1] === SPOTS.cabang[1])
  assert.ok(a[1] - a[0] >= 0.25 && b[1] - b[0] >= 0.25, 'time to read')
})
test('restOf: the Tab key brings hidden words back, to a place where they stand', () => {
  for (const spot of [...scenes, ...SPOTS.toko, stepSpot(1, 3)]) {
    const p = restOf(spot)
    assert.ok(p >= 0 && p <= 7 && standsAt(p, spot) === 'ada', `${spot}: ${p}`)
  }
})

test('the menu has light words under water and over the foot of the page, dark ones elsewhere', () => {
  assert.equal(darkBehind(0, 5000, 760), false)
  assert.equal(darkBehind(4.3, 5000, 760), true)
  assert.equal(darkBehind(5, 5000, 760), false)
  assert.equal(darkBehind(7, 800, 760), false)
  assert.equal(darkBehind(7, 700, 760), true)
})
