import assert from 'node:assert/strict'
import fs from 'node:fs'
import { mock, test } from 'node:test'
import { createLoader, waterAt } from '../src/loader/loader.ts'

function setup() {
  const water: Record<string, string> = {}
  const page = { dataset: {} as Record<string, string | undefined> }, app = { inert: false }
  const loader = createLoader({ page, app, water: { setProperty: (name: string, value: string) => void (water[name] = value) } })
  return { loader, page, app, height: () => Number(water['--f']) }
}

test('waterAt: starts low, never reaches the top before everything is ready', () => {
  assert.equal(waterAt(0), 0.2)
  assert.ok(waterAt(1) > 0.8 && waterAt(1) < 0.9)
  assert.ok(waterAt(0.5) > waterAt(0.4))
  assert.equal(waterAt(7), waterAt(1))
})
test('loader: the water only rises', () => {
  const { loader, height } = setup()
  loader.show()
  loader.part(0.6)
  const high = height()
  loader.part(0.3)
  assert.equal(height(), high)
})
test('loader: keeps the page behind it out of reach, and leaves completely', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  const { loader, page, app } = setup()
  loader.show()
  assert.deepEqual([page.dataset.muat, app.inert], ['', true])
  loader.done()
  assert.deepEqual([page.dataset.muat, app.inert], ['siap', false])
  mock.timers.tick(3000)
  assert.equal('muat' in page.dataset, false)
  mock.timers.reset()
})
test('loader: shown again while it leaves, it stays and starts from the bottom', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  const { loader, page, app, height } = setup()
  loader.show()
  loader.part(1)
  loader.done()
  mock.timers.tick(200)
  loader.show()
  mock.timers.tick(5000)
  assert.deepEqual([page.dataset.muat, app.inert, height()], ['', true, 0.2])
  mock.timers.reset()
})
test('loader: hide goes away without the dive, and does nothing when nothing is shown', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  const { loader, page, app } = setup()
  loader.hide()
  assert.equal('muat' in page.dataset, false)
  loader.show()
  loader.hide()
  assert.deepEqual([page.dataset.muat, app.inert], ['pergi', false])
  mock.timers.tick(1000)
  assert.equal('muat' in page.dataset, false)
  mock.timers.reset()
})
const css = fs.readFileSync(new URL('../src/loader/loader.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
test('loader style: moves only what keeps moving while the 3D starts', () => {
  const frames = [...css.matchAll(/@keyframes [\w-]+\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)].map((m) => m[1]).join(' ')
  const moved = new Set([...frames.matchAll(/([\w-]+)\s*:/g)].map((m) => m[1]))
  assert.ok(moved.size > 0)
  for (const name of moved) assert.ok(['transform', 'opacity', 'visibility'].includes(name), name)
  for (const [, list] of css.matchAll(/transition:([^;}]+)/g)) for (const one of list.split(/,(?![^(]*\))/)) assert.match(one.trim(), /^(transform|opacity|none)\b/)
})
test('loader style: nothing in it is slow to draw', () => {
  // Blur, glow and round gradients cost a slow phone more than a second before the first picture. They are baked into pictures (npm run door).
  for (const slow of ['radial-gradient', 'filter', 'text-shadow', 'box-shadow', 'mask', 'clip-path']) assert.ok(!css.includes(slow), slow)
})
test('loading screen: only the machine is seen, words are for screen readers or for when something goes wrong', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'), box = html.slice(html.indexOf('<div class="muat">'), html.indexOf('<div id="root">'))
  assert.ok(!/Mesin diisi air|Kilo Laundry/.test(box))
  const rule = (name: string) => new RegExp(`(?:^|[},])\\s*\\.${name}\\{([^}]*)\\}`).exec(css)?.[1] ?? ''
  assert.match(rule('m-baca'), /opacity:0/)
  assert.match(rule('m-tombol'), /visibility:hidden/)
  // Every word stands in one of these two.
  const words = box.replace(/<!--[\s\S]*?-->/g, '').replace(/<(p|button)[^>]*class="m-(?:baca|tombol)[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').trim()
  assert.equal(words, '')
})
test('loading screen: one button, to load again: at once when a file is lost, and after a long wait', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'), box = html.slice(html.indexOf('<div class="muat">'), html.indexOf('<div id="root">'))
  assert.equal(box.match(/<button/g)?.length, 1)
  assert.match(box, /onclick="location\.reload\(\)"/)
  const wait = Number(/\.m-ulang\{animation:m-ada 0s (\d+)s forwards\}/.exec(css)?.[1])
  assert.ok(wait >= 15 && wait <= 30, String(wait))
  assert.match(css, /\[data-muat=gagal\] \.m-ulang\{visibility:visible/)
  // While it leaves, nobody shall see it flash up.
  assert.match(css, /\[data-muat=siap\] \.m-ulang\{animation:none\}/)
})
test('loader: page, style and pictures belong together', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  const used = new Set([...css.matchAll(/\.(m-[\w-]+)/g)].map((m) => m[1])), there = new Set([...html.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(' ')).filter((c) => c.startsWith('m-')))
  assert.deepEqual([...used].sort(), [...there].sort())
  const pictures = [...css.matchAll(/url\(\.\/(muat\/[\w-]+\.webp)\)/g)].map((m) => m[1])
  assert.ok(pictures.length >= 5)
  const list = /pictures = \[([^\]]+)\]/.exec(html)?.[1] ?? ''
  for (const picture of pictures) {
    assert.ok(list.includes(picture.slice(5, -5).replace(/-(tegak|lebar)$/, '')), `${picture} is not waited for`)
  }
  const size = (names: string[]) => names.reduce((sum, name) => sum + fs.statSync(new URL(`../public/${name}`, import.meta.url)).size, 0)
  assert.ok(size(pictures.filter((name) => !name.includes('lebar'))) < 92000, 'too much for a phone')
  assert.ok(size(pictures.filter((name) => !name.includes('tegak'))) < 108000, 'too much for a desktop')
})
