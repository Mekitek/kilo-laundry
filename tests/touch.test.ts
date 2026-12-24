import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aimPush, dropRing, MOST_RINGS, moveTouch, push, rings, stillWater, touchHeight } from '../src/world/touch.ts'

const STEP = 0.01

test('dropRing: every ring runs to its end, however often the sea is touched after it', () => {
  stillWater()
  dropRing(0, 0, 0.17)
  const first = rings[0]
  let clicks = 1
  for (let t = STEP; t < 3.9; t += STEP) {
    moveTouch(STEP)
    if (Math.floor(t / 0.12) > Math.floor((t - STEP) / 0.12)) {
      dropRing(0.1, 0, 0.17)
      clicks++
    }
    assert.ok(rings.includes(first), `the first ring was gone after ${t.toFixed(2)} s and ${clicks} clicks`)
  }
  assert.ok(clicks > 30)
  for (let t = 0; t < 4.2; t += STEP) moveTouch(STEP)
  assert.equal(rings.length, 0, 'rings that are done make room')
})

test('touchHeight: the water never jumps, not with fast clicks, not when a ring ends', () => {
  stillWater()
  const spots = [[0, 0], [1, 0.4], [2.5, -1], [4, 3], [7, 0], [7.6, 0.2], [0, 8]], heights: number[][] = spots.map(() => [])
  for (let i = 0; i < 1200; i++) {
    if (i < 700 && i % 20 === 0) dropRing((i % 3) * 0.1, 0, 0.17)
    moveTouch(STEP)
    spots.forEach(([x, z], k) => heights[k].push(touchHeight(x, z, i * STEP)))
  }
  // A cut shows as a change of speed: compare each picture with the straight line through the two before it.
  for (const h of heights) for (let i = 2; i < h.length; i++) {
    const kink = Math.abs(h[i] - 2 * h[i - 1] + h[i - 2])
    assert.ok(kink < 0.012, `kink of ${kink.toFixed(4)} after ${(i * STEP).toFixed(2)} s`)
  }
  assert.equal(touchHeight(0, 0, 12), 0)
})

test('touchHeight: a ring has faded before it is taken away', () => {
  stillWater()
  dropRing(0, 0, 0.17)
  while (rings[0].age < 3.985) moveTouch(STEP)
  for (let x = 5; x < 10; x += 0.02) assert.ok(Math.abs(touchHeight(x, 0, 0)) < 0.0002, `${touchHeight(x, 0, 0)} at ${x}`)
  stillWater()
})

test('touchHeight: the hollow is round in the middle, without a point', () => {
  stillWater()
  aimPush(0, 0)
  for (let i = 0; i < 300; i++) moveTouch(STEP)
  for (let t = 0; t < 2; t += 0.1) {
    const kink = Math.abs(touchHeight(0.02, 0, t) - 2 * touchHeight(0, 0, t) + touchHeight(-0.02, 0, t)) / 0.02
    assert.ok(kink < 0.08, `the slope jumps by ${kink.toFixed(3)}`)
  }
  stillWater()
})

test('dropRing: clicks on water that already moves are weaker, but never nothing', () => {
  stillWater()
  dropRing(0, 0, 0.17)
  assert.equal(rings[0].strength, 0.17)
  for (let i = 0; i < 6; i++) {
    for (let k = 0; k < 15; k++) moveTouch(STEP)
    dropRing(0, 0, 0.17)
  }
  const last = rings.at(-1)!.strength
  assert.ok(last < 0.12 && last >= 0.17 * 0.5, `strength ${last}`)
  dropRing(6, 5, 0.17)
  assert.ok(rings.at(-1)!.strength > 0.165, 'water far away is still calm')
})

test('dropRing: a storm of clicks ends somewhere, and still no ring is cut', () => {
  stillWater()
  for (let i = 0; i < 500; i++) dropRing(i * 0.01, 0, 0.17)
  const before = [...rings]
  assert.equal(rings.length, MOST_RINGS)
  assert.ok(MOST_RINGS >= 40, 'ten clicks a second for a whole life of a ring')
  dropRing(1, 1, 0.17)
  assert.deepEqual(rings, before)
  stillWater()
})

test('aimPush: the hollow glides after the mouse and fades when it leaves', () => {
  stillWater()
  aimPush(2, 3)
  moveTouch(STEP)
  assert.deepEqual([push.x, push.y], [2, 3], 'it begins under the mouse, it does not fly in')
  assert.ok(push.z > 0 && push.z < 0.1, 'and it grows slowly')
  for (let i = 0; i < 200; i++) moveTouch(STEP)
  assert.ok(push.z > 0.95)
  aimPush(6, 3)
  let last = push.x, most = 0
  for (let i = 0; i < 200; i++) {
    moveTouch(STEP)
    most = Math.max(most, push.x - last)
    last = push.x
  }
  assert.ok(most < 0.3 && last > 5.9, `biggest step ${most}, ended at ${last}`)
  aimPush(null)
  for (let i = 0; i < 400; i++) moveTouch(STEP)
  assert.ok(push.z < 0.001)
  assert.ok(push.x > 5.9, 'it fades where it is')
})

test('moveTouch: the same way at 30 and at 100 pictures a second', () => {
  const run = (fps: number) => {
    stillWater()
    aimPush(0, 0)
    dropRing(0, 0, 0.17)
    moveTouch(1 / fps)
    aimPush(3, 0)
    for (let i = 1; i < fps; i++) moveTouch(1 / fps)
    return [push.x, push.z, rings[0].age]
  }
  run(30).forEach((v, i) => assert.ok(Math.abs(v - run(100)[i]) < 0.03, `value ${i}`))
  stillWater()
})
