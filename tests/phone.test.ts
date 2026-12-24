// What a phone has to draw: fewer and lighter things than a desktop, with the same look.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import * as THREE from 'three'
import { SHOPS } from '../src/data/shops.ts'
import { createSharpness, sharpFor, sharpLimits } from '../src/lib/guard.ts'
import { shopStatus } from '../src/lib/hours.ts'
import { skipFrame } from '../src/lib/pace.ts'
import { weld } from '../src/world/weld.ts'

const read = (name: string) => {
  const packed = fs.readFileSync(new URL(`../public/${name}`, import.meta.url)), file = gunzipSync(packed)
  const head = JSON.parse(file.subarray(4, 4 + file.readUInt32LE(0)).toString()) as Record<string, { indices: number; min: number[]; max: number[] }>
  return { bytes: packed.length, head, triangles: Object.values(head).reduce((n, m) => n + m.indices / 3, 0) }
}
test('phone shapes: same things in the same size, under half the triangles and the download', () => {
  const full = read('models.kl'), phone = read('models-hp.kl')
  assert.deepEqual(Object.keys(phone.head).sort(), Object.keys(full.head).sort())
  assert.ok(phone.triangles < full.triangles * 0.5, `${phone.triangles} of ${full.triangles} triangles`)
  assert.ok(phone.bytes < full.bytes * 0.5, `${phone.bytes} of ${full.bytes} bytes`)
  for (const [name, m] of Object.entries(full.head)) for (let i = 0; i < 3; i++) for (const side of ['min', 'max'] as const) assert.ok(Math.abs(m[side][i] - phone.head[name][side][i]) < 0.03, `${name} ${side} ${i}`)
})

const part = (geometry: THREE.BufferGeometry, color: string, x: number) => {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({ color }))
  mesh.position.x = x
  mesh.castShadow = true
  return mesh
}
test('weld: three parts become one mesh that keeps places and colours', () => {
  const group = new THREE.Group(), arm = new THREE.Group(), kept: unknown[] = []
  arm.rotation.z = Math.PI / 2
  const red = part(new THREE.BoxGeometry(1, 1, 1), '#ff0000', 5), blue = part(new THREE.SphereGeometry(0.5, 8, 6).toNonIndexed(), '#0000ff', 2), last = part(new THREE.PlaneGeometry(1, 1), '#ffffff', -3)
  arm.add(blue)
  group.add(red, arm, last)
  const triangles = 12 + blue.geometry.attributes.position.count / 3 + 2
  const one = weld(group, [red, blue, last], (thing) => {
    kept.push(thing)
    return thing
  })
  const meshes: THREE.Object3D[] = []
  group.traverse((o) => void (o instanceof THREE.Mesh && meshes.push(o)))
  assert.deepEqual(meshes, [one])
  assert.equal(one.geometry.index!.count / 3, triangles)
  assert.ok(one.castShadow && kept.includes(one.geometry))
  const { position, color, aLocal } = one.geometry.attributes, box = new THREE.Box3().setFromBufferAttribute(position as THREE.BufferAttribute)
  assert.ok(Math.abs(box.max.x - 5.5) < 1e-5 && Math.abs(box.max.y - 2.5) < 1e-5 && Math.abs(box.min.x + 3.5) < 1e-5, JSON.stringify(box))
  assert.deepEqual([color.getX(0), color.getY(0), color.getZ(0)], [1, 0, 0])
  assert.deepEqual([color.getX(30), color.getY(30), color.getZ(30)], [0, 0, 1])
  assert.ok(Math.abs(aLocal.getX(0)) <= 0.5, 'remembers the place inside the part, for the stripes')
  const material = one.material as THREE.MeshPhysicalMaterial
  assert.ok(material.vertexColors && material.color.getHex() === 0xffffff)
})
test('weld: a material shared by two groups keeps its colour in both', () => {
  const shared = new THREE.MeshPhysicalMaterial({ color: '#00ff00' }), make = () => {
    const group = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(), shared), b = part(new THREE.BoxGeometry(), '#ff0000', 1)
    group.add(a, b)
    return weld(group, [a, b], (thing) => thing).geometry.attributes.color
  }
  make()
  assert.deepEqual([...make().array.slice(0, 3)], [0, 1, 0])
})

