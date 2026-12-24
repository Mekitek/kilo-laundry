import assert from 'node:assert/strict'
import { test } from 'node:test'
import { seaHeight, seaUnder, swell } from '../src/world/sea.ts'
import { dropRing, moveTouch, stillWater } from '../src/world/touch.ts'

const eye = { x: 0.4, y: 3.4, z: 11 }
const towards = (x: number, y: number, z: number) => {
  const l = Math.hypot(x - eye.x, y - eye.y, z - eye.z)
  return { way: { x: (x - eye.x) / l, y: (y - eye.y) / l, z: (z - eye.z) / l }, l }
}

test('seaUnder: finds the water right under the mouse, on waves and in hollows', () => {
  stillWater()
  let seen = 0
  for (const height of [1, 0.45]) {
    swell.value = height
    for (let t = 0; t < 30; t += 3.1) for (let x = -7; x <= 7; x += 1.4) for (let z = -8; z <= 7; z += 1.5) {
      // A little below the surface: a line that only scrapes the top of a wave may pass it.
      const { way, l } = towards(x, seaHeight(x, z, t) - 0.03, z), hit = seaUnder(eye, way, t)
      assert.ok(hit, `nothing at ${x}, ${z}`)
      // On the line of sight, on the surface, and never behind the spot that was aimed at.
      const far = Math.hypot(hit.x - eye.x, hit.z - eye.z) / Math.hypot(way.x, way.z)
      assert.ok(Math.abs(eye.y + way.y * far - seaHeight(hit.x, hit.z, t)) < 0.01)
      assert.ok(Math.abs((hit.x - eye.x) * way.z - (hit.z - eye.z) * way.x) < 1e-6)
      assert.ok(far < l + 0.05)
      if (far > l - 0.4) seen++
    }
  }
  assert.ok(seen > 1000, `${seen} spots seen directly`)
  swell.value = 1
})
test('seaUnder: the sky is no water, and too far away does not count', () => {
  stillWater()
  assert.equal(seaUnder(eye, towards(0, 9, -10).way, 2), null)
  assert.equal(seaUnder(eye, towards(0, 0, -60).way, 2), null)
  assert.equal(seaUnder({ x: 0, y: -4, z: 0 }, { x: 0, y: -1, z: 0 }, 2), null, 'under water')
})
test('seaUnder: rings do not shake the place under a still mouse', () => {
  stillWater()
  const { way } = towards(1, 0, 2), before = seaUnder(eye, way, 5)
  dropRing(1, 2, 0.17)
  for (let i = 0; i < 30; i++) moveTouch(0.01)
  assert.deepEqual(seaUnder(eye, way, 5), before)
  stillWater()
})
