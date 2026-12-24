// Draws the pictures of the loading screen: npm run door
// They are pictures and not live SVG, because all this soft light costs a phone more than a second before it can show anything.
import { readFileSync, writeFileSync } from 'node:fs'
import { withBrowser } from './browser.ts'

const f = (n: number) => +n.toFixed(2)

// Waves: one tile is 560 wide and repeats, so that the strip can move by one tile and start again unseen.
const TILE = 560, TURN = (Math.PI * 2) / TILE
const near = (x: number) => 27 + 7 * Math.sin(x * TURN * 2) + 5 * Math.sin(x * TURN + 2)
const far = (x: number) => 28 + 8 * Math.sin(x * TURN * 2 + 1) + 4 * Math.sin(x * TURN)
const crest = (wave: (x: number) => number, down = 'V200H0Z') => {
  let line = `M0 ${f(wave(0))}`
  for (let x = 10; x <= TILE; x += 10) line += `L${x} ${f(wave(x))}`
  return line + down
}
/** The same numbers every time. */
let seed = 7
const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647
/** Foam in heaps, as in the 3D: big balls in the middle, small ones at the ends and a few lost ones between. Middle, half width, height, balls. */
const HEAPS = [[78, 62, 13, 46], [262, 46, 9, 30], [452, 84, 17, 66], [170, 60, 0, 7], [350, 50, 0, 6]]
const foam = HEAPS.flatMap(([middle, half, high, balls]) => Array.from({ length: balls }, () => {
  const off = (chance() + chance() - 1), much = 1 - Math.abs(off), x = middle + off * half
  return { x, y: near(x) + 4 - chance() * high * much * 1.4, r: 1.6 + chance() * (high ? 2.5 + high * 0.52 * much * much : 1.6) }
})).sort((a, b) => a.y - b.y).flatMap(({ x, y, r }) => [x - TILE, x, x + TILE].filter((at) => at > -r && at < TILE + r).map((at) => `<use href="#m-bola" transform="translate(${f(at)} ${f(y)})scale(${f(r)})"/>`)).join('')
const steps = (list: [number, string, number][]) => list.map(([at, colour, o]) => `<stop offset="${at}" stop-color="${colour}" stop-opacity="${o}"/>`).join('')
/** Behind: the top of the water, seen a little from above. In front: clear water, so that the clothes can be seen in it. It is solid where .m-air takes over. */
const farWave = `<svg viewBox="0 0 560 72"><defs><linearGradient id="m-jauh" gradientUnits="userSpaceOnUse" x1="0" y1="8" x2="0" y2="72">${steps([[0.15, '#c9f7ff', 0.95], [0.42, '#8fe2fa', 0.85], [0.7, '#5fcdf2', 0.6], [1, '#5fcdf2', 0]])}</linearGradient></defs><path d="${crest(far)}" fill="url(#m-jauh)"/><path d="${crest(far, '')}" fill="none" stroke="#f0feff" stroke-width="1.6"/></svg>`
const nearWave = `<svg viewBox="0 -20 560 220"><defs><radialGradient id="m-busa" cx=".36" cy=".3" r=".82"><stop offset=".18" stop-color="#fff"/><stop offset=".58" stop-color="#eefafd"/><stop offset=".86" stop-color="#b9e0ee"/><stop offset="1" stop-color="#8cc4dc"/></radialGradient><circle id="m-bola" r="1" fill="url(#m-busa)"/>
<linearGradient id="m-dekat" gradientUnits="userSpaceOnUse" x1="0" y1="16" x2="0" y2="200">${steps([[0, '#7fe0fa', 0.62], [0.16, '#3dbdec', 0.66], [0.45, '#219adb', 0.78], [0.8, '#1680c9', 0.94], [1, '#1277c0', 1]])}</linearGradient>
<linearGradient id="m-bibir" gradientUnits="userSpaceOnUse" x1="0" y1="14" x2="0" y2="62">${steps([[0, '#e9fdff', 0.75], [0.4, '#a4ecff', 0.32], [1, '#a4ecff', 0]])}</linearGradient>
<linearGradient id="m-pudar" x2="0" y2="1"><stop stop-color="#000"/><stop offset=".2" stop-color="#fff"/><stop offset=".5" stop-color="#777"/><stop offset=".95" stop-color="#000"/></linearGradient><mask id="m-dalam" maskUnits="userSpaceOnUse" x="0" y="0" width="560" height="200"><rect y="30" width="560" height="170" fill="url(#m-pudar)"/></mask>
<filter id="m-riak" filterUnits="userSpaceOnUse" x="0" y="0" width="560" height="200" color-interpolation-filters="sRGB"><feTurbulence type="turbulence" baseFrequency=".0125 .032" numOctaves="2" seed="11" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .86 0 0 0 0 .99 0 0 0 0 1 -7 0 0 0 1.05"/></filter></defs>
<path d="${crest(near)}" fill="url(#m-dekat)"/><g mask="url(#m-dalam)"><rect width="560" height="200" filter="url(#m-riak)" opacity=".6"/></g><path d="${crest(near)}" fill="url(#m-bibir)"/><path d="${crest(near, '')}" fill="none" stroke="#f2feff" stroke-width="2.2"/>${foam}</svg>`
const bubble = '<svg viewBox="0 0 48 48"><defs><radialGradient id="m-kulit" cx=".62" cy=".68" r=".9"><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset=".78" stop-color="#cdf4ff" stop-opacity=".5"/></radialGradient></defs><circle cx="24" cy="24" r="22.5" fill="url(#m-kulit)" stroke="#def8ff" stroke-opacity=".8" stroke-width="2.4"/><circle cx="15.5" cy="14.5" r="4.6" fill="#fff"/></svg>'

