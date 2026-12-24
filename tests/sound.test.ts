import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mixAt } from '../src/sound/mix.ts'
import { heaveAt } from '../src/sound/ambience.ts'
import { CUTS } from '../src/world/rig.ts'
import { waveAt } from '../src/world/sea.ts'

const all = Array.from({ length: 701 }, (_, i) => i / 100)

test('each place sounds like itself', () => {
  for (const p of [0, 0.8, 3, 3.4, 5, 6, 7]) assert.equal(mixAt(p).sea, 1, `sea at ${p}`)
  for (const p of [2.1, 2.5]) assert.equal(mixAt(p).drum, 1, `drum at ${p}`)
  for (const p of [4, 4.5]) assert.equal(mixAt(p).deep, 1, `under water at ${p}`)
})
test('the places share one loudness, so nothing gets louder or silent on the way', () => {
  for (const p of all) {
    const { sea, drum, deep } = mixAt(p)
    assert.ok(Math.abs(sea + drum + deep - 1) < 1e-9, `${p}: ${sea} ${drum} ${deep}`)
    for (const part of [sea, drum, deep]) assert.ok(part >= 0 && part <= 1)
  }
})
test('sound changes softly, and has changed over when the picture cuts to the next place', () => {
  for (let i = 1; i < all.length; i++) for (const k of ['sea', 'drum', 'deep', 'air', 'evening'] as const) assert.ok(Math.abs(mixAt(all[i])[k] - mixAt(all[i - 1])[k]) < 0.13, `${k} at ${all[i]}`)
  assert.ok(mixAt(CUTS[0]).drum > 0.5 && mixAt(CUTS[1]).drum < 0.5 && mixAt(CUTS[2]).deep > 0.5 && mixAt(CUTS[3]).deep < 0.5)
})
test('water over the ears takes the treble away', () => {
  for (const p of [0, 3.3, 5.5, 7]) assert.equal(mixAt(p).air, 1, `open air at ${p}`)
  for (const p of [1.84, 4, 4.5]) assert.ok(mixAt(p).air < 0.2, `under water at ${p}`)
})
test('evening comes with the sunset at the shops', () => {
  assert.equal(mixAt(3).evening, 0)
  assert.equal(mixAt(5.6).evening, 1)
})
test('the light version has waves too: they rise and fall inside the range', () => {
  const high = Array.from({ length: 600 }, (_, i) => heaveAt(i / 10))
  assert.ok(Math.max(...high) > 0.6 && Math.max(...high) <= 1.1 && Math.min(...high) < -0.3 && Math.min(...high) >= -1)
})
test('the 3D sea gives the sound the same range', () => {
  const high = Array.from({ length: 1200 }, (_, i) => waveAt(-1.75, 0.2, i / 10) * 2.4 - 0.2)
  assert.ok(Math.max(...high) > 0.5 && Math.max(...high) < 1.3 && Math.min(...high) < -0.4 && Math.min(...high) > -1.2, `${Math.min(...high)} ${Math.max(...high)}`)
})
