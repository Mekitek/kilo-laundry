// Water words: the name and the big titles lie on the water and can be stirred.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { HEALED, createStir, inCanvas, sharpEnough, wordRuns } from '../src/lib/words.ts'

const title = [{ x: 100, y: 50, w: 400, h: 120 }]

test('words are drawn in the canvas only where they stay sharp there', () => {
  assert.equal(sharpEnough(1, 1), true) // a plain desktop screen
  assert.equal(sharpEnough(2, 2), true)
  assert.equal(sharpEnough(2.25, 3), true) // a phone
  assert.equal(sharpEnough(1.2, 3), false) // a weak phone that draws a coarse picture
  assert.equal(sharpEnough(1.25, 2), false)
})
test('a weak phone writes its words itself and hands them to the canvas only while they are stirred', () => {
  const stir = createStir()
  assert.equal(inCanvas(1.2, 3, stir), false)
  assert.equal(inCanvas(2.25, 3, stir), true)
  stir.tap(300, 100)
  stir.take(title)
  assert.equal(inCanvas(1.2, 3, stir), true)
  stir.pass(HEALED + 0.1)
  assert.equal(inCanvas(1.2, 3, stir), false)
})
test('the mouse stirs only when it passes the words', () => {
  const stir = createStir()
  stir.move(700, 600)
  stir.move(720, 640)
  assert.equal(stir.take(title), null)
  assert.equal(stir.awake, false)
  stir.move(200, 100)
  stir.move(230, 104)
  assert.ok(stir.take(title))
  assert.equal(stir.awake, true)
})
test('one picture gets the whole way since the last one, so slow and fast screens stir alike', () => {
  const stir = createStir()
  stir.move(200, 100)
  stir.take(title)
  stir.move(210, 100)
  stir.move(240, 110)
  assert.deepEqual(stir.take(title), { from: [200, 100], to: [240, 110], drop: 0 })
  assert.equal(stir.take(title), null) // it stands still
})
test('a mouse that comes back somewhere else draws no line across the words', () => {
  const stir = createStir()
  stir.move(120, 60)
  stir.take(title)
  stir.lift()
  stir.move(480, 160)
  assert.equal(stir.take(title), null)
})
test('a tap drops into the words', () => {
  const stir = createStir()
  stir.tap(300, 100)
  assert.deepEqual(stir.take(title), { from: [300, 100], to: [300, 100], drop: 1 })
  stir.tap(300, 500)
  assert.equal(stir.take(title), null)
})
test('the words heal, then nothing is computed any more', () => {
  const stir = createStir()
  stir.tap(300, 100)
  stir.take(title)
  let last = 1
  for (let t = 0; t < HEALED - 0.05; t += 0.02) {
    assert.ok(stir.strength <= last && stir.awake)
    last = stir.strength
    stir.pass(0.02)
  }
  assert.ok(last < 0.06, `${last}`)
  stir.pass(0.1)
  assert.equal(stir.awake, false)
  assert.equal(stir.strength, 0)
})
test('the wave moves in even steps, whatever the speed of the screen', () => {
  for (const fps of [30, 60, 99]) {
    const stir = createStir()
    let steps = 0
    for (let i = 0; i < fps; i++) {
      stir.tap(300, 100)
      stir.take(title)
      steps += stir.pass(1 / fps)
    }
    assert.ok(Math.abs(steps - 120) <= 1, `${fps}: ${steps}`)
  }
  const stir = createStir()
  stir.tap(300, 100)
  stir.take(title)
  assert.ok(stir.pass(0.5) <= 6) // after a hole it does not try to catch up
})
test('a line that the browser breaks is drawn as two lines', () => {
  const rect = (left: number, top: number, width: number) => ({ left, top, width, height: 40 })
  assert.deepEqual(wordRuns([['Dua', rect(0, 0, 60)], ['cabang', rect(70, 0, 120)], ['di', rect(0, 44, 30)], ['Denpasar.', rect(40, 44, 160)]]), [
    { text: 'Dua cabang', left: 0, top: 0, height: 40 }, { text: 'di Denpasar.', left: 0, top: 44, height: 40 },
  ])
  assert.deepEqual(wordRuns([['x', rect(0, 0, 0)]]), [])
})
