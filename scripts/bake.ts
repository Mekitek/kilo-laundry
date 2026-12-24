// npm run bake: makes public/models.kl and the lighter public/models-hp.kl for phones, all soft cloth shapes in one gzipped file each.
// Layout: u32 length of the JSON, the JSON, then the numbers. Positions are 16 bit inside the bounding box.
import fs from 'node:fs'
import { gzipSync } from 'node:zlib'
import { bakeFolds, bakeShade, bundle, hangingTowel, shirt, smooth, sock, towel, type Mesh } from './shapes.ts'

const STACK: [w: number, d: number, seed: number, shade: string][] = [[1.75, 1.2, 1, '#c9b7d6'], [1.72, 1.18, 2, '#f0bd86'], [1.7, 1.15, 3, '#ecb0c2'], [1.62, 1.12, 4, '#f6c47e'], [1.5, 1.08, 5, '#f8d294']]

function shapes(phone: boolean) {
  const k = phone ? 1.5 : 1, small = phone ? 1.3 : 1
  const models: Record<string, Mesh> = { shirt: shirt(k), sock: sock(k), hang: hangingTowel(1.2, 1.45, small), bundle0: bundle(0.3, 0, k), bundle1: bundle(0.26, 1, k), bundle2: bundle(0.24, 2, k) }
  // Longer edges see deeper folds and spread them wider, so both settings go down.
  bakeFolds(models.shirt, '#e08aae', 7 / k, phone ? 2 : 4)
  bakeFolds(models.sock, '#c9a9c4', 6 / k, phone ? 1 : 3)
  STACK.forEach(([w, d, seed, shade], i) => {
    const m = towel(w, d, seed, phone ? [2, 1, 1.4] : [1, 1, 1])
    bakeShade(m, shade, (_x, y, _z, _nx, ny) => (0.25 + 0.75 * smooth(0.012, 0.05, Math.abs(y))) * (1 - 0.75 * smooth(0.35, 1, -ny)) * (i === STACK.length - 1 ? 1 : 1 - 0.75 * smooth(0.35, 1, ny)))
    models[`towel${i}`] = m
  })
  return models
}

function write(name: string, models: Record<string, Mesh>) {
  const parts: Uint8Array[] = []
  let offset = 0
  const put = (a: Uint16Array | Int8Array | Uint8Array | Uint32Array) => {
    const at = offset, bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (bytes.length % 4)) % 4
    parts.push(bytes, new Uint8Array(pad))
    offset += bytes.length + pad
    return at
  }
  const head = Object.fromEntries(Object.entries(models).map(([key, m]) => {
    const min = [0, 1, 2].map((c) => m.position.reduce((v, x, i) => (i % 3 === c ? Math.min(v, x) : v), Infinity))
    const max = [0, 1, 2].map((c) => m.position.reduce((v, x, i) => (i % 3 === c ? Math.max(v, x) : v), -Infinity))
    const small = m.position.length / 3 < 65536
    return [key, {
      count: m.position.length / 3, min, max,
      position: put(Uint16Array.from(m.position, (x, i) => Math.round(((x - min[i % 3]) / (max[i % 3] - min[i % 3])) * 65535))),
      normal: put(Int8Array.from(m.normal, (x) => Math.round(x * 127))),
      color: m.color && put(Uint8Array.from(m.color, (x) => Math.round(Math.min(1, x) * 255))),
      index: put(small ? Uint16Array.from(m.index) : m.index), indices: m.index.length, wide: !small,
    }]
  }))
  let json = JSON.stringify(head)
  json += ' '.repeat((4 - (json.length % 4)) % 4)
  const file = Buffer.concat([Buffer.from(Uint32Array.of(json.length).buffer), Buffer.from(json), ...parts])
  const packed = gzipSync(file, { level: 9 })
  fs.writeFileSync(new URL(`../public/${name}`, import.meta.url), packed)
  console.log(name, Object.entries(models).map(([n, m]) => `${n} ${m.index.length / 3}`).join(', '), `| ${(packed.length / 1024).toFixed(0)} KB`)
}

write('models.kl', shapes(false))
write('models-hp.kl', shapes(true))
