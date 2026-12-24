import assert from 'node:assert/strict'
import { test } from 'node:test'
import { overMax } from '../src/lib/kilo.ts'
import { howTo } from '../src/data/howto.ts'
import { isOutside } from '../src/lib/outside.ts'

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
