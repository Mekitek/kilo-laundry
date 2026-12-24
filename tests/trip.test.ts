import assert from 'node:assert/strict'
import { test } from 'node:test'
import { knobLive, progressAt, scrollAt, spotAt } from '../src/trip/progress.ts'
import { readVisit } from '../src/state/visit.ts'
import { stampAt, stamped } from '../src/trip/stamp.ts'
import { SPOTS } from '../src/trip/spots.ts'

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

test('stamp is not there early, lands flat and stays', () => {
  assert.equal(stampAt(0).opacity, 0)
  assert.deepEqual(stampAt(1), { scale: 1, opacity: 1 })
  assert.ok(stampAt(0.3).scale > 1)
})
test('the bubble bursts only when the first word is on the shirt, and always once its button is there', () => {
  for (let p = 0; p <= 1; p += 0.01) if (stamped(p)) assert.equal(stampAt(p).opacity, 1, String(p))
  assert.equal(stamped(0.2), false)
  assert.equal(stamped(SPOTS.gelembung[0] - 6), true)
})
