import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRig, CUTS, SEA_NEAR, seaShift, setAt } from '../src/world/rig.ts'
import { knobTurn } from '../src/lib/knob.ts'
import { createGuard, createSharpness } from '../src/lib/guard.ts'

const views = {
  phone: { aspect: 390 / 844, counter: { x: 0, y: 0.45, w: 1, h: 0.42 }, end: { x: 0, y: 0.45, w: 1, h: 0.5 } },
  small: { aspect: 360 / 640, counter: { x: 0, y: 0.7, w: 1, h: 0.28 }, end: { x: 0, y: 0.6, w: 1, h: 0.4 } },
  desk: { aspect: 16 / 9, counter: { x: -0.35, y: 0, w: 0.62, h: 1 }, end: { x: 0.35, y: 0, w: 0.62, h: 1 } },
}

test('the picture changes place only while water or foam covers the screen', () => {
  for (const view of Object.values(views)) {
    const rig = createRig(view)
    for (const cut of CUTS) for (const p of [cut - 0.004, cut, cut + 0.004]) {
      const s = rig.at(p)
      assert.ok(s.line >= 1.12 || s.veil >= 0.995, `open screen at ${p}: line ${s.line}, veil ${s.veil}`)
    }
  }
})
test('every section starts with a clear screen', () => {
  const rig = createRig(views.phone)
  for (const p of [0, 1, 2.1, 2.5, 3, 3.4, 4, 4.5, 5, 5.5, 6, 7]) {
    const s = rig.at(p)
    assert.ok(s.line <= -0.1 && s.veil <= 0.01, `covered at ${p}: line ${s.line}, veil ${s.veil}`)
  }
})
test('places: sea, drum, sea, under water, sea', () => {
  assert.deepEqual([0, 1.5, 2.1, 2.6, 3, 3.5, 4, 4.6, 5, 7].map(setAt), ['sea', 'sea', 'drum', 'drum', 'sea', 'sea', 'deep', 'deep', 'sea', 'sea'])
})
test('a jump gives the same shot as scrolling there', () => {
  const walked = createRig(views.desk)
  for (let p = 0; p <= 7; p += 0.05) walked.at(p)
  for (const p of [6.2, 3, 0.4, 5.5, 1.7]) {
    const a = { ...walked.at(p) }, b = { ...createRig(views.desk).at(p) }
    for (const k of Object.keys(a) as (keyof typeof a)[]) assert.ok(Math.abs(a[k] - b[k]) < 1e-6, `${k} at ${p}: ${a[k]} and ${b[k]}`)
  }
})
test('the sea reaches down to the lower edge of every screen in the last two scenes', () => {
  const tiny = { aspect: 320 / 480, counter: views.small.counter, end: { x: 0, y: 0.68, w: 1, h: 0.32 } }
  for (const [name, view] of Object.entries({ ...views, tiny })) {
    const rig = createRig(view)
    for (let p = 5; p <= 7; p += 0.05) {
      const { fov, py, pz, ly, lz, sy } = rig.at(p), down = Math.atan((py - ly) / (pz - lz)) + Math.atan(Math.tan((fov * Math.PI) / 360) * (1 + sy))
      // Water half a unit high, right under the lens.
      const nearest = pz - (py - 0.5) / Math.tan(down)
      assert.ok(nearest < SEA_NEAR + seaShift(pz) - 0.3, `${name} at ${p.toFixed(2)}: sees ${nearest.toFixed(1)}, sea ends at ${(SEA_NEAR + seaShift(pz)).toFixed(1)}`)
    }
  }
})
test('no value of the camera is ever NaN', () => {
  for (const view of Object.values(views)) { const rig = createRig(view); for (let p = 0; p <= 7; p += 0.03) for (const [k, v] of Object.entries(rig.at(p))) assert.ok(Number.isFinite(v), `${k} at ${p}`) }
})

