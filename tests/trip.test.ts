import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decideMode } from '../src/state/decideMode.ts'
import { knobLive, progressAt, sceneAt, scrollAt } from '../src/trip/progress.ts'
import { readVisit } from '../src/state/visit.ts'
import { drift, stampAt } from '../src/trip/drift.ts'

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
test('a visit is remembered only when it makes sense', () => {
  assert.deepEqual(readVisit('{"place":3.3,"kilo":5.5,"shop":"tukad-pancoran"}', ['pulau-adi', 'tukad-pancoran']), { place: 3.3, kilo: 5.5, shop: 'tukad-pancoran' })
  for (const junk of [null, '', 'x', 'null', '[]', '{"place":"3"}', '{"place":9,"kilo":400,"shop":"other"}', '{"place":-1,"kilo":5.3}']) assert.deepEqual(readVisit(junk, ['pulau-adi']), {}, String(junk))
})
test('unmeasured sections do not give NaN', () => {
  assert.equal(progressAt(0, [0, 0, 0], [0, 0, 0], 800), 0)
})

test('light version: the dive has no height and never counts, so the hero stays the hero', () => {
  const light = [1000, 0, 1500, 1200, 2000, 1800, 1000]
  // A hidden section measures 0 at the top of the window, wherever the page is scrolled to.
  for (const hiddenTop of [0, 60, 400, 999]) {
    const at = light.map((_, i) => (i === 1 ? hiddenTop : light.slice(0, i).reduce((a, b) => a + b, 0)))
    assert.equal(progressAt(60, at, light, view), 0.06, `hidden top ${hiddenTop}`)
    assert.equal(progressAt(999, at, light, view), 0.999)
    assert.equal(progressAt(1750, at, light, view), 2.5)
  }
})
test('the knob takes a finger only where the machine stands in front of the visitor', () => {
  for (const p of [3, 3.3, 3.6]) assert.equal(knobLive(p), true, String(p))
  for (const p of [0, 0.5, 1.8, 2.5, 4, 5, 5.5, 6.2, 7]) assert.equal(knobLive(p), false, String(p))
})

const good = { saved: null, webgl2: true, reducedMotion: false, saveData: false, failed: false } as const
test('3D is the default on a phone that can do it', () => assert.equal(decideMode(good), '3d'))
test('light when the phone cannot do 3D, even if 3D was chosen before', () => {
  assert.equal(decideMode({ ...good, webgl2: false, saved: '3d' }), 'light')
  assert.equal(decideMode({ ...good, failed: true, saved: '3d' }), 'light')
})
test('light for reduced motion and data saver', () => {
  assert.equal(decideMode({ ...good, reducedMotion: true }), 'light')
  assert.equal(decideMode({ ...good, saveData: true }), 'light')
})
test('the choice of the visitor wins over reduced motion and data saver', () => {
  assert.equal(decideMode({ ...good, reducedMotion: true, saveData: true, saved: '3d' }), '3d')
  assert.equal(decideMode({ ...good, saved: 'light' }), 'light')
})

test('labels pass one at a time', () => {
  for (let p = 0; p <= 1.0001; p += 0.01) {
    const seen = [0, 1, 2].filter((i) => drift(p, i, 3).opacity > 0.5)
    assert.ok(seen.length <= 1, `${p}: ${seen}`)
  }
  for (const i of [0, 1, 2]) assert.ok(Math.max(...Array.from({ length: 101 }, (_, k) => drift(k / 100, i, 3).opacity)) === 1)
})
test('first label is there when the visitor jumps to the scene', () => {
  assert.equal(drift(0, 0, 3).opacity, 1)
  assert.equal(drift(0, 0, 1).opacity, 1)
})
test('stamp is not there early, lands flat and stays', () => {
  assert.equal(stampAt(0).opacity, 0)
  assert.deepEqual(stampAt(1), { scale: 1, opacity: 1 })
  assert.ok(stampAt(0.3).scale > 1)
})

test('switching between 3D and light stays at the scene the visitor sees', () => {
  assert.equal(sceneAt(0), 0)
  assert.equal(sceneAt(3.3), 3)
  assert.equal(sceneAt(3.95), 4)
  assert.equal(sceneAt(7), 6)
})
test('the dive has no place in the light version, so it becomes the drum', () => {
  assert.equal(sceneAt(1), 2)
  assert.equal(sceneAt(1.6), 2)
})