// Drum with the clothes of our own 3D scene (npm run signs takes that picture).
const line = (id: string, from: string, to: string) => `<linearGradient id="${id}" x1=".1" y1="0" x2=".9" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`
const holes = (r: number, n: number, w: number, o: number) => `<circle r="${r}" stroke-width="${w}" stroke-dasharray="0 ${f((2 * Math.PI * r) / n)}" stroke-opacity="${o}"/>`
const drum = `<svg viewBox="-100 -100 200 200"><defs><radialGradient id="m-malam"><stop stop-color="#1f669f"/><stop offset=".45" stop-color="#10437c"/><stop offset=".82" stop-color="#082456"/><stop offset="1" stop-color="#051a44"/></radialGradient></defs><circle r="100" fill="url(#m-malam)"/>
<g fill="none" stroke="#04163c" stroke-linecap="round">${holes(24, 9, 5, 0.5)}${holes(43, 16, 5.6, 0.5)}${holes(63, 23, 6, 0.45)}${holes(84, 30, 6.4, 0.4)}</g><image href="data:image/png;base64,${readFileSync('scripts/cucian.png', 'base64')}" x="-92" y="-92" width="184" height="184"/></svg>`

// The door: enamel with a real hole, no clip and no mask. The glass is 200 wide, light comes from the top left.
const ALL = 'M-900-900H900V900H-900Z', ring = (r: number) => `M${r} 0A${r} ${r} 0 1 0-${r} 0A${r} ${r} 0 1 0 ${r} 0Z`
const across = (id: string, x: number, y: number, stops: [number, string, number?][]) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${-x}" y1="${-y}" x2="${x}" y2="${y}">${stops.map(([at, colour, o]) => `<stop offset="${at}" stop-color="${colour}"${o === undefined ? '' : ` stop-opacity="${o}"`}/>`).join('')}</linearGradient>`
/** Light or shade around a point: full at radius a, gone at radius b, inside or outside. */
const around = (id: string, x: number, y: number, a: number, b: number, colour: string, o: number) => {
  const r = Math.max(a, b), stop = (at: number, much: number) => `<stop offset="${f(at / r)}" stop-color="${colour}" stop-opacity="${f(much)}"/>`, middle = (a + b) / 2
  return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}">${a < b ? stop(a, o) + stop(middle, o * 0.36) + stop(b, 0) : stop(b, 0) + stop(middle, o * 0.3) + stop(a, o)}</radialGradient>`
}
const arc = (r: number, from: number, to: number) => {
  const at = (deg: number) => `${f(r * Math.cos((deg * Math.PI) / 180))} ${f(r * Math.sin((deg * Math.PI) / 180))}`
  return `M${at(from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${at(to)}`
}
/** A shine with a soft edge: three strokes over each other. */
const shine = (d: string, colour: string, w: number, o: number) => [[2.6, 0.16], [1.7, 0.3], [1, 1]].map(([wide, much]) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${f(w * wide)}" stroke-opacity="${f(o * much)}" stroke-linecap="round"/>`).join('')
const fill = (d: string, id: string) => `<path fill-rule="evenodd" d="${d}" fill="url(#${id})"/>`
/** The glass is 200 wide in both; the picture is larger than any screen of its shape. A tall screen cuts the ring at the sides, so it has no handle. */
const door = (width: number, height: number, handle: boolean) => `<svg viewBox="${-width / 2} ${-height / 2} ${width} ${height}"><defs>
${across('m-enamel', 150, 230, [[0, '#9df4ec'], [0.32, '#66dfdc'], [0.7, '#46cbce'], [1, '#33b3ba']])}${across('m-krem', 90, 104, [[0, '#fff9f2'], [0.45, '#fce9d8'], [1, '#e6c7ac']])}
${across('m-luar', 90, 104, [[0, '#fff'], [0.42, '#fff', 0], [0.55, '#9a5c36', 0], [1, '#9a5c36', 0.7]])}${across('m-dalam', 74, 86, [[0, '#8a5432', 0.75], [0.45, '#8a5432', 0], [0.56, '#fff', 0], [1, '#fff']])}
${across('m-karet', 70, 70, [[0, '#0b3a6e'], [0.55, '#2f7fb4'], [1, '#c4efff']])}${line('m-gagang', '#ffb29b', '#d9674f')}
<linearGradient id="m-kilap" gradientUnits="userSpaceOnUse" x1="-80" y1="-64" x2="-22" y2="6"><stop stop-color="#fff" stop-opacity=".72"/><stop offset=".55" stop-color="#fff" stop-opacity=".26"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
${around('m-cahaya', -190, -230, 0, 270, '#fff', 0.8)}${around('m-jatuh', 9, 16, 126, 168, '#004a56', 0.7)}${around('m-tepi', 2.5, 4.5, 134, 143, '#003f4a', 0.5)}
${around('m-a', 7, 9, 149, 131, '#fff', 0.92)}${around('m-b', -7, -9, 149, 124, '#9a5c36', 0.8)}${around('m-c', -5, -6, 90, 109, '#8a5432', 0.72)}${around('m-d', 5, 6, 91, 106, '#fff', 1)}
${around('m-gelap', 7, 11, 113, 80, '#020c26', 0.85)}${around('m-sinar', -54, -109, 10, 92, '#fff', 1)}</defs>
<circle r="100" fill="url(#m-gelap)"/><path d="M-95-31A100 100 0 0 1-33-94.4C-42-60-60-22-86 12A92 92 0 0 1-95-31Z" fill="url(#m-kilap)"/><path d="M-22.5-95C-30-62-46-26-70 10L-64 10C-40-26-23-62-15-96.5Z" fill="url(#m-kilap)" opacity=".6"/>
<circle r="98" fill="none" stroke="url(#m-karet)" stroke-width="5"/>
${fill(ALL + ring(100), 'm-enamel')}${fill(ALL + ring(100), 'm-cahaya')}${fill(ring(190) + ring(118), 'm-jatuh')}${fill(ring(150) + ring(118), 'm-tepi')}
${['m-krem', 'm-b', 'm-a', 'm-c', 'm-d'].map((id) => fill(ring(137) + ring(100), id)).join('')}
<circle r="136.4" fill="none" stroke="url(#m-luar)" stroke-width="1.1"/><circle r="100.8" fill="none" stroke="url(#m-dalam)" stroke-width="1.3"/>
${shine(arc(123, 190, 298), 'url(#m-sinar)', 3.2, 1)}<path d="${arc(130, -24, 30)}" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".4"/>
${handle ? `<g transform="translate(118.5 0)">${[6, 4, 2].map((w) => `<rect x="${-6.5 - w / 2}" y="${-24 - w / 2}" width="${19 + w}" height="${62 + w}" rx="${9 + w / 2}" fill="#6b3518" opacity=".2"/>`).join('')}<rect x="-8.5" y="-30" width="17" height="60" rx="7" fill="#c9583f"/><rect x="-8.5" y="-30" width="17" height="58" rx="7" fill="url(#m-gagang)"/>${shine('M-4.5-22V16', '#fff', 1.6, 0.7)}</g>` : ''}</svg>`

/** The display above the door, 236 x 64 with 4 around it. */
const display = '<div style="margin:4px;width:236px;height:64px;border-radius:16px;background:linear-gradient(112deg,rgb(160 215 255/.17) 0,rgb(160 215 255/.07) 33%,transparent 33.4%),linear-gradient(180deg,#050f2c,#0a1f4e);box-shadow:inset 0 0 0 2.5px #1d4288,inset 3px 4px 2px 1px rgb(1 5 20/.75),inset 4px 7px 10px rgb(0 0 0/.5),0 0 0 1px rgb(0 70 84/.5),1px 2px 0 1px rgb(255 255 255/.75)"></div>'

/** name, drawing, width, height, dots per pixel, quality */
const PICTURES: [string, string, number, number, number, number][] = [
  ['muka-tegak', door(224.72, 516.85, false), 400, 920, 1.7, 0.66],
  ['muka-lebar', door(545.45, 227.27, true), 1080, 450, 1.9, 0.72],
  ['tabung', drum, 360, 360, 1.6, 0.72],
  ['ombak-depan', nearWave, 560, 220, 1.7, 0.72],
  ['ombak-belakang', farWave, 560, 72, 1.5, 0.8],
  ['gelembung', bubble, 48, 48, 1, 0.8],
  ['layar', display, 244, 72, 2.5, 0.8],
]
await withBrowser(1200, 1000, 1, async ({ send, run }) => {
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })
  for (const [name, drawing, width, height, dots, quality] of PICTURES) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dots, mobile: false })
    await run(`document.body.style.cssText = 'margin:0;overflow:hidden';document.body.innerHTML = ${JSON.stringify(`<style>svg{display:block;width:100vw;height:100vh}</style>${drawing}`)};new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))`)
    // The browser paints a heavy drawing piece by piece: it is done when two shots in a row are the same.
    const shoot = async () => (await send<{ data: string }>('Page.captureScreenshot', { format: 'png' })).data
    let data = '', next = await shoot()
    while (next !== data) {
      data = next
      await run('new Promise((done) => setTimeout(done, 250))')
      next = await shoot()
    }
    const small = await run(`(async () => {
      const picture = new Image()
      picture.src = 'data:image/png;base64,${data}'
      await picture.decode()
      const paper = Object.assign(document.createElement('canvas'), { width: picture.width, height: picture.height })
      const pen = paper.getContext('2d')
      pen.drawImage(picture, 0, 0)
      // Fewer steps from clear to solid: not to be seen, and half the size.
      const dots = pen.getImageData(0, 0, paper.width, paper.height)
      for (let i = 3; i < dots.data.length; i += 4) dots.data[i] = dots.data[i] > 249 ? 255 : Math.round(dots.data[i] / 6) * 6
      pen.putImageData(dots, 0, 0)
      return paper.toDataURL('image/webp', ${quality}).split(',')[1]
    })()`) as string
    const file = Buffer.from(small, 'base64')
    writeFileSync(`public/muat/${name}.webp`, file)
    console.log(name, `${width * dots} x ${height * dots}`, `${(file.length / 1000).toFixed(1)} kB`)
  }
})
