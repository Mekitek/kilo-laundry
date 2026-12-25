import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { load } from '../lib/file.ts'
import type { Engine } from './engine.ts'
import { createMaterials, type WaterLine } from './materials.ts'
import type { Print } from './print.ts'
import { weld } from './weld.ts'

export type Shapes = Record<string, THREE.BufferGeometry>
type Entry = { count: number; min: number[]; max: number[]; position: number; normal: number; color: number | null; index: number; indices: number; wide: boolean }

/** name: models.kl or models-hp.kl (see scripts/bake.ts) and reports how much has arrived, 0 to 1. */
export async function loadShapes(name: string, onProgress: (part: number) => void): Promise<Shapes> {
  const response = await load(name)
  if (!response.ok || !response.body) throw new Error(`models: ${response.status}`)
  const total = Number(response.headers.get('content-length')) || 500_000
  let seen = 0
  const counted = response.body.pipeThrough(new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
    transform(chunk, out) {
      seen += chunk.length
      onProgress(Math.min(1, seen / total))
      out.enqueue(chunk)
    },
  }))
  const data = await new Response(counted.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const length = new DataView(data).getUint32(0, true), base = 4 + length
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, length))) as Record<string, Entry>
  return Object.fromEntries(Object.entries(head).map(([name, e]) => {
    const n = e.count * 3, packed = new Uint16Array(data, base + e.position, n), position = new Float32Array(n)
    for (let i = 0; i < n; i++) position[i] = e.min[i % 3] + (packed[i] / 65535) * (e.max[i % 3] - e.min[i % 3])
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
    geometry.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int8Array(data, base + e.normal, n), (x) => x / 127), 3))
    if (e.color !== null) geometry.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(new Uint8Array(data, base + e.color, n), (x) => x / 255), 3))
    geometry.setIndex(new THREE.BufferAttribute(e.wide ? new Uint32Array(data, base + e.index, e.indices) : new Uint16Array(data, base + e.index, e.indices), 1))
    return [name, geometry]
  }))
}

const TAU = Math.PI * 2
export const step = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u) }

function roundRect<P extends THREE.Path>(path: P, w: number, h: number, r: number, x = 0, y = 0): P {
  const a = x - w / 2, b = y - h / 2
  path.moveTo(a + r, b).lineTo(a + w - r, b).quadraticCurveTo(a + w, b, a + w, b + r).lineTo(a + w, b + h - r).quadraticCurveTo(a + w, b + h, a + w - r, b + h)
    .lineTo(a + r, b + h).quadraticCurveTo(a, b + h, a, b + h - r).lineTo(a, b + r).quadraticCurveTo(a, b, a + r, b)
  return path
}
const lathe = (points: [number, number][], around = 72) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), around)

/** Bends the normals of flat faces outward, so that they look softly inflated. */
function pillow(g: THREE.BufferGeometry, c: number[], half: number[], k: number) {
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.set(n.getX(i) + (k * (p.getX(i) - c[0])) / half[0], n.getY(i) + (k * (p.getY(i) - c[1])) / half[1], n.getZ(i) + (k * (p.getZ(i) - c[2])) / half[2]).normalize()
    n.setXYZ(i, v.x, v.y, v.z)
  }
}

/** Builds things out of shapes and materials and frees them with the engine. */
export function createMaker(engine: Engine, shapes: Shapes, place: 'sea' | 'dry' | 'deep') {
  const materials = createMaterials(engine, place)
  const { keep } = engine
  const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, at: [number, number, number] = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(keep(geometry), material)
    mesh.position.set(...at)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  return { materials, shapes, add, engine }
}
export type Maker = ReturnType<typeof createMaker>

export type Machine = THREE.Group & {
  door: THREE.Group
  knob: THREE.Object3D
  display: THREE.Mesh
  /** Water line behind the door, for the suds. */
  water: THREE.PlaneGeometry
  spin: (t: number) => void
  turnKnob: (kilo: number) => void
  show: (kilo: string, line: string) => void
}
export const MACHINE = { width: 2.3, body: 2.3, depth: 1.9, door: 0.78, panelY: 2.65, front: 0.95, middle: 1.15 }
export const KNOB_SWEEP = (300 / 180) * Math.PI

