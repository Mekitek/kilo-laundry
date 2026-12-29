// When the sound starts, and what the button shows until then. The browser is played by a few stand-ins.
import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'

const NEVER = new Map<string, string>()
let visit = 0, heard: Map<string, Set<(event: unknown) => void>>, active = false, contexts: FakeContext[] = []
class FakeContext extends EventTarget {
  state = 'suspended'
  currentTime = 0
  constructor() {
    super()
    contexts.push(this)
  }
  resume() {
    // As in a real browser: without a tap it stays silent, and the promise stays open.
    if (!active) return new Promise<void>(() => {})
    this.state = 'running'
    this.dispatchEvent(new Event('statechange'))
    return Promise.resolve()
  }
  suspend() {
    this.state = 'suspended'
    return Promise.resolve()
  }
}
const store = (map: Map<string, string>) => ({ getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => void map.set(key, value) })
const fire = (type: string, target: unknown = {}) => [...(heard.get(type) ?? [])].forEach((listener) => listener({ type, target }))
const listen = {
  addEventListener: (type: string, listener: (event: unknown) => void) => void (heard.get(type) ?? heard.set(type, new Set()).get(type)!).add(listener),
  removeEventListener: (type: string, listener: (event: unknown) => void) => void heard.get(type)?.delete(listener),
}
const put = (name: string, value: unknown) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
/** A new visit: the same browser, a new tab. */
async function visitPage(tab = new Map<string, string>()) {
  heard = new Map()
  contexts = []
  active = false
  put('AudioContext', FakeContext)
  put('Element', class {})
  put('navigator', { userActivation: { get isActive() { return active } } })
  put('localStorage', store(NEVER))
  put('sessionStorage', store(tab))
  put('document', { readyState: 'loading', hidden: false, addEventListener() {} })
  put('addEventListener', listen.addEventListener)
  put('removeEventListener', listen.removeEventListener)
  return await import(`../src/sound/sound.ts?visit=${++visit}`) as typeof import('../src/sound/sound.ts')
}
beforeEach(() => NEVER.clear())

test('until the first tap the button already shows the sound as on', async () => {
  const sound = await visitPage()
  assert.equal(sound.soundState(), 'waits')
})
test('the first tap anywhere starts the sound', async () => {
  const sound = await visitPage()
  active = true
  fire('pointerup')
  assert.equal(sound.soundState(), 'on')
})
test('a touch that the browser does not count leaves the page listening for the next one', async () => {
  const sound = await visitPage()
  fire('pointerdown')
  assert.equal(sound.soundState(), 'waits')
  put('navigator', {})
  fire('pointerdown')
  assert.equal(sound.soundState(), 'waits')
  active = true
  fire('pointerup')
  assert.equal(sound.soundState(), 'on')
})
test('the button starts the sound while it waits, and turns it off after that', async () => {
  const sound = await visitPage()
  active = true
  sound.toggleSound()
  assert.equal(sound.soundState(), 'on')
  sound.toggleSound()
  assert.equal(sound.soundState(), 'off')
  fire('pointerup')
  assert.equal(sound.soundState(), 'off')
})
test('off stays off when the tab is loaded again, and the next visit has sound again', async () => {
  const tab = new Map<string, string>(), sound = await visitPage(tab)
  active = true
  sound.toggleSound()
  sound.toggleSound()
  assert.equal((await visitPage(tab)).soundState(), 'off')
  assert.equal((await visitPage()).soundState(), 'waits')
})
test('an off from the time when it was kept for ever no longer counts', async () => {
  NEVER.set('kilo-laundry-suara', 'tidak')
  assert.equal((await visitPage()).soundState(), 'waits')
})
