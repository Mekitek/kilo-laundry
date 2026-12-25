// As smooth on a phone as the sites that win prizes: steady pictures come first, dots per pixel second.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createGuard, createSharpness, findSharpness, leastFps, mayRise, sharpFor, sharpLimits } from '../src/lib/guard.ts'
import { createQuiet, createTurns, settled } from '../src/lib/pace.ts'
import { placeWords, wakeWords } from '../src/trip/spots.ts'

/** A phone whose chip needs `chip` ms for a picture at 1.5 dots, on a 60 Hz screen. Lets it run and tells how it ends. */
function live(chip: number, seconds: number, start = 2.25, fixed = 0) {
  const limits = sharpLimits('phone', 2.625), sharpness = createSharpness(start, limits), said: string[] = []
  const guard = createGuard(() => sharpness.room, () => leastFps('phone', sharpness.now))
  let fps = 60
  for (let time = 0; time < seconds; time += 1 / fps) {
    fps = Math.min(60, 1000 / Math.max(fixed, chip * (sharpness.now / 1.5) ** 2))
    const says = guard(1 / fps)
    if (!says) continue
    said.push(says)
    sharpness[says === 'least' ? 'rescue' : says]()
  }
  return { fps, dots: sharpness.now, said }
}
test('guard: 45 pictures a second is not smooth on a phone, so it trades dots for pictures', () => {
  const { fps, dots } = live(10, 30)
  assert.ok(fps > 54 && dots >= 1.5, `${fps.toFixed(0)} at ${dots.toFixed(2)}`)
})
test('guard: a phone never ends between smooth and sharp: it is smooth, or it is at the least', () => {
  for (const chip of [4, 8, 12, 16, 20, 24]) {
    const { fps, dots } = live(chip, 40)
    assert.ok(fps >= 40 || dots <= 1.21, `${chip} ms: ${fps.toFixed(0)} at ${dots.toFixed(2)}`)
  }
})
test('guard: when fewer dots do not help, they come back and stay', () => {
  // The processor is what is slow here, or the phone saves its battery with 30 pictures a second.
  for (const fixed of [1000 / 44, 1000 / 30]) {
    const { dots, said } = live(4, 60, 2.25, fixed)
    assert.deepEqual(said, ['softer', 'sharper'], `${Math.round(1000 / fixed)} fps`)
    assert.ok(Math.abs(dots - 2.25) < 0.01, String(dots))
  }
})
test('guard: a heavier place later gets its own step, even if it runs like the first one did', () => {
  const guard = createGuard(undefined, () => 54), run = (fps: number, seconds: number) => Array.from({ length: fps * seconds }, () => guard(1 / fps)).filter(Boolean)
  assert.deepEqual(run(45, 3.2), ['softer'])
  assert.deepEqual(run(60, 10), [])
  assert.deepEqual(run(46, 4.6), ['softer'])
})
test('guard: a phone that looks sharp already is left alone: every new size is a jolt', () => {
  assert.equal(mayRise('phone', 1.7), false)
  assert.equal(mayRise('phone', 1.3), true)
  assert.equal(mayRise('full', 1.7), true)
})
test('guard: a computer keeps its dots at 45', () => {
  assert.equal(leastFps('full', 2), 38)
  const guard = createGuard(undefined, () => leastFps('full', 2))
  assert.ok(Array.from({ length: 45 * 30 }, () => guard(1 / 45)).every((says) => !says))
})

test('start sharpness: on a phone the dots never get more than 9 ms, the browser needs the chip too', () => {
  const limits = sharpLimits('phone', 2.625)
  for (const full of [14, 20, 30]) {
    const pixels = full - 1, dots = sharpFor({ full, half: 1 + pixels / 4 }, limits)!
    assert.ok(pixels * (dots / limits.most) ** 2 <= 9.01 || dots === limits.least, `${full} ms: ${dots}`)
  }
})

test('start sharpness: what looks good on paper is tried before anybody sees it', async () => {
  // This chip runs out of quick memory above 1.8 dots: much slower there than the dots alone would say.
  const limits = sharpLimits('phone', 2.625), tried: number[] = []
  const pace = async (dots: number) => {
    tried.push(dots)
    const of = (at: number) => 1 + (at > 1.8 ? 9 : 0) + 1.6 * at ** 2
    return { full: of(dots), half: of(dots / 2) }
  }
  const dots = (await findSharpness(pace, limits, 1.5))!
  assert.deepEqual(tried, [1.5, 2.25])
  assert.ok(dots < 1.8 && dots >= 1.2, String(dots))
})
test('start sharpness: one try is enough when nothing sharper comes out', async () => {
  let tries = 0
  const slow = async () => ({ full: (tries++, 12), half: 4 })
  assert.ok((await findSharpness(slow, sharpLimits('phone', 2.625), 1.5))! <= 1.5)
  assert.equal(tries, 1)
  assert.equal(await findSharpness(async () => ({ full: 400, half: 390 }), sharpLimits('phone', 2.625), 1.5), null)
})

