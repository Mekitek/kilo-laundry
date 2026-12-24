// Opens a hidden browser and talks to it. Used by the scripts that make pictures.
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BROWSER = process.env.BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
export const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms))
type Send = <T>(method: string, params?: object) => Promise<T>
export type Page = { send: Send; run: (expression: string) => Promise<unknown> }

export async function withBrowser(width: number, height: number, scale: number, work: (page: Page) => Promise<void>) {
  const folder = mkdtempSync(join(tmpdir(), 'kilo-browser-'))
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
    const send: Send = <T>(method: string, params = {}) => new Promise<T>((done, stop) => {
      waiting.set(++id, (answer) => (answer.error ? stop(new Error(JSON.stringify(answer.error))) : done(answer.result as T)))
      socket.send(JSON.stringify({ id, method, params }))
    })
    const run = async (expression: string) => (await send<{ result: { value: unknown } }>('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value

    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false })
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
    await work({ send, run })
    await send('Browser.close').catch(() => {})
  } finally {
    browser.kill()
    await sleep(400)
    try {
      rmSync(folder, { recursive: true, force: true })
    } catch { /* the browser may still hold its folder */ }
  }
}
