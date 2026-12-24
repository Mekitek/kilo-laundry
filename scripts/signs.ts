// Takes pictures of our own 3D things: for the three steps of "Cara pesan", for the ruler and for the door of the loading screen.
// Start "npm run dev" first, then: npm run signs -- [address]
import { mkdirSync, writeFileSync } from 'node:fs'
import { sleep, withBrowser } from './browser.ts'

const [url = 'http://127.0.0.1:5174/'] = process.argv.slice(2)
mkdirSync('public/tanda', { recursive: true })
await withBrowser(800, 600, 1, async ({ send, run }) => {
  await send('Page.navigate', { url: `${url}@vite/client` })
  await sleep(500)
  const names = await run(`import('/scripts/studio.ts').then((studio) => (window.studio = studio).names)`) as string[]
  if (!names) throw new Error('the studio did not open')
  for (const name of names) {
    // The clothes go into scripts/door.ts, so they stay sharp here.
    const [type, file] = name === 'cucian' ? ['image/png', 'scripts/cucian.png'] : ['image/webp', `public/tanda/${name}.webp`]
    const data = await run(`studio.shoot('${name}', '${type}', 0.86).catch((error) => 'x' + error.stack)`) as string
    if (!data || data.startsWith('x')) throw new Error(`${name}: ${data}`)
    writeFileSync(file, Buffer.from(data, 'base64'))
    console.log(file, `${(data.length * 0.75 / 1000).toFixed(1)} kB`)
  }
})
