// Draws the pictures of the loading screen: npm run door
// They are pictures and not live SVG, because all this soft light costs a phone more than a second before it can show anything.
import { writeFileSync } from 'node:fs'
import { withBrowser } from './browser.ts'

const f = (n: number) => +n.toFixed(2)

// Waves: one tile is 560 wide and repeats, so that the strip can move by one tile and start again unseen.
const TILE = 560, TURN = (Math.PI * 2) / TILE
const near = (x: number) => 27 + 7 * Math.sin(x * TURN * 2) + 5 * Math.sin(x * TURN + 2)
const far = (x: number) => 28 + 8 * Math.sin(x * TURN * 2 + 1) + 4 * Math.sin(x * TURN)
const crest = (wave: (x: number) => number) => {
  let line = `M0 ${f(wave(0))}`
  for (let x = 20; x <= TILE; x += 20) line += `L${x} ${f(wave(x))}`
  return `${line}V90H0Z`
}
const row = (id: string, dy: number, fill: string) => `<use href="#${id}" y="${dy}" fill="${fill}"/>`
/** Foam in clumps, as in the 3D: a few big balls, small ones at the ends, some a little under water. x, radius, depth. */
const FOAM = [[38, 6, 2], [50, 10, 1], [68, 15, -1], [90, 12, -2], [80, 9, 9], [107, 9, 1], [121, 5, 2], [212, 5, 1], [224, 8, 0], [250, 11, 1], [270, 16, -2], [292, 12, -1], [282, 8, 11], [309, 8, 1], [322, 5, 2], [398, 4, 1], [424, 7, 1], [440, 12, 0], [462, 17, -2], [452, 8, 12], [486, 13, -1], [504, 8, 1], [517, 5, 1]]
const foam = FOAM.map(([x, r, deep]) => `<use href="#m-bola" transform="translate(${x} ${f(near(x) + deep)})scale(${r})"/>`).join('')
const farWave = `<svg viewBox="0 0 560 64"><defs><path id="m-jauh" d="${crest(far)}"/></defs>${row('m-jauh', 0, '#8edcf8')}${row('m-jauh', 7, '#6accf3')}</svg>`
const nearWave = `<svg viewBox="0 0 560 64"><defs><radialGradient id="m-busa" cx=".36" cy=".3" r=".8"><stop offset=".2" stop-color="#fff"/><stop offset=".62" stop-color="#eaf8fb"/><stop offset="1" stop-color="#9fd0e2"/></radialGradient><circle id="m-bola" r="1" fill="url(#m-busa)"/><path id="m-dekat" d="${crest(near)}"/><g id="m-buih">${foam}</g></defs>${row('m-dekat', 0, '#aee9fb')}${row('m-dekat', 3.5, '#54c4f0')}${row('m-dekat', 13, '#40b6ea')}${row('m-buih', 0, '#fff')}</svg>`
const bubble = '<svg viewBox="0 0 48 48"><defs><radialGradient id="m-kulit" cx=".62" cy=".68" r=".9"><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset=".78" stop-color="#cdf4ff" stop-opacity=".5"/></radialGradient></defs><circle cx="24" cy="24" r="22.5" fill="url(#m-kulit)" stroke="#def8ff" stroke-opacity=".8" stroke-width="2.4"/><circle cx="15.5" cy="14.5" r="4.6" fill="#fff"/></svg>'