/** Washing machine, origin at the bottom centre, door to +z. */
export function buildMachine({ materials: m, add, shapes, engine }: Maker, line: WaterLine): Machine {
  const { width: W, body: H, depth: D, door: R, panelY, front: zf, middle: cy } = MACHINE
  const g = new THREE.Group() as Machine, phone = engine.level === 'phone'
  const { vinyl, toy, cloth } = m
  const shape = roundRect(new THREE.Shape(), W - 0.12, H - 0.12, 0.12, 0, cy)
  const hole = new THREE.Path()
  hole.absarc(0, cy, R + 0.05, 0, TAU, true)
  shape.holes.push(hole)
  const body = new THREE.ExtrudeGeometry(shape, { depth: D - 0.12, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: phone ? 3 : 5, curveSegments: phone ? 32 : 48 })
  body.translate(0, 0, -D / 2 + 0.06)
  pillow(body, [0, cy, 0], [cy, cy, zf], 0.2)
  const shell = [add(g, body, vinyl('#69d2db', {}, { line }))]
  const slab = add(g, new THREE.BoxGeometry(W - 0.16, 0.14, D - 0.16), vinyl('#f3a79c', { roughness: 0.6 }, { line }), [0, H + 0.02, 0])
  const panel = new RoundedBoxGeometry(W, 0.56, D, 6, 0.09)
  pillow(panel, [0, 0, 0], [cy, 0.28, zf], 0.18)
  shell.push(slab, add(g, panel, vinyl('#8be2e6', {}, { line }), [0, panelY, 0]))

  const cream = vinyl('#fff3e6', { side: THREE.DoubleSide }, { line }), navy = vinyl('#2a5a93', { roughness: 0.35 }, { line })
  const knobs = [-0.84, -0.47].map((x) => {
    const knob = new THREE.Group()
    knob.position.set(x, panelY, zf)
    const cap = lathe([[0, 0.14], [0.1, 0.14], [0.13, 0.125], [0.14, 0.1], [0.145, 0.02], [0.17, 0.015], [0.17, 0]], 40)
    cap.rotateX(Math.PI / 2)
    const top = add(knob, cap, cream), mark = add(knob, new RoundedBoxGeometry(0.03, 0.1, 0.02, 2, 0.008), navy, [0, 0.06, 0.142])
    if (phone) weld(knob, [top, mark], engine.keep).castShadow = false
    g.add(knob)
    return knob
  })
  g.knob = knobs[0]
  g.turnKnob = (kilo) => {
    const a = KNOB_SWEEP / 2 - ((kilo - 1) / 29) * KNOB_SWEEP
    knobs[0].rotation.z = a
  }

  // Display. The same words are in the page as real text.
  const canvas = document.createElement('canvas')
  canvas.width = 1280
  canvas.height = 480
  const pen = canvas.getContext('2d')!, texture = engine.keep(new THREE.CanvasTexture(canvas))
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  pen.scale(2, 2)
  const screen = engine.keep(new THREE.MeshBasicMaterial({ map: texture, color: new THREE.Color(1.15, 1.15, 1.15) }))
  // Small text turns soft when the graphics chip picks its small copies too early.
  screen.onBeforeCompile = (s) => void (s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor *= texture2D( map, vMapUv, -0.8 );'))
  g.show = (kilo, text) => {
    pen.fillStyle = '#0a1b33'
    pen.fillRect(0, 0, 640, 240)
    pen.fillStyle = '#8ff1ff'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.font = `400 ${text ? 124 : 150}px Getai, sans-serif`
    pen.fillText(kilo, 320, text ? 84 : 128)
    if (text) {
      pen.font = '700 62px "Trebuchet MS", sans-serif'
      pen.fillText(text, 320, 190, 600)
    }
    texture.needsUpdate = true
  }
  g.show('5 KG', '')
  g.display = add(g, new THREE.PlaneGeometry(0.72, 0.27), screen, [0.64, panelY, zf + 0.012])
  g.display.castShadow = false
  shell.push(add(g, new RoundedBoxGeometry(0.8, 0.35, 0.04, 3, 0.02), navy, [0.64, panelY, zf - 0.01]))
  if (phone) weld(g, shell, engine.keep)

  // Door on its hinge at the left.
  g.door = new THREE.Group()
  g.door.position.set(-(R + 0.16), cy, zf)
  g.add(g.door)
  const hinge = R + 0.16
  const ring = lathe([[R - 0.06, 0.02], [R - 0.05, 0.11], [R - 0.02, 0.145], [R + 0.04, 0.16], [R + 0.11, 0.145], [R + 0.15, 0.1], [R + 0.165, 0.04], [R + 0.165, -0.01], [R - 0.06, 0.02]], 80)
  ring.rotateX(Math.PI / 2)
  const frame = add(g.door, ring, vinyl('#fff1e4', { side: THREE.DoubleSide }, { line }), [hinge, 0, 0])
  const handle = add(g.door, new RoundedBoxGeometry(0.12, 0.42, 0.1, 4, 0.045), vinyl('#f6a79b', {}, { line }), [hinge + R + 0.07, 0, 0.17])
  if (phone) weld(g.door, [frame, handle], engine.keep)
  const bow = Math.asin((R - 0.05) / 1.35), dome = new THREE.SphereGeometry(1.35, 48, 16, 0, TAU, 0, bow)
  dome.translate(0, -1.35 * Math.cos(bow), 0)
  dome.rotateX(Math.PI / 2)
  const glass = add(g.door, dome, engine.keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: {},
    vertexShader: 'varying vec3 vN, vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vN, vW; ${GLASS_GLSL}`,
  })), [hinge, 0, 0.08])
  glass.castShadow = false
  glass.renderOrder = 5
  const seal = lathe([[R + 0.05, -0.3], [R - 0.04, -0.26], [R - 0.09, -0.18], [R - 0.07, -0.08], [R - 0.1, -0.02], [R - 0.05, 0.04]])
  seal.rotateX(Math.PI / 2)
  add(g, seal, vinyl('#5f8fa8', { side: THREE.DoubleSide, roughness: 0.6 }, { line }), [0, cy, zf])

  // Drum: a steel tube with holes.
  const holes = document.createElement('canvas')
  holes.width = 1024
  holes.height = 256
  const dot = holes.getContext('2d')!
  dot.fillStyle = '#c9d3da'
  dot.fillRect(0, 0, 1024, 256)
  dot.fillStyle = '#59656f'
  for (let y = 0; y < 6; y++) for (let x = 0; x < 40; x++) {
    dot.beginPath()
    dot.arc(x * 25.6 + (y % 2) * 12.8, 22 + y * 42, 5, 0, 7)
    dot.fill()
  }
  const steel = engine.keep(new THREE.CanvasTexture(holes))
  steel.wrapS = THREE.RepeatWrapping
  steel.colorSpace = THREE.SRGBColorSpace
  const tube = new THREE.CylinderGeometry(R, R, 1.4, 48, 1, true)
  tube.rotateX(Math.PI / 2)
  add(g, tube, toy(new THREE.MeshPhysicalMaterial({ color: '#e6eef2', map: steel, roughness: 0.35, metalness: 0.45, side: THREE.BackSide }), { line }), [0, cy, zf - 0.8])
  add(g, new THREE.CircleGeometry(R, 48), toy(new THREE.MeshPhysicalMaterial({ color: '#a9bdc9', roughness: 0.4, metalness: 0.5 }), { line }), [0, cy, zf - 1.45])

  // Water and clothes behind the glass.
  const N = 60, r = R - 0.08, z0 = zf - 0.1, z1 = zf - 1.35
  const front = new THREE.PlaneGeometry(1, 1, N, 1), top = new THREE.PlaneGeometry(1, 1, N, 1)
  const wet = (color: string) => engine.keep(new THREE.MeshPhysicalMaterial({ color, roughness: 0.18, transparent: true, opacity: 0.8, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false })) // two passes would make three.js look up the shader again in every picture
  for (const [geometry, color] of [[front, '#12a6f2'], [top, '#a7ecf2']] as const) {
    const sheet = add(g, geometry, wet(color), [0, cy, 0])
    sheet.castShadow = sheet.receiveShadow = false
    sheet.frustumCulled = false
  }
  g.water = front
  const clothes = [['bundle0', '#fbc4d2', '#ffe4e8'], ['bundle1', '#ffd766', '#fff0b0'], ['bundle2', '#fff6ee', '#ffffff']].map(([name, color, sheen]) => add(g, shapes[name], cloth(color, sheen, {}, { line })))
  const level = (x: number, t: number) => -0.02 + 0.05 * Math.sin(x * 7 + t * 2.6) + 0.025 * Math.sin(x * 15 - t * 3.7) + x * 0.09 * Math.sin(t * 0.8)
  g.spin = (t) => {
    const a = front.attributes.position, b = top.attributes.position
    for (let i = 0; i <= N; i++) {
      const x = -r + (2 * r * i) / N, c = Math.sqrt(Math.max(0, r * r - x * x)), clamp = (y: number) => Math.min(c, Math.max(-c, y)), y = clamp(level(x, t))
      a.setXYZ(i, x, y, z0)
      a.setXYZ(i + N + 1, x, -c, z0)
      b.setXYZ(i, x, clamp(level(x + 0.3, t)), z1)
      b.setXYZ(i + N + 1, x, y, z0)
    }
    a.needsUpdate = b.needsUpdate = true
    clothes.forEach((c, i) => {
      const angle = -t * 1.3 + i * 2.1
      c.position.set(Math.cos(angle) * 0.36, cy + Math.sin(angle) * 0.34, zf - 0.55 - i * 0.12)
      c.rotation.set(angle, angle * 0.7, 0)
    })
  }
  g.spin(0)
  return g
}
const GLASS_GLSL = /* glsl */ `
float box(vec3 d, vec3 c, vec2 s, float soft){ c = normalize(c); float k = dot(d, c); if (k <= 0.02) return 0.0;
  vec3 u = normalize(cross(vec3(0.,1.,0.), c)), v = cross(c, u), p = d / k; vec2 q = abs(vec2(dot(p,u), dot(p,v))) - s + 0.12;
  return 1.0 - smoothstep(-soft, soft, length(max(q, 0.0)) + min(max(q.x,q.y),0.0) - 0.12); }
void main(){ vec3 N=normalize(vN), V=normalize(cameraPosition-vW), R=reflect(-V,N); float f=0.04+0.96*pow(1.-clamp(dot(N,V),0.,1.),4.);
  float s=box(R, vec3(-.55,.62,1.0), vec2(.34,.5), .05), s2=box(R, vec3(.95,.15,.75), vec2(.16,.5), .08);
  gl_FragColor=vec4(vec3(.86,.96,.98)*f*.7+vec3(1.,.99,.97)*(s*.42+s2*.16), clamp(f*.6+s*.30+s2*.1,0.,1.));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

/** Laundry basket with folded towels, origin at the bottom centre. */
export function buildBasket({ materials: m, add, shapes, engine }: Maker, line: WaterLine): THREE.Group {
  const g = new THREE.Group(), W = 2.1, H = 1.2, D = 1.45, thick = 0.07, phone = engine.level === 'phone'
  const wall = (w: number, cols: number) => {
    const s = roundRect(new THREE.Shape(), w, H, 0.06, 0, H / 2), gap = 0.13, cw = (w - 0.26 - gap * (cols - 1)) / cols, ch = (H - 0.34 - gap) / 2
    for (let i = 0; i < cols; i++) for (let j = 0; j < 2; j++) s.holes.push(roundRect(new THREE.Path(), cw, ch, 0.05, -w / 2 + 0.13 + cw / 2 + i * (cw + gap), 0.13 + ch / 2 + j * (ch + gap)))
    const e = new THREE.ExtrudeGeometry(s, { depth: thick, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: phone ? 1 : 3, curveSegments: phone ? 3 : 6, steps: 1 })
    return e.translate(0, 0, -thick / 2)
  }
  const parts: THREE.BufferGeometry[] = [
    wall(W - 0.1, 4).translate(0, 0, D / 2), wall(W - 0.1, 4).translate(0, 0, -D / 2),
    wall(D - 0.1, 3).rotateY(Math.PI / 2).translate(W / 2, 0, 0), wall(D - 0.1, 3).rotateY(Math.PI / 2).translate(-W / 2, 0, 0),
  ]
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) parts.push(new THREE.CapsuleGeometry(0.09, H - 0.1, 6, 16).translate((x * W) / 2 - x * 0.03, H / 2, (z * D) / 2 - z * 0.03))
  parts.push(new RoundedBoxGeometry(W, 0.1, D, 3, 0.04).translate(0, 0.05, 0))
  let all = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))
  const p = all.attributes.position
  for (let i = 0; i < p.count; i++) {
    const s = 0.8 + 0.2 * (p.getY(i) / H)
    p.setX(i, p.getX(i) * s)
    p.setZ(i, p.getZ(i) * s)
  }
  all.computeVertexNormals()
  all = toCreasedNormals(all, 0.7)
  const n = all.attributes.normal, q = all.attributes.position, shade = new Float32Array(q.count * 3), dark = new THREE.Color('#5b7fd8')
  for (let i = 0; i < q.count; i++) {
    const k = (n.getX(i) * q.getX(i)) / 1.1 + (n.getZ(i) * q.getZ(i)) / 0.62 < -0.1 ? Math.min(1, 0.25 + 0.4 * q.getY(i)) : 1
    shade.set([dark.r + (1 - dark.r) * k, dark.g + (1 - dark.g) * k, dark.b + (1 - dark.b) * k], i * 3)
  }
  all.setAttribute('color', new THREE.BufferAttribute(shade, 3))
  pillow(all, [0, 0.6, 0], [1.05, 0.6, 0.72], 0.16)
  const frame = add(g, all, m.vinyl('#4f97f8', { vertexColors: true }, { line }))
  const rim = roundRect(new THREE.Shape(), W + 0.3, D + 0.3, 0.2)
  rim.holes.push(roundRect(new THREE.Path(), W - 0.08, D - 0.08, 0.12))
  const edge = add(g, new THREE.ExtrudeGeometry(rim, { depth: 0.1, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 6, curveSegments: 12 }).rotateX(-Math.PI / 2).translate(0, H - 0.02, 0), m.vinyl('#3f8af6', {}, { line }))
  if (phone) weld(g, [frame, edge], engine.keep)
  const stack: [string, string, number][] = [['#fff6ee', '#ffffff', 0], ['#fbc25a', '#ffe6b0', 0.03], ['#fbc4d2', '#ffe4e8', -0.03], ['#ffd766', '#fff0b0', 0.05], ['#ffe9a4', '#fff4c8', -0.06]]
  const towels = stack.map(([color, sheen, yaw], i) => {
    const towel = add(g, shapes[`towel${i}`], m.cloth(color, sheen, { vertexColors: true }, { line, stripe: 1 }), [i % 2 ? 0.03 : -0.03, 0.88 + i * 0.262, 0.02])
    towel.rotation.y = yaw
    return towel
  })
  if (phone) weld(g, towels, engine.keep)
  add(g, shapes.hang, m.cloth('#7fd5e2', '#d8fbff', {}, { line, stripe: 2 }), [-0.55, 0, 0])
  return g
}

/** T-shirt that moves like cloth. */
export function buildShirt({ materials: m, add, shapes }: Maker, sway: { value: number }, line?: WaterLine, color = '#ffc6dd', print?: Print): THREE.Group {
  const g = new THREE.Group()
  const mesh = add(g, shapes.shirt, m.cloth(color, '#ffe6f0', { vertexColors: true, roughness: 0.78 }, { sway, line, collar: true, print }))
  mesh.customDepthMaterial = m.swayDepth(sway)
  return g
}

/** Loose towel, 1.9 by 1.2, for the drum and under water. */
export function buildTowel({ materials: m, add }: Maker, color: string, sheen: string, sway: { value: number }): THREE.Mesh {
  return add(new THREE.Group(), sheet(1.9, 1.2, 0.045), m.cloth(color, sheen, {}, { sway, stripe: 1 }))
}
/** Thin cloth with two sides and a round edge, fine enough to bend. */
function sheet(w: number, h: number, half: number) {
  const face = (side: number) => {
    const g = new THREE.PlaneGeometry(w, h, 36, 20), p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const edge = Math.min(w / 2 - Math.abs(p.getX(i)), h / 2 - Math.abs(p.getY(i)))
      p.setZ(i, side * half * Math.sqrt(Math.min(1, Math.max(0, edge) / 0.09)))
    }
    if (side < 0) g.setIndex([...g.index!.array].reverse())
    g.computeVertexNormals()
    return g
  }
  return mergeGeometries([face(1), face(-1)])
}
export const buildSock = ({ materials: m, add, shapes }: Maker): THREE.Mesh => add(new THREE.Group(), shapes.sock, m.cloth('#fff3ea', '#ffffff', { vertexColors: true }))

export type Buoy = THREE.Group & { lamp: (on: number) => void }
/** Toy buoy, origin at the water line. The lamp is lit while the shop is open. */
export function buildBuoy({ materials: m, add, engine }: Maker, colors: { float: string; tower: string; band: string }, line: WaterLine): Buoy {
  const g = new THREE.Group() as Buoy
  const parts = [
    add(g, lathe([[0, -0.5], [0.72, -0.48], [1.0, -0.3], [1.1, 0], [1.02, 0.27], [0.8, 0.42], [0, 0.46]], 56), m.vinyl(colors.float, {}, { line })),
    add(g, lathe([[1.075, -0.13], [1.16, -0.1], [1.19, 0], [1.16, 0.1], [1.07, 0.13]], 56), m.vinyl('#fff1e4', { side: THREE.DoubleSide }, { line })),
    add(g, lathe([[0.62, 0.4], [0.56, 0.6], [0.36, 1.75], [0.33, 1.9], [0, 1.94]], 40), m.vinyl(colors.tower, {}, { line })),
    add(g, lathe([[0.535, 0.86], [0.565, 0.88], [0.5, 1.26], [0.468, 1.26]], 40), m.vinyl(colors.band, { side: THREE.DoubleSide }, { line })),
    add(g, lathe([[0.3, 1.9], [0.42, 1.93], [0.44, 2.0], [0.3, 2.06]], 40), m.vinyl('#2a5a93', { side: THREE.DoubleSide }, { line })),
  ]
  const bulb = engine.keep(new THREE.MeshPhysicalMaterial({ color: '#fff4d8', roughness: 0.25, emissive: new THREE.Color('#ffc94f'), emissiveIntensity: 0 }))
  add(g, new THREE.SphereGeometry(0.27, 32, 20), bulb, [0, 2.22, 0])
  parts.push(add(g, new THREE.TorusGeometry(0.17, 0.045, 12, 32), m.vinyl('#2a5a93', {}, { line }), [0, 2.62, 0]))
  if (engine.level === 'phone') {
    // Some of the parts are open at the back, so the whole has to show both sides.
    ;(weld(g, parts, engine.keep).material).side = THREE.DoubleSide
  }
  const glow = new THREE.Mesh(engine.keep(new THREE.PlaneGeometry(2, 2)), engine.keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uOn: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv*2.-1.; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); c.xyz+=vec3(position.xy*1.15, .35); gl_Position=projectionMatrix*c; }',
    fragmentShader: 'varying vec2 vUv; uniform float uOn; void main(){ float r=length(vUv); gl_FragColor=vec4(vec3(1.,.72,.32), pow(max(0.,1.-r),2.4)*.75*uOn); }',
  })))
  glow.position.y = 2.22
  glow.renderOrder = 12
  glow.layers.set(1)
  g.add(glow)
  g.lamp = (on) => {
    bulb.emissiveIntensity = on * 1.6
    glow.material.uniforms.uOn.value = on
  }
  return g
}
