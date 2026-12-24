// Shoots the pictures of the light version from our own 3D scene.
// Start "npm run dev" first, then: npm run stills -- [address] [name ...]
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [url = 'http://127.0.0.1:5174/', ...only] = process.argv.slice(2)
const BROWSER = process.env.BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
/** Place on the trip (0 to 7) for the wide and the tall picture. */
const PLACES = { beranda: [0, 0], tabung: [2.3, 2.3], harga: [3.3, 3.1], layanan: [4.25, 4.25], cabang: [5.2, 5.02], selesai: [7, 7] } as const
const SHAPES = [['lebar', 1600, 900, 1], ['tinggi', 430, 932, 2]] as const
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms))

async function shoot(shape: string, width: number, height: number, scale: number, column: 0 | 1) {
  const folder = mkdtempSync(join(tmpdir(), 'kilo-stills-'))
  const browser = spawn(BROWSER, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${folder}`, '--no-first-run', '--hide-scrollbars', '--enable-gpu', '--ignore-gpu-blocklist', `--window-size=${width},${height}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
  try {
    const port = await new Promise<string>((done, stop) => {
      let text = ''
      browser.stderr.on('data', (part) => {
        text += part
        const found = /DevTools listening on ws:\/\/[^:]+:(\d+)/.exec(text)
        if (found) done(found[1])
      })
      setTimeout(() => stop(new Error('browser did not start')), 15000)
    })
    const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json() as { type: string; webSocketDebuggerUrl: string }[]
    const socket = new WebSocket(pages.find((page) => page.type === 'page')!.webSocketDebuggerUrl)
    await new Promise((done) => (socket.onopen = done))
    const waiting = new Map<number, (answer: { result?: unknown; error?: unknown }) => void>()
    let id = 0
    socket.onmessage = ({ data }) => {
      const answer = JSON.parse(data as string)
      waiting.get(answer.id)?.(answer)
    }
    const send = <T>(method: string, params = {}) => new Promise<T>((done, stop) => {
      waiting.set(++id, (answer) => (answer.error ? stop(new Error(JSON.stringify(answer.error))) : done(answer.result as T)))
      socket.send(JSON.stringify({ id, method, params }))
    })
    const run = async (expression: string) => (await send<{ result: { value: unknown } }>('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value

    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false })
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
    await send('Page.navigate', { url })
    for (let i = 0; !(await run(`!!document.querySelector('canvas[data-siap]')`)); i++) {
      if (i > 120) throw new Error('the 3D world did not start')
      await sleep(250)
    }
    // Only the scene, no page on top. The machine says KILO: a number would be wrong as soon as someone picks another weight.
    await run(`(() => {
      document.head.insertAdjacentHTML('beforeend', '<style>main, footer, .menu, .pintu { opacity: 0 !important }</style>')
      const frame = world.frame
      world.frame = (time, dt, input) => frame(time, dt, { ...input, display: { kilo: 'KILO', line: '' } })
    })()`)
    for (const [name, at] of Object.entries(PLACES)) {
      if (only.length && !only.includes(name)) continue
      await run(`(() => {
        const p = ${at[column]}, i = Math.min(6, Math.floor(p)), box = document.querySelectorAll('.adegan')[i].getBoundingClientRect()
        scrollTo({ top: box.top + scrollY + (p - i) * (i === 6 ? box.height - innerHeight : box.height), behavior: 'instant' })
      })()`)
      await sleep(1500)
      const { data } = await send<{ data: string }>('Page.captureScreenshot', { format: 'webp', quality: 74 })
      writeFileSync(`public/stills/${name}-${shape}.webp`, Buffer.from(data, 'base64'))
    }
    await send('Browser.close').catch(() => {})
  } finally {
    browser.kill()
    await sleep(400)
    try {
      rmSync(folder, { recursive: true, force: true })
    } catch { /* the browser may still hold its folder */ }
  }
}

await Promise.all(SHAPES.map(([shape, width, height, scale], i) => shoot(shape, width, height, scale, i as 0 | 1)))