test('pace: a 120 Hz phone draws every second picture, 60 and 90 Hz draw all', () => {
  const drawn = (hz: number) => {
    let last = 0, n = 0
    for (let i = 1; i <= hz; i++) { const now = (i * 1000) / hz + (i % 3) * 0.2; if (!skipFrame(now - last)) { last = now; n++ } }
    return n
  }
  assert.deepEqual([drawn(60), drawn(90), drawn(120)], [60, 90, 60])
})

test('opening hours: asking sixty times a second asks the clock once a minute', () => {
  const real = Intl.DateTimeFormat.prototype.formatToParts
  let asked = 0
  Intl.DateTimeFormat.prototype.formatToParts = function (...a) {
    asked++
    return real.apply(this, a)
  }
  try {
    const start = Date.parse('2026-12-25T03:20:00Z')
    for (let i = 0; i < 600; i++) for (const shop of SHOPS) shopStatus(shop, new Date(start + i * 16))
    assert.ok(asked <= 1, `${asked} times`)
    assert.equal(shopStatus(SHOPS[0], new Date('2026-12-25T12:30:00Z')).open, false)
    assert.equal(shopStatus(SHOPS[0], new Date('2026-12-25T11:59:30Z')).open, true)
  } finally {
    Intl.DateTimeFormat.prototype.formatToParts = real
  }
})

test('start sharpness: only what the pixels cost counts, because a slow processor gains nothing from a blurred picture', () => {
  const phone = { most: 2.25, least: 1.2, worst: 70 }
  assert.equal(sharpFor({ full: 6, half: 3 }, phone), 2.25, 'fast phone')
  assert.equal(sharpFor({ full: 13, half: 12 }, phone), 2.25, 'slow processor, fast graphics')
  assert.ok(sharpFor({ full: 41, half: 34 }, phone)! > 2.1, 'very slow processor: it works beside the graphics chip, so the picture stays sharp')
  const slow = sharpFor({ full: 24, half: 9 }, phone)!
  assert.ok(slow > 1.4 && slow < 1.8, `${slow}`)
  assert.equal(sharpFor({ full: 80, half: 23 }, phone), 1.2, 'very slow graphics')
  assert.equal(sharpFor({ full: 420, half: 130 }, phone), null, 'hopeless at any usual sharpness')
  assert.equal(sharpFor({ full: 5, half: 6 }, phone), 2.25, 'noise in the clock')
})

test('sharpness: a picture on a normal screen is never stretched, so nothing looks like big pixels', () => {
  assert.deepEqual(sharpLimits('full', 1), { most: 1, least: 1, worst: 32 })
  const mac = sharpLimits('full', 2)
  assert.ok(mac.most === 2 && mac.least >= 1, JSON.stringify(mac))
  assert.equal(sharpFor({ full: 40, half: 14 }, sharpLimits('full', 1)), null, 'too slow at full size: lighter effects, not a blurred picture')
})
test('sharpness: a step up that is taken back ends where it was', () => {
  const s = createSharpness(1.5, { most: 2.25, least: 1.2, worst: 70 })
  s.sharper()
  assert.ok(s.now > 1.75 && s.now < 1.9, `${s.now}`)
  s.softer()
  assert.equal(s.now, 1.5)
  s.softer()
  assert.ok(s.now < 1.3 && s.now >= 1.2)
  s.softer()
  assert.equal(s.now, 1.2)
  assert.equal(s.lowest, true)
})
test('sharpness: almost at the most is enough, no step for a few dots', () => {
  assert.equal(createSharpness(2.2, sharpLimits('phone', 3)).room, false)
  assert.equal(createSharpness(1.6, sharpLimits('phone', 3)).room, true)
})
test('sharpness: phones get at least what award sites use on them, and more when they can', () => {
  for (const dpr of [2, 2.625, 3, 3.5]) {
    const { most, least } = sharpLimits('phone', dpr)
    assert.ok(most >= 2 && most <= 2.25 && least >= 1.2, `${dpr}: ${least} to ${most}`)
  }
  assert.ok(sharpLimits('phone', 1).least >= 1, 'an old computer with the lighter pictures')
})