test('settled: a sleeping chip is not taken for a slow one', async () => {
  // Chips save power until there is work. The first pictures here take seven times as long.
  let time = 0
  const wakes = () => {
    const ms = time < 180 ? 28 : time < 260 ? 11 : 4
    time += ms
    return ms
  }
  assert.equal(await settled(wakes), 4)
})
test('settled: ends soon on a quick phone and also on a very slow one, and lets single slow pictures pass', async () => {
  for (const [ms, longest] of [[2, 420], [40, 1000], [150, 1300]]) {
    let sum = 0, n = 0
    const got = await settled(() => {
      const now = n++ % 5 === 3 ? ms * 2 : ms
      sum += now
      return now
    })
    assert.equal(got, ms)
    assert.ok(sum <= longest, `${ms}: ${sum} ms`)
  }
})

test('quiet: a new size waits until the page stands still, but not for ever', () => {
  const quiet = createQuiet()
  quiet.move(1000)
  quiet.ask(1000)
  assert.equal(quiet.now(1100), false, 'somebody scrolls')
  quiet.move(1300)
  assert.equal(quiet.now(1700), false, 'the thumb only takes the next swipe')
  assert.equal(quiet.now(2000), true, 'the page rests')
  const busy = createQuiet()
  busy.move(0)
  busy.ask(0)
  let at = 0
  while (at < 20_000 && !busy.now(at)) busy.move((at += 16))
  assert.ok(at > 1500 && at < 6000, `after ${at} ms of scrolling`)
})

test('turns: shadows and glass are never made in the same picture, and each comes in every second one', () => {
  const turns = createTurns()
  turns('sea', true)
  const seen = Array.from({ length: 20 }, () => turns('sea', true))
  assert.ok(seen.every(({ shadows, glass }) => shadows !== glass))
  assert.equal(seen.filter(({ glass }) => glass).length, 10)
})
test('turns: what is new is made at once', () => {
  const turns = createTurns()
  assert.deepEqual(turns('sea', true), { shadows: true, glass: true }, 'the first picture')
  for (let i = 0; i < 5; i++) turns('sea', false)
  assert.equal(turns('sea', true).glass, true, 'glass comes in')
  for (const steps of [1, 2]) {
    for (let i = 0; i < steps; i++) turns('sea', true)
    const { shadows, glass } = turns(steps === 1 ? 'drum' : 'deep', true)
    assert.ok(shadows && glass, 'another place')
  }
  turns('deep', true)
  turns.fresh()
  assert.deepEqual(turns('deep', true), { shadows: true, glass: true }, 'another size')
})

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8').replace(/\/\*[^]*?\*\//g, '')
test('style: what words inherit does not fade on the box around them, or every word starts a new fade in every picture', () => {
  // The menu did: 119 fades instead of 5, for one change of colour.
  const fades = [...css.matchAll(/^([^{}@]+)\{([^{}]*)\}/gm)].filter(([, , rules]) => /transition:[^;]*\bcolor\b/.test(rules.replaceAll('background-color', '')))
  const names = fades.map(([, name]) => name.trim())
  assert.ok(names.length > 0 && !names.some((name) => /(^|\s)\.(menu|kaca|lembar|panggung)$/.test(name)), names.join(' / '))
})
test('style: the wait of a card is no matter for all that lies on it', () => {
  for (const name of ['--tunda', '--naik']) assert.match(css, new RegExp(`@property ${name} \\{[^}]*inherits: false`), name)
})

test('words: they can be pressed once the page rests, and no longer as soon as they leave', () => {
  // That change reaches everything on a card, so it must not fall into a swipe.
  const card = { dataset: { hadir: '3 3.5' } as DOMStringMap }, page = globalThis as unknown as { document?: unknown; innerWidth?: number }, before = page.document
  page.document = { querySelectorAll: () => [card] }
  page.innerWidth = 400
  try {
    placeWords(3.1)
    assert.equal(card.dataset.kini, 'ada')
    assert.equal('sentuh' in card.dataset, false)
    wakeWords()
    assert.equal(card.dataset.sentuh, '')
    placeWords(3.2)
    assert.equal(card.dataset.sentuh, '')
    placeWords(3.6)
    assert.equal('sentuh' in card.dataset, false)
    wakeWords()
    assert.equal('sentuh' in card.dataset, false)
  } finally {
    page.document = before
  }
  assert.match(css, /\[data-sentuh\] \{ pointer-events: auto/)
  assert.doesNotMatch(css, /\[data-kini='ada'\] \{[^}]*pointer-events/)
})
