// Shoots the pictures of the light version from our own 3D scene.
// Start "npm run dev" first, then: npm run stills -- [address] [name ...]
import { writeFileSync } from 'node:fs'
import { sleep, withBrowser } from './browser.ts'

const [url = 'http://127.0.0.1:5174/', ...only] = process.argv.slice(2)
/** Place on the trip (0 to 7) for the wide and the tall picture. */
const PLACES = { beranda: [0, 0], tabung: [2.3, 2.3], harga: [3.3, 3.1], layanan: [4.25, 4.25], cabang: [5.2, 5.02], selesai: [7, 7] } as const
const SHAPES = [['lebar', 1600, 900, 1], ['tinggi', 430, 932, 2]] as const

async function shoot(shape: string, width: number, height: number, scale: number, column: 0 | 1) {
  await withBrowser(width, height, scale, async ({ send, run }) => {
    await send('Page.navigate', { url })
    for (let i = 0; !(await run(`!!document.querySelector('canvas[data-siap]')`)); i++) {
      if (i > 120) throw new Error('the 3D world did not start')
      await sleep(250)
    }
    // Only the scene, no page on top. The machine says KILO: a number would be wrong as soon as someone picks another weight.
    await run(`(() => {
      document.head.insertAdjacentHTML('beforeend', '<style>main, footer, .menu, .permukaan, .muat { opacity: 0 !important }</style>')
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
  })
}

await Promise.all(SHAPES.map(([shape, width, height, scale], i) => shoot(shape, width, height, scale, i as 0 | 1)))
