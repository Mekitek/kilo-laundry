import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createGuard } from '../src/lib/guard.ts'
import { createPacer, flow, handFlow } from '../src/lib/pace.ts'

/** A screen with so many beats a second, and a page that needs `cost` ms for a picture. Gives the beats between drawn pictures. */
function show(hz: number, cost: (i: number) => number, seconds: number, pacer = createPacer(), from = 0) {
  const beat = 1000 / hz, drawn: number[] = []
  let k = Math.ceil(from / beat) + 1, i = 0
  while (k * beat < from + seconds * 1000) {
    const now = k * beat
    if (pacer.draw(now)) {
      drawn.push(k)
      k += Math.max(1, Math.ceil(cost(i++) / beat - 0.02))
    } else k++
  }
  return { gaps: drawn.slice(1).map((n, j) => n - drawn[j]), pacer, end: k * beat }
}
const uneven = (i: number) => [7, 12, 9, 14, 8, 11, 12][i % 7]
const late = (gaps: number[]) => gaps.slice(-120)
const share = (gaps: number[], n: number) => gaps.filter((g) => g === n).length / gaps.length

test('pacer: a fast page draws at every beat of the screen', () => {
  for (const hz of [60, 75, 100, 144]) assert.ok(show(hz, () => 5, 5).gaps.every((n) => n === 1), `${hz} Hz`)
})
test('pacer: a page that misses beats on a quick screen goes to every second beat, and stays even there', () => {
  for (const hz of [100, 120]) {
    const { gaps } = show(hz, uneven, 6)
    assert.ok(gaps.slice(0, 40).some((n) => n === 1) && gaps.slice(0, 40).some((n) => n === 2), 'first it was uneven')
    assert.deepEqual([...new Set(late(gaps))], [2], `${hz} Hz`)
  }
})
test('pacer: a 60 or 75 Hz screen never goes down to half by choice', () => {
  for (const hz of [60, 75]) assert.equal(show(hz, (i) => (i % 3 ? 11 : 20), 4).pacer.half, false, `${hz} Hz`)
})
test('pacer: half a second of trouble is not enough', () => {
  const { gaps } = show(100, (i) => (i > 10 && i < 24 && i % 2 ? 15 : 5), 4)
  assert.ok(share(gaps.slice(30), 1) === 1)
})
test('pacer: after a busy moment it comes back to every beat by itself', () => {
  for (const hz of [100, 120, 144]) {
    const busy = show(hz, uneven, 3)
    assert.ok(busy.pacer.half, 'it had slowed down')
    assert.ok(late(show(hz, () => 5, 12, busy.pacer, busy.end).gaps).every((n) => n === 1), `${hz} Hz`)
  }
})
test('pacer: where it always misses beats it tries more and more rarely', () => {
  const { gaps } = show(100, uneven, 90)
  assert.ok(share(gaps.slice(-1500), 2) > 0.97, `even: ${share(gaps.slice(-1500), 2)}`)
})
test('pacer: a new sharpness is a new start', () => {
  const first = show(100, uneven, 3)
  first.pacer.fresh()
  assert.ok(show(100, () => 5, 2, first.pacer, first.end).gaps.every((n) => n === 1))
})
test('pacer and guard: when more sharpness was too much and is taken back, all beats come back too', () => {
  const pacer = createPacer(), guard = createGuard(() => true), said: string[] = []
  let heavy = false, now = 0, last = 0, drawn = 0
  const end: number[] = []
  while (now < 20_000) {
    now += 10
    if (!pacer.draw(now)) continue
    const says = guard((now - last) / 1000)
    if (says) {
      said.push(says)
      heavy = says === 'sharper'
      pacer.fresh()
    }
    if (now > 12_000) end.push(now - last)
    last = now
    if (heavy && ++drawn % 3) now += 10
  }
  assert.deepEqual(said, ['sharper', 'softer'])
  assert.ok(end.every((g) => g === 10))
})
test('pacer: a screen that changes from 90 to 60 beats keeps every beat', () => {
  const pacer = createPacer(), gaps: number[] = []
  let now = 0, i = 0, drawn = 0
  while (now < 3000) if (pacer.draw(now += i++ % 3 ? 1000 / 90 : 2000 / 90)) drawn = now
  assert.ok(pacer.half)
  for (let k = 0; k < 120; k++) {
    now += 1000 / 60 + (k % 2 ? 0.2 : -0.2)
    if (pacer.draw(now)) {
      gaps.push(Math.round((now - drawn) / (1000 / 60)))
      drawn = now
    }
  }
  assert.ok(gaps.slice(2).every((n) => n === 1), gaps.join(' '))
})
test('pacer: one hiccup changes nothing', () => {
  const { gaps } = show(100, (i) => (i % 90 === 50 ? 60 : 6), 8)
  assert.ok(late(gaps).filter((n) => n === 1).length > 110)
})
test('pacer: in another place it tries every beat again, but not at once', () => {
  const first = show(100, uneven, 4)
  first.pacer.again(first.end)
  const soon = show(100, () => 5, 1, first.pacer, first.end)
  assert.ok(soon.gaps.every((n) => n === 2), 'just slowed down: stays')
  const later = show(100, () => 5, 6, first.pacer, soon.end)
  first.pacer.again(later.end)
  assert.ok(show(100, () => 5, 2, first.pacer, later.end).gaps.slice(2).every((n) => n === 1))
})
test('pacer: coming back from a hidden tab is no reason to slow down', () => {
  const first = show(100, () => 5, 3)
  assert.ok(show(100, () => 5, 3, first.pacer, first.end + 60_000).gaps.every((n) => n === 1))
})

test('flow: the sea is slow and heavy, for everybody, and slower when the system asks for calm', () => {
  assert.ok(flow('sea', false) <= 0.6 && flow('sea', true) <= 0.25)
  assert.ok(flow('sea', true) >= 0.15, 'but never frozen')
  assert.ok(flow('drum', false) > flow('sea', false))
  assert.equal(handFlow(false), 1, 'a splash is quick')
  assert.ok(handFlow(true) < 1 && handFlow(true) > flow('sea', true), 'calmer, but it still answers')
})
