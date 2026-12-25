import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AGUNG, agungAt, agungClear, agungFor, agungHeight, MIST, seaLeft } from '../src/world/far.ts'
import { buoysFor, createRig, SHIRT_END } from '../src/world/rig.ts'

const screens = {
  phone: { aspect: 412 / 880, counter: { x: 0, y: 0.45, w: 1, h: 0.42 }, end: { x: 0, y: 0.45, w: 1, h: 0.5 } },
  small: { aspect: 320 / 480, counter: { x: 0, y: 0.7, w: 1, h: 0.28 }, end: { x: 0, y: 0.68, w: 1, h: 0.32 } },
  side: { aspect: 844 / 390, counter: { x: -0.4, y: 0, w: 0.5, h: 1 }, end: { x: -0.4, y: 0, w: 0.5, h: 1 } },
  square: { aspect: 1020 / 927, counter: { x: -0.35, y: 0, w: 0.62, h: 1 }, end: { x: 0.35, y: 0, w: 0.62, h: 1 } },
  desk: { aspect: 16 / 9, counter: { x: -0.35, y: 0, w: 0.62, h: 1 }, end: { x: 0.35, y: 0, w: 0.62, h: 1 } },
}
/** Every shot in which the mountain can be seen, on every kind of screen. */
function* shots() {
  for (const [name, view] of Object.entries(screens)) {
    const rig = createRig(view)
    for (let p = 4.88; p <= 7; p += 0.04) {
      const { px, py, pz } = rig.at(p)
      for (const x of [agungFor(view.aspect).shops, agungFor(view.aspect).end]) yield { name: `${name} at ${p.toFixed(2)}`, p, eye: { x: px, y: py, z: pz }, aspect: view.aspect, map: x }
    }
  }
}
/** How far out from its middle it is higher than h. */
const outTo = (h: number) => Array.from({ length: 100 }, (_, i) => i / 100).findLast((r) => agungHeight(r) > h)!
/** So far it stands out of the water. */
const dry = outTo(0)

test('the sea is clear near by and gone far away', () => {
  assert.equal(seaLeft(10), 1)
  assert.equal(seaLeft(60), 0)
  assert.ok(seaLeft(30) > seaLeft(36) && seaLeft(36) > 0.1)
})
test('Mount Agung: steep on top, wide below, the rim under water', () => {
  assert.ok(agungHeight(0) > 10 && agungHeight(1) < 0)
  for (let r = 0.01; r <= 1; r += 0.01) assert.ok(agungHeight(r) < agungHeight(r - 0.01), `goes up again at ${r}`)
  assert.ok(dry > 0.7, `only ${dry} of it stands out of the water`)
  assert.ok(MIST.a >= -AGUNG.sunk, 'the rim is cut off before the mist has swallowed it')
})
test('it stands in water that can still be seen, all round, so there is no strip of sky under its foot', () => {
  for (const { name, eye, map } of shots()) {
    const at = agungAt(eye, map)
    let nearest = 99
    // The half of the foot that is turned to the eye, from one side to the other.
    for (let a = 0; a <= Math.PI + 0.01; a += Math.PI / 24) for (let r = 0.4; r < 1; r += 0.01) {
      const h = agungHeight(r), x = at.x + Math.cos(a) * r * AGUNG.wide * at.size, z = at.z + Math.sin(a) * r * AGUNG.wide * AGUNG.deep * at.size
      const dist = Math.hypot(x - eye.x, eye.y - h * at.size, z - eye.z)
      if (agungClear(h, dist) < 0.5) break
      nearest = Math.min(nearest, dist)
      // Low on the mountain, so the water stands right in front of it.
      if (h < 0.5) assert.ok(seaLeft(dist) > 0.16, `${name}: its foot shows ${dist.toFixed(1)} away, where only ${(seaLeft(dist) * 100).toFixed(0)}% of the sea is left`)
    }
    assert.ok(seaLeft(nearest) > 0.4, `${name}: the nearest foot is ${nearest.toFixed(1)} away, ${(seaLeft(nearest) * 100).toFixed(0)}% of the sea is left`)
  }
})
test('no strip of sky in a dip between two waves either: the mist begins under the calm sea', () => {
  assert.ok(agungClear(0, 28) > 0.4, `only ${agungClear(0, 28)} of it left at the height of the calm sea`)
})
test('it looks as big and stands in the same direction as the real one far behind', () => {
  for (const { name, eye, map } of shots()) {
    const { x, z, size } = agungAt(eye, map), away = eye.z - z, real = eye.z + 66
    assert.ok(Math.abs((x - eye.x) / away - (map - eye.x) / real) < 1e-9, `${name}: direction`)
    assert.ok(Math.abs(size / away - 1 / real) < 1e-9, `${name}: size`)
  }
})
test('it stays behind the buoys and the big bubble', () => {
  for (const { name, eye, aspect, map } of shots()) {
    const { z, size } = agungAt(eye, map), front = z + dry * AGUNG.wide * AGUNG.deep * size
    const last = Math.min(SHIRT_END.z - 2.2, ...buoysFor(aspect).map((b) => b.z - 1.2))
    assert.ok(front < last - 1.5, `${name}: its foot begins at ${front.toFixed(1)}, the last thing stands at ${last.toFixed(1)}`)
  }
})
test('its top stands free of the buoys', () => {
  for (const { name, p, eye, aspect, map } of shots()) {
    // A tall screen shows one shop at a time: here the second, where the trip stands still.
    if (p < (aspect < 0.85 ? 5.46 : 5) || p > 5.7 || map !== agungFor(aspect).shops) continue
    const at = agungAt(eye, map), top = (at.x - eye.x) / (eye.z - at.z)
    for (const b of buoysFor(aspect)) assert.ok(Math.abs(top - (b.x - eye.x) / (eye.z - b.z)) > (aspect < 0.85 ? 0.06 : 0.04), `${name}: the buoy at ${b.x} stands in front of it`)
  }
})
test('its top stands under the title of the last scene on a wide screen', () => {
  const { aspect } = screens.desk, rig = createRig(screens.desk), { end, high } = agungFor(aspect)
  for (let p = 6.2; p <= 6.8; p += 0.05) {
    const { px, py, pz, ly, lz, sy, fov } = rig.at(p), at = agungAt({ x: px, z: pz }, end)
    const top = agungHeight(0) * at.size * high, angle = Math.atan((top - py) / (pz - at.z)) + Math.atan((py - ly) / (pz - lz))
    const down = (1 - sy - Math.tan(angle) / Math.tan((fov * Math.PI) / 360)) / 2
    // The two lines end at 0.27 of the height of the window.
    assert.ok(down > 0.285, `at ${p.toFixed(2)}: its top is at ${down.toFixed(3)} of the height`)
  }
})
