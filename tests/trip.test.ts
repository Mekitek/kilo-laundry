import assert from 'node:assert/strict'
import { test } from 'node:test'
import { knobLive, progressAt, scrollAt, spotAt } from '../src/trip/progress.ts'
import { readVisit } from '../src/state/visit.ts'
import { createStamp } from '../src/trip/stamp.ts'
import { SPOTS, shopPlace, standsAt } from '../src/trip/spots.ts'

const heights = [1000, 1500, 1500, 1200, 2000, 1800, 1000]
const tops = heights.map((_, i) => heights.slice(0, i).reduce((a, b) => a + b, 0))
const view = 800

test('trip starts at 0 and ends at 7', () => {
  assert.equal(progressAt(0, tops, heights, view), 0)
  assert.equal(progressAt(10000 - view, tops, heights, view), 7)
  assert.equal(progressAt(99999, tops, heights, view), 7)
  assert.equal(progressAt(-50, tops, heights, view), 0)
})
test('half way through a scene is half a step', () => {
  assert.equal(progressAt(tops[3] + 600, tops, heights, view), 3.5)
})
test('progress never goes back while scrolling down', () => {
  let last = -1
  for (let y = 0; y <= 9200; y += 37) { const p = progressAt(y, tops, heights, view); assert.ok(p >= last); last = p }
})
test('a place in the trip can be found again on a page of another size', () => {
  const low = heights.map((h) => h * 0.6), lowTops = tops.map((t) => t * 0.6)
  for (let p = 0; p <= 7; p += 0.13) {
    assert.ok(Math.abs(progressAt(scrollAt(p, tops, heights, view), tops, heights, view) - p) < 1e-9, `same page ${p}`)
    assert.ok(Math.abs(progressAt(scrollAt(p, lowTops, low, 480), lowTops, low, 480) - p) < 1e-9, `lower page ${p}`)
  }
  assert.equal(scrollAt(7, tops, heights, view), 10000 - view)
})
test('the foot of the page is a place too: somebody who left it comes back to it', () => {
  assert.equal(spotAt(5000, tops, heights, view), progressAt(5000, tops, heights, view))
  assert.equal(spotAt(9200, tops, heights, view), 7)
  assert.ok(spotAt(9600, tops, heights, view) > 7 && spotAt(9600, tops, heights, view) < 8)
  assert.ok(Math.abs(scrollAt(spotAt(9600, tops, heights, view), tops, heights, view) - 9600) < 1e-6)
  assert.deepEqual(readVisit('{"place":7.04}', []), { place: 7.04 })
})
test('a visit is remembered only when it makes sense', () => {
  assert.deepEqual(readVisit('{"place":3.3,"kilo":5.5,"shop":"tukad-pancoran"}', ['pulau-adi', 'tukad-pancoran']), { place: 3.3, kilo: 5.5, shop: 'tukad-pancoran' })
  for (const junk of [null, '', 'x', 'null', '[]', '{"place":"3"}', '{"place":9,"kilo":400,"shop":"other"}', '{"place":-1,"kilo":5.3}']) assert.deepEqual(readVisit(junk, ['pulau-adi']), {}, String(junk))
})
test('unmeasured sections do not give NaN', () => {
  assert.equal(progressAt(0, [0, 0, 0], [0, 0, 0], 800), 0)
})

test('the knob takes a finger only where the machine stands in front of the visitor', () => {
  for (const p of [3, 3.3, 3.6]) assert.equal(knobLive(p), true, String(p))
  for (const p of [0, 0.5, 1.8, 2.5, 4, 5, 5.5, 6.2, 7]) assert.equal(knobLive(p), false, String(p))
})

/** Rests at one place in the last scene for so many seconds. */
const rest = (stamp: ReturnType<typeof createStamp>, p: number, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 60) stamp.pass(p, 1 / 60)
  return stamp.now
}
test('the stamp is never left half way, wherever the visitor stops', () => {
  for (let p = 0; p <= 1; p += 0.01) {
    const { scale, opacity } = rest(createStamp(), p, 1)
    assert.ok(opacity === 0 || (opacity === 1 && scale === 1), `${p}: ${opacity} ${scale}`)
  }
  assert.equal(rest(createStamp(), 0.2, 1).opacity, 0)
  assert.equal(rest(createStamp(), 0.45, 1).opacity, 1)
})
test('the stamp comes down from above, and goes away again on the way back', () => {
  const stamp = createStamp(), early = rest(stamp, 0.5, 0.1)
  assert.ok(early.scale > 1.3 && early.opacity > 0 && early.opacity < 1)
  assert.equal(rest(stamp, 0.5, 1).scale, 1)
  assert.equal(rest(stamp, 0.1, 1).opacity, 0)
})
test('a finger that trembles at the edge does not make the stamp jump', () => {
  const stamp = createStamp()
  rest(stamp, 0.5, 1)
  for (let i = 0; i < 60; i++) stamp.pass(i % 2 ? 0.35 : 0.37, 1 / 60)
  assert.equal(stamp.now.opacity, 1)
})
test('the bubble bursts only when the first word is on the shirt, and soon after its button is there', () => {
  const stamp = createStamp()
  assert.equal(stamp.landed, false)
  for (let t = 0; t < 0.5; t += 1 / 60) {
    stamp.pass(SPOTS.gelembung[0] - 6, 1 / 60)
    if (stamp.landed) assert.deepEqual(stamp.now, { scale: 1, opacity: 1 })
  }
  assert.equal(stamp.landed, true)
})

test('on a phone the page goes to the shop that is asked for, where its card stands', () => {
  for (const i of [0, 1]) {
    const from = i ? 5 : 5.5, place = shopPlace(i, from, 412)!
    assert.equal(standsAt(place, SPOTS.toko[i]), 'ada')
    assert.equal(shopPlace(i, place, 412), null, 'it is there already')
    assert.equal(shopPlace(i, from, 1440), null, 'a wide window shows both')
  }
})
test('an answer that comes late does not pull anybody back to the shops', () => {
  for (const p of [0, 3.3, 4.5, 6.4, 7]) assert.equal(shopPlace(1, p, 412), null, String(p))
})
test('whether something was chosen is remembered too', () => {
  assert.equal(readVisit('{"kilo":5,"chosen":true}', []).chosen, true)
  assert.equal(readVisit('{"kilo":5,"chosen":"yes"}', []).chosen, undefined)
  assert.equal(readVisit('{"kilo":5}', []).chosen, undefined)
})
