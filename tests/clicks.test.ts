// The small sounds of the buttons: which one plays, and that sound is on from the first visit.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { CLICKS, clickFor, onsetOf, pitchFor, startsOn } from '../src/sound/clicks.ts'
import { insideFiles } from '../scripts/inside.ts'

/** A stand-in for an element: the selectors it fits, and its data. */
const thing = (fits: string[], dataset: Record<string, string> = {}) => ({ matches: (selector: string) => selector.split(', ').some((one) => fits.includes(one)), dataset }) as unknown as HTMLElement

test('sound is on from the first visit, until the visitor turned it off', () => {
  assert.equal(startsOn(null), true)
  assert.equal(startsOn('ya'), true)
  assert.equal(startsOn('tidak'), false)
})
test('every button has a drop: the yellow one a bigger one, the menu a lighter one', () => {
  assert.equal(clickFor(thing([])), 'tombol')
  assert.equal(clickFor(thing(['.t-kuning'])), 'utama')
  assert.equal(clickFor(thing(['.menu a'])), 'menu')
})
test('what a button says about itself counts first', () => {
  assert.equal(clickFor(thing(['.t-kuning'], { bunyi: 'buka' })), 'buka')
  assert.equal(clickFor(thing([], { bunyi: 'tutup' })), 'tutup')
})
test('a button that cannot be used stays silent', () => {
  assert.equal(clickFor(thing(['[aria-disabled="true"]'])), null)
})
test('a button that makes its own sound gets no second one', () => {
  assert.equal(clickFor(thing([], { bunyi: 'sendiri' })), null)
})
test('plus sounds a little higher than minus, others almost the same each time', () => {
  assert.ok(pitchFor('tambah', 0.5) > 1.05)
  assert.ok(pitchFor('kurang', 0.5) < 0.95)
  for (const chance of [0, 0.5, 1]) assert.ok(Math.abs(pitchFor(undefined, chance) - 1) <= 0.04)
})
test('the empty start that MP3 files have is skipped, the drop itself is not', () => {
  const rate = 44_100, samples = new Float32Array(rate / 10)
  for (let i = 2205; i < 3000; i++) samples[i] = Math.sin(i / 8) * 0.7
  const start = onsetOf(samples, rate)
  assert.ok(start > 0.04 && start <= 0.05, `${start}`)
  assert.equal(onsetOf(new Float32Array(100), rate), 0)
})
test('each sound is there, small, and inside the version that is one file', () => {
  for (const name of CLICKS) {
    const path = `bunyi/${name}.mp3`
    assert.ok(fs.statSync(new URL(`../public/${path}`, import.meta.url)).size < 8000, name)
    assert.ok(insideFiles().includes(path), name)
  }
})