test('knob: right and up add, left and down take away', () => {
  assert.ok(knobTurn({ x: 0, y: 0 }, { x: 10, y: 0 }) > 0)
  assert.ok(knobTurn({ x: 0, y: 0 }, { x: 0, y: -10 }) > 0)
  assert.ok(knobTurn({ x: 0, y: 0 }, { x: -10, y: 0 }) < 0)
})
test('knob: turning like a real knob, clockwise adds everywhere', () => {
  for (let a = 0; a < 6.28; a += 0.3) assert.ok(knobTurn({ x: Math.cos(a) * 30, y: Math.sin(a) * 30 }, { x: -Math.sin(a) * 6, y: Math.cos(a) * 6 }) > 0, `angle ${a}`)
})

const run = (guard: ReturnType<typeof createGuard>, fps: number, seconds: number) => {
  const out: string[] = []
  for (let i = 0; i < fps * seconds; i++) { const r = guard(1 / fps); if (r) out.push(r) }
  return out
}
test('guard: a device that needs longer than half a second for a picture gets the least of all, and soon', () => {
  const guard = createGuard()
  let time = 0, said: string | null = null
  while (time < 30 && said !== 'least') {
    said = guard(0.7)
    time += 0.7
  }
  assert.ok(time < 9, `after ${time.toFixed(1)} seconds`)
})
test('guard: a pause now and then is not slow', () => {
  const guard = createGuard(), said: unknown[] = []
  for (let i = 0; i < 3000; i++) said.push(guard(i % 200 < 2 ? 1.2 : 1 / 60))
  assert.deepEqual(said.filter(Boolean), [])
})
test('guard: a fast phone keeps full sharpness', () => assert.deepEqual(run(createGuard(), 60, 30), []))
test('guard: a slow phone gets less sharpness first, then the least of all, once', () => {
  const said = run(createGuard(), 15, 30)
  assert.equal(said[0], 'softer')
  assert.equal(said.at(-1), 'least')
  assert.equal(said.filter((s) => s === 'least').length, 1)
})
test('sharpness: the last resort goes under the usual least, stays there, and can get better again', () => {
  const sharpness = createSharpness(1.2, { most: 2.25, least: 1.2, worst: 70 })
  sharpness.rescue()
  const low = sharpness.now
  assert.ok(low < 1.2 && low >= 0.85, String(low))
  sharpness.softer()
  assert.equal(sharpness.now, low)
  sharpness.sharper()
  assert.ok(sharpness.now > low)
  sharpness.softer()
  assert.equal(sharpness.now, low)
})
test('guard: 30 frames a second is lowered, but not to the least', () => {
  const said = run(createGuard(), 30, 60)
  assert.ok(said.includes('softer') && !said.includes('least'))
})
test('guard: a phone that only ever shows 30 pictures a second is not made blurred again and again', () => {
  assert.equal(run(createGuard(), 30, 60).filter((s) => s === 'softer').length, 1)
})
test('guard: less sharpness goes on while it still helps', () => {
  const guard = createGuard(), said: string[] = []
  for (const fps of [20, 26, 32, 37, 45]) said.push(...run(guard, fps, 3))
  assert.ok(said.filter((s) => s === 'softer').length >= 3, said.join())
})
test('guard: when all is smooth it asks for a sharper picture, a few times', () => {
  let left = 2
  const guard = createGuard(() => left > 0), said: string[] = []
  for (let i = 0; i < 60 * 40; i++) { const r = guard(1 / 60); if (r) { said.push(r); left-- } }
  assert.deepEqual(said, ['sharper', 'sharper'])
})
test('guard: a sharper picture that costs smoothness is taken back at once and not tried again', () => {
  const guard = createGuard(() => true)
  assert.deepEqual(run(guard, 60, 3.2), ['sharper'])
  assert.deepEqual(run(guard, 46, 3.2), ['softer'])
  assert.deepEqual(run(guard, 60, 30), [])
})
test('guard: after it had to get softer it does not go up again', () => {
  const guard = createGuard(() => true)
  assert.ok(run(guard, 28, 3.2).includes('softer'))
  assert.ok(!run(guard, 60, 30).includes('sharper'))
})
test('guard: one long pause, like switching apps, does not count', () => {
  const guard = createGuard()
  run(guard, 60, 5)
  assert.equal(guard(8), null)
  assert.deepEqual(run(guard, 60, 10), [])
})
