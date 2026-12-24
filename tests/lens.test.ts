// Liquid glass: which pieces of the page bend the 3D picture behind them, and how.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { MOST_LENSES, isAway, lensOf, pageSize, stretchFor } from '../src/lib/lens.ts'

const box = (width: number, height: number) => ({ left: 10, top: 20, width, height })

test('a piece that is not seen is no lens', () => {
  assert.equal(lensOf('tetes', box(0, 0), 20, 1), null)
  assert.equal(lensOf('kartu', box(300, 200), 24, 0), null)
  assert.ok(lensOf('kartu', box(300, 200), 24, 0.5))
})
test('the bent edge fits into the round corner, or the picture would break along a line there', () => {
  for (const look of ['kartu', 'tetes'] as const) for (const [w, h, r] of [[300, 400, 24], [120, 48, 99], [44, 44, 99], [340, 60, 99], [500, 300, 8]]) {
    const lens = lensOf(look, box(w, h), r, 1)!
    assert.ok(lens.round <= Math.min(w, h) / 2, 'round')
    assert.ok(lens.rim <= lens.round, 'rim')
    assert.ok(lens.rim > 0)
  }
})
test('menu and buttons bend strongly and stay clear, cards are calm in the middle', () => {
  const card = lensOf('kartu', box(400, 300), 28, 1)!, drop = lensOf('tetes', box(160, 56), 99, 1)!
  assert.ok(drop.bend / drop.rim > card.bend / card.rim)
  assert.equal(drop.soft, 0)
  assert.equal(card.soft, 1)
})
test('words that have left are not measured any more, but only after they have faded', () => {
  assert.equal(isAway('ada', 9999), false)
  assert.equal(isAway(undefined, 9999), false)
  assert.equal(isAway('lewat', 100), false)
  assert.equal(isAway('lewat', 600), true)
  assert.equal(isAway('nanti', 600), true)
})
test('there is room for all glass of the fullest scene', () => assert.ok(MOST_LENSES >= 12))
test('the drop in the menu goes ahead with the side it moves to, the other side follows', () => {
  assert.equal(stretchFor(0, 90), 'kanan')
  assert.equal(stretchFor(90, 0), 'kiri')
  assert.equal(stretchFor(null, 90), undefined)
  assert.equal(stretchFor(90, 90), undefined)
})
test('the canvas is as wide as it is shown: the scroll bar of a desktop browser is not part of it, or all glass sits left of its frame', () => {
  assert.deepEqual(pageSize({ clientWidth: 1905, clientHeight: 948 }, { innerWidth: 1920, innerHeight: 948 }), { width: 1905, height: 948 })
  // Not on the page yet.
  assert.deepEqual(pageSize({ clientWidth: 0, clientHeight: 0 }, { innerWidth: 1920, innerHeight: 948 }), { width: 1920, height: 948 })
  // The stage has no other way to know the size of its picture.
  const stage = fs.readFileSync(new URL('../src/ui/Stage.tsx', import.meta.url), 'utf8')
  assert.match(stage, /\{ width, height \} = pageSize\(canvas, window\)/)
  assert.doesNotMatch(stage, /(width|height) = [^;\n]*inner(Width|Height)/)
})
