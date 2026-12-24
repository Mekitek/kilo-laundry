// The back button of the browser: every jump is one step, and going back leads to the same spot.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSteps, jumpNeeded } from '../src/trip/steps.ts'

/** A history like the one of a browser: a list of steps and where one stands in it. */
function browser(first: unknown = null) {
  const list: { state: unknown; url: string }[] = [{ state: first, url: '' }]
  let at = 0
  return {
    list,
    get state() { return list[at].state },
    pushState(state: unknown, _: string, url = '') { list.splice(++at, Infinity, { state: structuredClone(state), url }) },
    replaceState(state: unknown, _: string, url = list[at].url) { list[at] = { state: structuredClone(state), url } },
    go(by: number) {
      at += by
      return list[at].state
    },
  }
}

test('a jump is one step in the history, and its address names the place', () => {
  const history = browser(), steps = createSteps(history)
  steps.start(0)
  steps.jump('harga', 3, 0.1)
  steps.jump('cabang', 5, 3.2)
  assert.deepEqual(history.list.map((step) => step.url), ['', '#harga', '#cabang'])
})
test('back leads to the very spot from which somebody jumped, and the water falls', () => {
  const history = browser(), steps = createSteps(history)
  steps.start(0)
  steps.jump('harga', 3, 0.21)
  steps.jump('cabang', 5, 3.37)
  assert.deepEqual(steps.arrive(history.go(-1), 5.4), { place: 3.37, way: 'down' })
  assert.deepEqual(steps.arrive(history.go(-1), 3.3), { place: 0.21, way: 'down' })
})
test('forward leads to the spot that was left with back, and the water climbs', () => {
  const history = browser(), steps = createSteps(history)
  steps.start(0)
  steps.jump('cabang', 5, 0.1)
  steps.arrive(history.go(-1), 5.52)
  assert.deepEqual(steps.arrive(history.go(1), 0.3), { place: 5.52, way: 'up' })
  assert.deepEqual(steps.arrive(history.go(-1), 5.6), { place: 0.3, way: 'down' })
})
test('two steps back at once', () => {
  const history = browser(), steps = createSteps(history)
  steps.start(0.05)
  steps.jump('harga', 3, 0.15)
  steps.jump('layanan', 4, 3.1)
  assert.deepEqual(steps.arrive(history.go(-2), 4.2), { place: 0.15, way: 'down' })
  assert.deepEqual(steps.arrive(history.go(2), 0.2), { place: 4.2, way: 'up' })
})
test('a new jump after going back forgets the spots that can not be reached any more', () => {
  const history = browser(), steps = createSteps(history)
  steps.start(0)
  steps.jump('cabang', 5, 0)
  steps.arrive(history.go(-1), 5.6)
  steps.jump('harga', 3, 0.1)
  steps.arrive(history.go(-1), 3.4)
  steps.jump('layanan', 4, 0.2)
  steps.arrive(history.go(-1), 4.4)
  assert.equal(steps.arrive(history.go(1), 0.2)?.place, 4.4)
})
test('the last spot counts, not one from an earlier visit of the same step', () => {
  const history = browser(), steps = createSteps(history)
  steps.start(0)
  steps.jump('harga', 3, 0)
  steps.arrive(history.go(-1), 3.5)
  steps.arrive(history.go(1), 0)
  steps.jump('cabang', 5, 3.1)
  assert.equal(steps.arrive(history.go(-1), 5)?.place, 3.1)
  // The same with an address that was clicked.
  steps.arrive(history.go(1), 3.2)
  steps.arrive(history.go(-1), 5.6)
  history.pushState(null, '', '#layanan')
  steps.arrive(history.state, 3.25)
  steps.arrive(history.go(-1), 4)
  assert.equal(steps.arrive(history.go(1), 3.25)?.place, 4)
})
test('back closes a window over the page and stays on the page, also before the first jump', () => {
  const history = browser(), steps = createSteps(history)
  steps.start(0)
  steps.open(0.4)
  assert.equal(history.list.length, 2)
  assert.deepEqual(steps.arrive(history.go(-1), 0.4), { place: 0.4, way: 'down' })
  assert.equal(steps.close(), false) // the browser is back already
})
test('a window that was closed with its own button takes its step away again', () => {
  const history = browser(), steps = createSteps(history)
  steps.start(0)
  steps.jump('harga', 3, 0.15)
  steps.open(3.2)
  assert.equal(steps.close(), true)
  steps.arrive(history.go(-1), 3.2)
  assert.deepEqual(steps.arrive(history.go(-1), 3.2), { place: 0.15, way: 'down' })
})
test('the step of a window that was left with a link is used again', () => {
  const history = browser(), steps = createSteps(history)
  steps.start(0)
  steps.open(0.4)
  steps.open(3.3) // WhatsApp opened in between, and nobody went back
  assert.equal(history.list.length, 2)
  steps.jump('cabang', 5, 3.6)
  assert.deepEqual(history.list.map((step) => step.url), ['', '#cabang'])
  assert.deepEqual(steps.arrive(history.go(-1), 5.1), { place: 3.6, way: 'down' })
  assert.deepEqual(steps.arrive(history.go(1), 3.6), { place: 5.1, way: 'up' })
})
test('where the history can not be written, closing a window does not leave the page', () => {
  const no = () => { throw new Error('SecurityError') }
  const steps = createSteps({ state: null, pushState: no, replaceState: no })
  steps.start(0)
  steps.open(0)
  assert.equal(steps.close(), false)
})
test('the foot of the page is remembered', () => {
  const history = browser(), steps = createSteps(history)
  steps.start(0)
  steps.jump('harga', 3, 7.04)
  assert.deepEqual(steps.arrive(history.go(-1), 3), { place: 7.04, way: 'down' })
})
test('a page that was loaded again still knows which way is back', () => {
  const history = browser()
  let steps = createSteps(history)
  steps.start(0)
  steps.jump('harga', 3, 0.2)
  steps.jump('cabang', 5, 3.4)
  steps = createSteps(history)
  steps.start(5.5)
  assert.deepEqual(steps.arrive(history.go(-1), 5.5), { place: 3.4, way: 'down' })
})
test('an address with # that was typed or clicked is a step too, but the browser goes there by itself', () => {
  const history = browser(), steps = createSteps(history)
  steps.start(0)
  history.pushState(null, '', '#harga')
  assert.equal(steps.arrive(history.state, 0.2), null)
  assert.deepEqual(steps.arrive(history.go(-1), 3.1), { place: 0.2, way: 'down' })
  assert.deepEqual(steps.arrive(history.go(1), 0.2), { place: 3.1, way: 'up' })
})
test('notes of somebody else in the history are not read', () => {
  for (const junk of [undefined, 'x', 7, {}, { step: '1', place: 2 }, { step: 1 }, { step: 1, place: 99 }, { step: 1, place: NaN }]) {
    const history = browser(junk), steps = createSteps(history)
    steps.start(2.5)
    steps.jump('harga', 3, 2.5)
    assert.deepEqual(steps.arrive(history.go(-1), 3), { place: 2.5, way: 'down' }, JSON.stringify(junk))
  }
})
test('a browser that allows no notes in the history does not stop the jump', () => {
  const no = () => { throw new Error('SecurityError') }
  const steps = createSteps({ state: null, pushState: no, replaceState: no })
  assert.doesNotThrow(() => {
    steps.start(0)
    steps.jump('harga', 3, 0)
  })
})
test('a tap on the place where somebody stands is no jump', () => {
  assert.equal(jumpNeeded(3.3, 3), false)
  assert.equal(jumpNeeded(0, 0), false)
  assert.equal(jumpNeeded(0.2, 3), true)
  assert.equal(jumpNeeded(5.2, 4), true)
  assert.equal(jumpNeeded(5.7, 5), true) // the shops have left the screen there
})
