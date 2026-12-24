// The small script in index.html decides before React runs. It has to agree with the app, or the loading screen flashes up for nothing.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'
import { openApp } from '../src/loader/open.ts'
import { startLevel } from '../src/lib/level.ts'
import { decideMode } from '../src/state/decideMode.ts'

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
const all: Device[] = [null, 'light', '3d'].flatMap((saved) => [true, false].flatMap((calm) => [true, false].flatMap((saveData) => [[true, 390, 8], [false, 1440, 12], [false, 1440, 4], [false, 800, 12]].map(([coarse, width, cores]) => ({ saved, calm, saveData, coarse, width, cores }) as Device))))

test('start script: shows the loading screen exactly when the app will open in 3D', () => {
  assert.ok(script.length > 50, 'no start script')
  for (const d of all) assert.equal(boot(d).loader, decideMode({ saved: d.saved as 'light' | '3d' | null, webgl2: true, reducedMotion: d.calm, saveData: d.saveData, failed: false }) === '3d', JSON.stringify(d))
})
test('start script: loads the shapes that the app will ask for, and none for the light version', () => {
  for (const d of all) {
    const { loader, files } = boot(d), shapes = files.filter((f) => f.endsWith('.kl'))
    assert.deepEqual(shapes, loader ? [startLevel({ coarse: d.coarse, width: d.width, cores: d.cores }) === 'phone' ? './models-hp.kl' : './models.kl'] : [], JSON.stringify(d))
  }
})
test('start script: works without storage', () => {
  assert.equal(boot({ ...all.at(-1)!, saved: null, calm: false, saveData: false, locked: true }).loader, true)
})
test('start script: says so when the app itself does not arrive, and only then', () => {
  for (const saved of ['light', '3d'] as const) {
    const { page, failed } = boot({ ...all[0], saved })
    failed({ target: { tagName: 'IMG' } })
    assert.notEqual(page.muat, 'gagal')
    failed({ target: { tagName: 'SCRIPT' } })
    assert.equal(page.muat, 'gagal')
  }
})
test('start script: the app waits until the door is on the screen, also when a picture is lost', async () => {
  for (const lost of [false, true]) {
    const { outside, frames, page } = boot({ ...all[0], saved: '3d', lost })
    let on = false
    void outside.pintu!.then(() => (on = true))
    await new Promise((done) => setTimeout(done))
    assert.deepEqual([page.gambar, on, frames.length], ['', false, 1])
    frames.shift()!()
    frames.shift()!()
    await new Promise((done) => setTimeout(done))
    assert.equal(on, true)
  }
  assert.equal(boot({ ...all[0], saved: 'light' }).outside.pintu, undefined)
})
test('openApp: says so when a part of the app does not arrive, and passes the error on', async () => {
  const page = { dataset: {} as Record<string, string | undefined> }
  await openApp(async () => 'there', page)
  assert.equal('muat' in page.dataset, false)
  await assert.rejects(openApp(() => Promise.reject(new Error('lost')), page), /lost/)
  assert.equal(page.dataset.muat, 'gagal')
})
