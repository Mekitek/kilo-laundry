import assert from 'node:assert/strict'
import { test } from 'node:test'
import { scaled, sharpFor, sharpLimits } from '../src/lib/guard.ts'
import { createRestarts, MOST_LIGHT, readLight, WAITS } from '../src/lib/restart.ts'

test('a world that stops while it runs is built again: once the same, then lighter each time', () => {
  const next = createRestarts()
  assert.deepEqual([0, 1000, 2000].map((now) => next('run', now).lighter), [false, true, true])
})
test('a world that dies while it is built was too much: the next one is lighter at once', () => {
  assert.equal(createRestarts()('start', 0).lighter, true)
})
test('the card comes when it dies again and again in a short time', () => {
  const next = createRestarts()
  assert.deepEqual([0, 1000, 2000, 3000].map((now) => next('start', now).stop), [false, false, false, true])
})
test('a phone that takes the graphics away now and then never gets the card', () => {
  const next = createRestarts()
  for (let minute = 0; minute < 30; minute++) assert.deepEqual([next('run', minute * 61_000)].map(({ stop, lighter }) => [stop, lighter]), [[false, false]], String(minute))
})
test('a page in the background loses its graphics as often as it likes, that says nothing about the phone', () => {
  const next = createRestarts()
  for (let i = 0; i < 20; i++) assert.deepEqual([next('away', i * 100)].map(({ stop, lighter }) => [stop, lighter]), [[false, false]])
  assert.equal(next('run', 2500).lighter, false)
})
test('a browser that gives no graphics for a moment is asked again for some seconds, with longer and longer waits', () => {
  const next = createRestarts(), waits: number[] = []
  let now = 0
  next('start', now)
  for (;;) {
    const { wait, stop, lighter } = next('refused', now)
    if (stop) break
    assert.equal(lighter, false, 'no world died here')
    assert.ok(wait > (waits.at(-1) ?? 0))
    waits.push(wait)
    now += wait
  }
  assert.ok(now > 5000 && now < 12_000, `${now}`)
})
test('behind the card the page goes on asking for longer than two minutes, and not for ever', () => {
  const all = WAITS.reduce((a, b) => a + b, 0)
  assert.ok(all > 150_000 && all < 600_000 && WAITS[0] <= 5000)
})

test('lighter means less to draw on a phone too, down to a quarter of the dots', () => {
  for (const dpr of [2, 2.625, 3]) {
    const most = Array.from({ length: MOST_LIGHT + 1 }, (_, light) => sharpLimits('phone', dpr, light).most)
    for (let i = 1; i < most.length; i++) assert.ok(most[i] < most[i - 1] * 0.8, String(most))
    assert.ok((most.at(-1)! / most[0]) ** 2 < 0.31)
    for (let light = 0; light <= MOST_LIGHT; light++) assert.ok(sharpLimits('phone', dpr, light).least <= most[light])
  }
})
test('what was kept from before is a step that exists, or none', () => {
  assert.deepEqual([null, '1', '2', '9', '-1', 'x', '1.5'].map(readLight), [0, 1, 2, 2, 0, 0, 0])
})
test('measured at fewer dots, counted for more: only what the dots cost grows', () => {
  // 4 ms that do not depend on the dots, 8 ms of dots at 1.5.
  const { full, half } = scaled({ full: 12, half: 6 }, 1.5, 3)
  assert.ok(Math.abs(full - 36) < 1e-9 && Math.abs(half - 12) < 1e-9, `${full} ${half}`)
  const limits = sharpLimits('phone', 3), same = { full: 12, half: 6 }
  assert.equal(sharpFor(scaled(same, 2, 2), limits), sharpFor(same, limits))
})
