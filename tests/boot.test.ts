// The small script in index.html runs before the app: it shows the loading screen and asks for the same files as the app will.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'
import { openApp } from '../src/loader/open.ts'
import { startLevel } from '../src/lib/level.ts'

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const script = /<script data-awal>([\s\S]*?)<\/script>/.exec(html)?.[1] ?? ''

type Device = { saved: string | null; calm: boolean; saveData: boolean; coarse: boolean; width: number; cores: number; locked?: boolean; lost?: boolean }
function boot(d: Device) {
  const links: { rel: string; href: string }[] = [], root = { dataset: {} as Record<string, string> }
  const outside: { pintu?: Promise<void> } = {}, frames: (() => void)[] = []
  let failed: (event: { target: unknown }) => void = () => {}
  vm.runInNewContext(script, {
    localStorage: { getItem() { if (d.locked) throw new Error('no storage'); return d.saved } },
    matchMedia: (query: string) => ({ matches: query.includes('coarse') ? d.coarse : d.calm }),
    navigator: { connection: { saveData: d.saveData }, hardwareConcurrency: d.cores }, innerWidth: d.width, Image: class { src = ''; decode = () => d.lost ? Promise.reject(new Error('lost')) : Promise.resolve() },
    window: outside, requestAnimationFrame: (next: () => void) => void frames.push(next),
    addEventListener: (_name: string, listener: typeof failed) => void (failed = listener),
    document: { documentElement: root, head: { append: (link: { rel: string; href: string }) => links.push(link) }, createElement: () => ({}) },
  })
  return { loader: 'muat' in root.dataset, files: links.map((l) => l.href), page: root.dataset, failed, outside, frames }
}
const all: Device[] = [null, 'light'].flatMap((saved) => [true, false].flatMap((calm) => [true, false].flatMap((saveData) => [[true, 390, 8], [false, 1440, 12], [false, 1440, 4], [false, 800, 12]].map(([coarse, width, cores]) => ({ saved, calm, saveData, coarse, width, cores }) as Device))))

test('start script: every visit opens in 3D, also with a calm wish, a data saver or an old choice of the light version', () => {
  assert.ok(script.length > 50, 'no start script')
  for (const d of [...all, { ...all[0], locked: true }]) assert.equal(boot(d).loader, true, JSON.stringify(d))
})
test('start script: loads the shapes that the app will ask for', () => {
  for (const d of all) {
    const shapes = boot(d).files.filter((f) => f.endsWith('.kl'))
    assert.deepEqual(shapes, [startLevel({ coarse: d.coarse, width: d.width, cores: d.cores }) === 'phone' ? './models-hp.kl' : './models.kl'], JSON.stringify(d))
  }
})
test('the light version is gone: no page, style or script speaks of it', () => {
  const here = new URL('../', import.meta.url), files = fs.readdirSync(new URL('src/', here), { recursive: true, encoding: 'utf8' }).filter((name) => /\.(tsx?|css)$/.test(name)).map((name) => `src/${name.replaceAll('\\', '/')}`)
  assert.ok(files.length > 50)
  for (const name of ['index.html', ...files]) assert.doesNotMatch(fs.readFileSync(new URL(name, here), 'utf8'), /versi ringan|light version|data-mode|stills\//i, name)
  assert.equal(fs.existsSync(new URL('public/stills', here)), false)
})
test('start script: says so when the app itself does not arrive, and only then', () => {
  const { page, failed } = boot(all[0])
  failed({ target: { tagName: 'IMG' } })
  assert.notEqual(page.muat, 'gagal')
  failed({ target: { tagName: 'SCRIPT' } })
  assert.equal(page.muat, 'gagal')
})
test('start script: the app waits until the door is on the screen, also when a picture is lost', async () => {
  for (const lost of [false, true]) {
    const { outside, frames, page } = boot({ ...all[0], lost })
    let on = false
    void outside.pintu!.then(() => (on = true))
    await new Promise((done) => setTimeout(done))
    assert.deepEqual([page.gambar, on, frames.length], ['', false, 1])
    frames.shift()!()
    frames.shift()!()
    await new Promise((done) => setTimeout(done))
    assert.equal(on, true)
  }
})
test('openApp: says so when a part of the app does not arrive, and passes the error on', async () => {
  const page = { dataset: {} as Record<string, string | undefined> }
  await openApp(async () => 'there', page)
  assert.equal('muat' in page.dataset, false)
  await assert.rejects(openApp(() => Promise.reject(new Error('lost')), page), /lost/)
  assert.equal(page.dataset.muat, 'gagal')
})
