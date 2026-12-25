// The page as one single file, opened out of a chat: the app that shows it may stop every request, even one to a data address.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { mock, test } from 'node:test'
import { load } from '../src/lib/file.ts'
import { loadShapes } from '../src/world/models.ts'

const inside = { 'models-hp.kl': `data:application/octet-stream;base64,${Buffer.from([0, 255, 128, 7]).toString('base64')}` }

test('a file that is inside the page is there without a request', async () => {
  const asked = mock.method(globalThis, 'fetch', () => Promise.reject(new TypeError('Failed to fetch')))
  const answer = await load('models-hp.kl', './', inside)
  assert.deepEqual([...new Uint8Array(await answer.arrayBuffer())], [0, 255, 128, 7])
  assert.equal(answer.headers.get('content-length'), '4', 'the water rises by it')
  assert.equal(asked.mock.callCount(), 0)
  asked.mock.restore()
})
test('the models of the single file come without a request, and the water rises to the end', async () => {
  const asked = mock.method(globalThis, 'fetch', () => Promise.reject(new TypeError('Failed to fetch'))), parts: number[] = []
  for (const name of ['models-hp.kl', 'models.kl']) {
    globalThis.berkas = { [name]: `data:application/octet-stream;base64,${fs.readFileSync(new URL(`../public/${name}`, import.meta.url)).toString('base64')}` }
    const shapes = await loadShapes(name, (part) => void parts.push(part))
    assert.ok(shapes.shirt.attributes.position.count > 1000, name)
    assert.equal(parts.at(-1), 1)
  }
  delete globalThis.berkas
  assert.equal(asked.mock.callCount(), 0)
  asked.mock.restore()
})
test('on the site it comes from its folder', async () => {
  const asked = mock.method(globalThis, 'fetch', () => Promise.resolve(new Response('there')))
  assert.equal(await (await load('bunyi/buka.mp3', './', undefined)).text(), 'there')
  assert.deepEqual(asked.mock.calls[0].arguments, ['./bunyi/buka.mp3'])
  asked.mock.restore()
})
test('nothing else asks for files', () => {
  const src = new URL('../src/', import.meta.url), files = fs.readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((name) => /\.tsx?$/.test(name))
  assert.ok(files.length > 50)
  const asking = files.filter((name) => /\bfetch\(|XMLHttpRequest|sendBeacon|importScripts|new Worker/.test(fs.readFileSync(new URL(name.replaceAll('\\', '/'), src), 'utf8')))
  assert.deepEqual(asking.map((name) => name.replaceAll('\\', '/')), ['lib/file.ts'])
})
