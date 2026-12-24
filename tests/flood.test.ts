// The water between two places: it climbs for a jump and falls for a step back.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FLOOD_SECONDS, createFlood, floodLine } from '../src/lib/flood.ts'

test('the water starts and ends outside of the screen, waves included', () => {
  for (const way of ['up', 'down'] as const) {
    const [from, to] = [floodLine(0, way), floodLine(1, way)]
    assert.ok(Math.min(from, to) < -0.1 && Math.max(from, to) > 1.1, way)
  }
  assert.ok(floodLine(1, 'up') > floodLine(0, 'up'))
  assert.ok(floodLine(1, 'down') < floodLine(0, 'down'))
})
test('it never turns round on the way', () => {
  for (let t = 0; t < 1; t += 0.05) {
    assert.ok(floodLine(t + 0.05, 'up') >= floodLine(t, 'up'))
    assert.ok(floodLine(t + 0.05, 'down') <= floodLine(t, 'down'))
  }
})
test('the page moves only after the old place was kept as a picture, and just once', () => {
  const flood = createFlood()
  let moved = 0
  flood.ask('up', () => moved++)
  assert.equal(flood.wanted, true)
  assert.equal(flood.now, null)
  assert.equal(moved, 0)
  flood.kept()
  assert.equal(moved, 1)
  assert.equal(flood.wanted, false)
  assert.deepEqual(flood.now, { way: 'up', at: 0 })
  flood.kept()
  assert.equal(moved, 1)
})
test('it runs for its time, whatever the speed of the screen, and is gone then', () => {
  for (const fps of [30, 60, 100]) {
    const flood = createFlood()
    flood.ask('down', () => {})
    flood.kept()
    let frames = 0
    while (flood.now && frames < 999) {
      flood.pass(1 / fps)
      frames++
    }
    assert.ok(Math.abs(frames / fps - FLOOD_SECONDS) <= 1 / fps + 1e-9, `${fps}`)
  }
})
test('a second wish while the first one waits: both are answered, the last way counts', () => {
  const flood = createFlood(), heard: string[] = []
  flood.ask('up', () => heard.push('first'))
  flood.ask('down', () => heard.push('second'))
  flood.kept()
  assert.deepEqual(heard, ['first', 'second'])
  assert.equal(flood.now?.way, 'down')
})
test('nobody draws in a hidden tab: the page moves without water', () => {
  const flood = createFlood()
  let moved = 0
  flood.ask('up', () => moved++)
  flood.skip()
  assert.equal(moved, 1)
  assert.equal(flood.now, null)
  assert.equal(flood.wanted, false)
})
