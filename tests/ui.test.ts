import assert from 'node:assert/strict'
import { test } from 'node:test'
import { overMax } from '../src/lib/kilo.ts'
import { howTo } from '../src/data/howto.ts'
import { isOutside } from '../src/lib/outside.ts'
import { drift, SKY, underAir } from '../src/trip/drift.ts'
import { sunk } from '../src/trip/sink.ts'

test('overMax: tells only while the control still stands at the most it can', () => {
  assert.equal(overMax(45, 30), true)
  assert.equal(overMax(45, 12), false) // turned back with the knob on the machine
  assert.equal(overMax(30, 30), false)
  assert.equal(overMax(null, 30), false)
})
test('isOutside: a tap on the edge of the dialog itself does not close it', () => {
  const box = { left: 10, top: 100, right: 350, bottom: 600 }
  assert.equal(isOutside(box, { clientX: 14, clientY: 104 }), false)
  assert.equal(isOutside(box, { clientX: 180, clientY: 60 }), true)
  assert.equal(isOutside(box, { clientX: 355, clientY: 300 }), true)
  // A key press on a button gives a click at 0, 0. That is no tap beside the dialog.
  assert.equal(isOutside(box, { clientX: 0, clientY: 0, detail: 0 }), false)
})
test('howTo: the light version does not ask to turn a knob that is only a picture', () => {
  assert.match(howTo('3d')[0].text, /kenop/)
  assert.doesNotMatch(howTo('light')[0].text, /kenop/)
  assert.deepEqual(howTo('light').map((s) => s.title), howTo('3d').map((s) => s.title))
})
test('sunk: a sheet stands still, goes down behind the menu before its place moves away, and stays down', () => {
  assert.equal(sunk(900, 400, 800), 0)
  assert.equal(sunk(0, 400, 800), 1)
  assert.equal(sunk(-300, 400, 800), 1)
  let last = 0
  for (let left = 500; left >= 0; left -= 10) { const now = sunk(left, 400, 800); assert.ok(now >= last); last = now }
})
test('sunk: a tall sheet does not use up the time to read it', () => {
  assert.equal(sunk(361, 700, 800), 0) // 45 percent of the screen is the longest way down
  assert.equal(sunk(100, 100, 800), 0) // a low sheet goes down as fast as the page moves
})
test('underAir: the how-to words are gone before the title of the shops shows in the sky', () => {
  assert.equal(underAir(0.72), 1)
  assert.ok(underAir(0.86) > 0 && underAir(0.86) < 1)
  assert.equal(underAir(SKY - 4), 0)
  assert.equal(underAir(1), 0)
})
test('sheets come in from the right one after the other and leave to the left', () => {
  for (const i of [0, 1, 2]) {
    const xs = Array.from({ length: 101 }, (_, k) => drift(k / 100, i, 3)).filter((d) => d.opacity > 0 && d.opacity < 1).map((d) => d.x)
    for (let k = 1; k < xs.length; k++) assert.ok(xs[k] <= xs[k - 1] + 1e-9)
  }
  assert.ok(drift(0.2, 1, 3).x > 0 && drift(0.55, 1, 3).x < 0)
})