// Drum with real clothes, a little out of focus. The one blur is on this small picture only and is painted once.
const line = (id: string, from: string, to: string) => `<linearGradient id="${id}" x1=".1" y1="0" x2=".9" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`
const holes = (r: number, n: number, w: number, o: number) => `<circle r="${r}" stroke-width="${w}" stroke-dasharray="0 ${f((2 * Math.PI * r) / n)}" stroke-opacity="${o}"/>`
const SHIRT = '<g transform="translate(-26 -40)rotate(-24)scale(1.12)"><path d="M-13-27C-8-19 8-19 13-27L31-19L41-1L28 6L23 0C22 10 24 20 23 29C8 32-8 32-23 29C-24 20-22 10-23 0L-28 6L-41-1L-31-19Z" fill="url(#m-merah)" stroke="#ff9fb1" stroke-width="3" stroke-linejoin="round"/><path d="M-14-27C-8-18 8-18 14-27" fill="none" stroke="#f0728b" stroke-width="4.5" stroke-linecap="round"/><path d="M-13 2C-9 12-12 20-9 28M9-6C5 6 11 14 8 27M-24 0L-20-10M24 0L20-10" fill="none" stroke="#e96a86" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/><path d="M-20-16C-17-6-19 6-18 20" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/></g>'
const TOWEL = '<g transform="translate(50 10)rotate(16)scale(1.02)"><path d="M-25-34C-10-40 8-30 24-36C30-14 22 8 29 32C10 38-8 29-28 35C-21 12-30-12-25-34Z" fill="url(#m-kuning)" stroke="#ffd467" stroke-width="3" stroke-linejoin="round"/><path d="M-26 17C-8 12 8 20 27 14M-27 25C-8 20 8 28 28 22" fill="none" stroke="#fff6e2" stroke-width="3.6"/><path d="M-10-34C-14-12-6 8-12 30M10-31C16-10 6 6 13 30" fill="none" stroke="#e09a1c" stroke-opacity=".45" stroke-width="4" stroke-linecap="round"/><path d="M-19-28C-23-8-15 6-19 14" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/></g>'
const SOCK = '<g transform="translate(-22 48)rotate(58)scale(.98)"><path d="M-11-30H11V0C11 7 16 9 23 13C34 20 29 36 15 34C0 32-11 22-11 8Z" fill="url(#m-putih)" stroke="#fff6ee" stroke-width="3" stroke-linejoin="round"/><path d="M-12-31H12V-20H-12Z" fill="#f59a84" stroke="#f59a84" stroke-width="3" stroke-linejoin="round"/><path d="M20 12C33 19 30 36 15 35C11 28 13 18 20 12Z" fill="#f59a84"/><path d="M-6-14V6" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/></g>'
const drum = `<svg viewBox="-100 -100 200 200"><defs>${line('m-merah', '#ffb7c4', '#fb7f99')}${line('m-kuning', '#ffe28c', '#f9b732')}${line('m-putih', '#fffdf9', '#e9d3c3')}<filter id="m-kabur" filterUnits="userSpaceOnUse" x="-92" y="-92" width="184" height="184"><feGaussianBlur stdDeviation="1.5"/></filter><radialGradient id="m-malam"><stop stop-color="#1f669f"/><stop offset=".45" stop-color="#10437c"/><stop offset=".82" stop-color="#082456"/><stop offset="1" stop-color="#051a44"/></radialGradient></defs><circle r="100" fill="url(#m-malam)"/>
<g fill="none" stroke="#04163c" stroke-linecap="round">${holes(24, 9, 5, 0.5)}${holes(43, 16, 5.6, 0.5)}${holes(63, 23, 6, 0.45)}${holes(84, 30, 6.4, 0.4)}</g><g filter="url(#m-kabur)">${SHIRT}${TOWEL}${SOCK}</g></svg>`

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
  ['muka-tegak', door(224.72, 516.85, false), 400, 920, 1.8, 0.72],
  ['muka-lebar', door(545.45, 227.27, true), 1080, 450, 1.9, 0.72],
  ['tabung', drum, 360, 360, 1.7, 0.75],
  ['ombak-depan', nearWave, 560, 64, 2.25, 0.8],
  ['ombak-belakang', farWave, 560, 64, 2, 0.85],
  ['gelembung', bubble, 48, 48, 1, 0.8],
  ['layar', display, 244, 72, 2.5, 0.8],
]
await withBrowser(1200, 1000, 1, async ({ send, run }) => {
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })
  for (const [name, drawing, width, height, dots, quality] of PICTURES) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dots, mobile: false })
    await run(`document.body.style.cssText = 'margin:0;overflow:hidden';document.body.innerHTML = ${JSON.stringify(`<style>svg{display:block;width:100vw;height:100vh}</style>${drawing}`)};new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))`)
    const { data } = await send<{ data: string }>('Page.captureScreenshot', { format: 'png' })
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
