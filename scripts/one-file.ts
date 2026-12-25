// Makes one HTML file with everything inside: code, letters, pictures and models. It opens without a server and without internet,
// so it can be sent to somebody by WhatsApp or email: npm run one-file -- [path]
// With --ukur it measures on the phone that opens it how smooth the page runs there (scripts/ukur.js).
import fs from 'node:fs'
import path from 'node:path'
import { build, type Rolldown } from 'vite'
import { insideFiles } from './inside.ts'

const words = process.argv.slice(2), ukur = words.includes('--ukur'), [target = 'Kilo-Laundry.html'] = words.filter((word) => word !== '--ukur')
const TYPES: Record<string, string> = { '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.kl': 'application/octet-stream', '.mp3': 'audio/mpeg' }
const data = (name: string) => `data:${TYPES[path.extname(name)]};base64,${fs.readFileSync(path.join('public', name)).toString('base64')}`
/** Text that stands in a script tag may not look like one. */
const inScript = (code: string) => code.replace(/<(?=\/?script|!--)/gi, '\\x3C')

const { output } = await build({ logLevel: 'warn', build: { write: false, modulePreload: false, rolldownOptions: { output: { codeSplitting: false } } } }) as Rolldown.RolldownOutput
const code = output.filter((file) => file.type === 'chunk'), css = output.find((file) => file.fileName.endsWith('.css')), page = output.find((file) => file.fileName === 'index.html')
if (code.length !== 1 || css?.type !== 'asset' || page?.type !== 'asset') throw new Error(`unexpected build: ${output.map((file) => file.fileName).join(', ')}`)

const files = insideFiles()
const doors = fs.readdirSync('public/muat')
let html = String(page.source)
/** Replaces one part of the page. Stops when the page has changed and the part is not there exactly once. */
const swap = (from: RegExp, to: string) => {
  const found = html.match(new RegExp(from, 'g'))?.length ?? 0
  if (found !== 1) throw new Error(`${found} times in index.html: ${from}`)
  html = html.replace(from, () => to)
}
// Nothing may be asked for, not even what is inside: an app that shows a file out of a chat may stop every request. Here it fails everywhere then, so it is seen.
swap(/<meta charset="UTF-8" \/>/, `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="connect-src 'none'">`)
swap(/<link rel="icon"[^>]*>/, `<link rel="icon" href="${data('favicon.svg')}">`)
swap(/<link rel="preload" href="\.\/fonts[^>]*>\s*/, '')
swap(/<link rel="stylesheet"[^>]*>/, `<style>${String(css.source).trim()}</style>`)
swap(/<script type="module"[^>]*src="[^"]*"><\/script>\s*/, '')
// The start script must not ask for files that are inside already.
swap(/load\(\{ rel: 'preload', as: 'fetch'.*\}\)/, `const doors = ${JSON.stringify(Object.fromEntries(doors.map((name) => [name, data(`muat/${name}`)])))}`)
swap(/`\.\/muat\/(\$\{name\}.*?\.webp)`/, html.match(/`\.\/muat\/(\$\{name\}.*?\.webp)`/)?.[1].replace(/^(.*)$/, 'doors[`$1`]') ?? '')
html = html.replace(/url\(\.\/((?:muat|fonts)\/[^)]+)\)/g, (_, name: string) => `url(${data(name)})`)
swap(/<\/body>/, `<script>globalThis.berkas = ${JSON.stringify(Object.fromEntries(files.map((name) => [name, data(name)])))}</script>
    ${ukur ? `<script type="module">${inScript(fs.readFileSync('scripts/ukur.js', 'utf8').replaceAll('export function', 'function'))};measure()</script>
    ` : ''}<script type="module">${inScript(code[0].code)}</script>
  </body>`)

const outside = html.replace(/<script type="module">[\s\S]*/, '').match(/(?:src|href)="\.[^"]*"|url\(\.[^)]*\)|'\.\/[^']*'/g)
if (outside) throw new Error(`still outside: ${outside.join(', ')}`)
fs.mkdirSync(path.dirname(path.resolve(target)), { recursive: true })
fs.writeFileSync(target, html)
console.log(`${target}: ${(html.length / 1e6).toFixed(1)} MB`)
