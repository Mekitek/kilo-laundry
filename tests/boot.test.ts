// The small script in index.html decides before React runs. It has to agree with the app, or the loading screen flashes up for nothing.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'
import { startLevel } from '../src/lib/level.ts'
import { decideMode } from '../src/state/decideMode.ts'

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const script = /<script data-awal>([\s\S]*?)<\/script>/.exec(html)?.[1] ?? ''

type Device = { saved: string | null; calm: boolean; saveData: boolean; coarse: boolean; width: number; cores: number; locked?: boolean }
function boot(d: Device) {
  const links: { rel: string; href: string }[] = [], root = { dataset: {} as Record<string, string> }
  vm.runInNewContext(script, {
    localStorage: { getItem() { if (d.locked) throw new Error('no storage'); return d.saved } },
    matchMedia: (query: string) => ({ matches: query.includes('coarse') ? d.coarse : d.calm }),
    navigator: { connection: { saveData: d.saveData }, hardwareConcurrency: d.cores }, innerWidth: d.width,
    document: { documentElement: root, head: { append: (link: { rel: string; href: string }) => links.push(link) }, createElement: () => ({}) },
  })
  return { loader: 'muat' in root.dataset, files: links.map((l) => l.href) }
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
