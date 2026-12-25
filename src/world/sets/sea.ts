// The sea: hero, price counter, two shops at sunset, and the clean shirt at the end.
import * as THREE from 'three'
import { createBubbles, createGlints, createLensBubbles, type Bubble } from '../bubbles.ts'
import { BIG, createBubbleToy, type Direction } from '../../lib/bubble.ts'
import { createStamp } from '../../trip/stamp.ts'
import { daylight } from '../daylight.ts'
import type { Engine } from '../engine.ts'
import { studio, type Rest } from '../engine.ts'
import { createRandom, createSuds, Foam, foamMaterial } from '../foam.ts'
import { createBurst, createFilm } from '../film.ts'
import { agungFor } from '../far.ts'
import { createClouds, createMountAgung, createSky } from '../land.ts'
import { clock, waterLine, type WaterLine } from '../materials.ts'
import { buildBasket, buildBuoy, buildMachine, buildShirt, createMaker, step, type Shapes } from '../models.ts'
import { createMoons } from '../moons.ts'
import { createPrint } from '../print.ts'
import { actAt, buoysFor, SEA_NEAR, seaShift, SHIRT_END, type Shot } from '../rig.ts'
import { createNearMap, nearView } from '../near.ts'
import { floatOn, seaHeight, type Float } from '../sea.ts'
import { dropRing } from '../touch.ts'
import { WATER_FRAG, WATER_VERT } from '../water.ts'

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const v4 = (x: number, y: number, z: number, w: number) => new THREE.Vector4(x, y, z, w)
type Thing = { object: THREE.Object3D; line: WaterLine; at: Float; a: THREE.Vector4; ah: THREE.Vector3; b: THREE.Vector4; bh: THREE.Vector3; tint: THREE.Color }

const WIDE = {
  machine: { x: -1.75, z: 0.2, draft: 0.5, tilt: 0.55, rest: [0.02, 0.32, 0.05], reach: 1.1 },
  shirt: { x: 1.65, z: 1.7, draft: -0.3, tilt: 1, rest: [-0.72, 0.05, 0.16], reach: 0.8 },
  basket: { x: 4.6, z: -0.4, draft: 0.42, tilt: 0.8, rest: [0.04, -0.42, -0.06], reach: 0.9 },
} satisfies Record<string, Float>
/** Tall screens: the three stand behind each other instead of side by side. */
const TALL: typeof WIDE = {
  machine: { ...WIDE.machine, x: 0.3, z: 0.2 },
  shirt: { ...WIDE.shirt, x: 1.95, z: 6.7, rest: [-1.12, 0.05, 0.12], draft: -0.12 },
  basket: { ...WIDE.basket, x: 3.0, z: -4.2 },
}

const FRONT: Direction = [0, 0.15, 0.99]
/** When and where the drops of the burst bubble fall into the sea, and how hard. */
const FALLEN = [[0.5, 0.1, 0.2, 0.13], [0.62, -1.1, 0.7, 0.05], [0.7, 0.9, 1.1, 0.05], [0.82, -0.4, 1.5, 0.04], [0.95, 1.5, -0.2, 0.04]] as const

export async function createSea(engine: Engine, shapes: Shapes, aspect: number, rest: Rest, calm: boolean) {
  const { keep, level, foam, ripple } = engine, full = level === 'full', tall = aspect < 0.85, share = full ? 1 : 0.34
  const random = createRandom(7), { next, range } = random
  const layout = tall ? TALL : WIDE
  const scene = new THREE.Scene()
  scene.environment = studio(engine, { top: '#f4fbfb', mid: '#fbeee6', bottom: '#cfe3dd', cards: [
    { color: '#fff8ef', intensity: 5.2, pos: [-9, 9, 9], size: [11, 8] },
    { color: '#ffffff', intensity: 3.2, pos: [1, 14, 3], size: [14, 5] },
    { color: '#ffd8c6', intensity: 4.2, pos: [13, 6, -5], size: [6, 12] },
    { color: '#c9f4f4', intensity: 2.4, pos: [-13, 3, -7], size: [5, 10] },
  ] })
  await rest()
  const sun = new THREE.DirectionalLight('#fff0dc', 2.1)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(1024)
  Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: tall ? 7.5 : 4.6, bottom: tall ? -7.5 : -4.6, near: 4, far: 34 })
  sun.shadow.radius = full ? 4.5 : 3
  sun.shadow.blurSamples = 12
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.03
  scene.add(sun, sun.target)

  const maker = createMaker(engine, shapes, 'sea'), { materials } = maker
  const lines = Array.from({ length: 5 }, waterLine)
  const sway = { value: 1 }, swayEnd = { value: 0.55 }
  const machine = buildMachine(maker, lines[0])
  await rest()
  const shirt = buildShirt(maker, sway, lines[1]), basket = buildBasket(maker, lines[2])
  await rest()
  const toys = new THREE.Group()
  toys.add(machine, shirt, basket)
  const buoyA = buildBuoy(maker, { float: '#69d2db', tower: '#fff1e4', band: '#2c9fd6' }, lines[3]), buoyB = buildBuoy(maker, { float: '#ff9fb8', tower: '#fff1e4', band: '#ef6f8d' }, lines[4])
  buoyA.add(sign(engine, '1', '#0b62a8'))
  buoyB.add(sign(engine, '2', '#c23b61'))
  // The clean shirt never touches the water, so its water line lies far below.
  const dry: WaterLine = { value: v3(-99, 0, 0) }
  const print = createPrint(engine), dryMaker = createMaker(engine, shapes, 'dry'), clean = buildShirt(dryMaker, swayEnd, dry, '#ffffff', print.uniforms)
  const shops = new THREE.Group()
  shops.add(buoyA, buoyB, clean)
  scene.add(toys, shops)
  await rest()

  const thing = (object: THREE.Object3D, line: WaterLine, at: Float, a: number[], ah: number[], b: number[], bh: number[], tint: string): Thing =>
    ({ object, line, at: { ...at }, a: v4(a[0], a[1], a[2], a[3]), ah: v3(ah[0], ah[1], ah[2]), b: v4(b[0], b[1], b[2], b[3]), bh: v3(bh[0], bh[1], bh[2]), tint: new THREE.Color(tint) })
  const M = thing(machine, lines[0], layout.machine, [0, 1.47, 0, 0.12], [1.15, 1.47, 0.95], [0, 1.47, 0, 0.12], [1.15, 1.47, 0.95], '#69d2db')
  const S = thing(shirt, lines[1], layout.shirt, [0, -0.05, 0, 0.2], [0.74, 1.04, 0.23], [0, 0.35, 0, 0.18], [1.15, 0.42, 0.2], '#ffb4cc')
  const B = thing(basket, lines[2], layout.basket, [0, 0.6, 0, 0.1], [0.94, 0.62, 0.66], [0, 1.2, 0, 0.1], [0.92, 1.05, 0.63], '#4f97f8')
  const spots = buoysFor(aspect), buoy = { draft: -0.02, tilt: 0.75, rest: [0, 0, 0] as [number, number, number], reach: 0.9 }
  const round = [[0, 0, 0, 0.48], [1.1, 0.48, 1.1], [0, 1.2, 0, 0.3], [0.45, 1.5, 0.45]]
  const A1 = thing(buoyA, lines[3], { ...buoy, ...spots[0] }, round[0], round[1], round[2], round[3], '#8edce2')
  const A2 = thing(buoyB, lines[4], { ...buoy, ...spots[1] }, round[0], round[1], round[2], round[3], '#ffb3c6')
  const C = thing(clean, dry, { x: SHIRT_END.x, z: SHIRT_END.z, draft: 0, tilt: 0, rest: [0, 0, 0], reach: 1 }, [0, 0, 0, 1.7], [1.7, 1.7, 1.7], [0, 0, 0, 1.7], [1.7, 1.7, 1.7], '#ffc6dd')
  const acts = { toys: [M, S, B], shops: [A1, A2, C] }

  // The sea itself: a grid shaped like the view, dense near and wide far away.
  const geometry = keep(new THREE.PlaneGeometry(1, 1, full ? 200 : tall ? 84 : 120, full ? 250 : 184)), grid = geometry.attributes.position
  for (let i = 0; i < grid.count; i++) {
    const z = SEA_NEAR - 79 * (grid.getY(i) + 0.5) ** 1.75
    grid.setXYZ(i, grid.getX(i) * 2 * (5.2 + (15 - z) * 0.74), 0, z)
  }
  const uniforms = {
    ...clock, ...daylight, uNear: { value: 0.5 }, uFar: { value: 120 }, uRes: { value: new THREE.Vector2(1, 1) }, uVP: { value: new THREE.Matrix4() }, uAt: { value: new THREE.Vector2(1.2, 0) },
    tScene: { value: null as THREE.Texture | null }, tDepth: { value: null as THREE.Texture | null }, tFoam: { value: foam }, tRipple: { value: ripple }, uZone: { value: v4(0, 0, 1, 1) },
    uInv: { value: [0, 1, 2].map(() => new THREE.Matrix4()) }, uA: { value: [M.a, S.a, B.a] }, uAh: { value: [M.ah, S.ah, B.ah] }, uB: { value: [M.b, S.b, B.b] }, uBh: { value: [M.bh, S.bh, B.bh] }, uTint: { value: [M.tint, S.tint, B.tint] },
  }
  const nearMap = full ? null : createNearMap(engine, uniforms)
  const water = new THREE.Mesh(geometry, keep(new THREE.ShaderMaterial({ uniforms: full ? uniforms : { ...uniforms, ...nearView }, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, defines: full ? {} : { PHONE: '' } })))
  water.frustumCulled = false
  water.layers.set(1)
  const sky = createSky(engine)
  const clouds = createClouds(engine, random, [[13.5, -34, 5.2, 3.1], [21.5, -38, 6, 4.0], [-17, -38, 6.5, 1.25], [-6.5, -42, 4.5, 0.8]])
  const cloudsEvening = createClouds(engine, random, [[-26, -46, 8, 2.2], [36, -44, 8, 3.2], [52, -50, 9, 2.4]])
  const agung = createMountAgung(engine), agungSpot = agungFor(aspect)
  scene.add(water, sky, clouds, cloudsEvening, agung.mountain)
  await rest()

  // Foam
  const white = foamMaterial(materials, engine), suds = createSuds(engine, white, machine.water, 1.15, random)
  machine.add(suds.mesh)
  const near = (x: number, z: number, cx: number, cz: number, r: number) => step(r, 0.1, Math.hypot(x - cx, z - cz))
  const foamToys = new Foam(random, share)
    .ring(machine, 1.13, 0.94, 0.5, 340, (x, z) => 0.16 + 0.84 * Math.max(near(x, z, -1.1, 0.9, 1.3), near(x, z, 1.15, 0.7, 1) * 0.95))
    .ring(shirt, 0.72, 0.22, -0.42, 150, (x, z) => (z < 0 ? 0.2 : 0.3) + 0.7 * step(0.7, 0.1, Math.abs(x + 0.55)))
    .ring(basket, 0.93, 0.65, 0.42, 230, (x, z) => 0.18 + 0.82 * Math.max(near(x, z, 0.9, 0.7, 1.1), near(x, z, -0.95, 0.6, 0.9) * 0.8))
  for (const [x, z, s, n] of [[-4.6, 3.6, 0.6, 60], [4.9, 4.0, 0.7, 80], [0.2, 4.9, 0.36, 34], [-5.4, -2.2, 0.8, 50], [1.5, -3.6, 0.8, 44], [8.6, -2.6, 0.8, 44], [7.2, 1.4, 0.45, 36]]) foamToys.raft(x, z, s, n)
  foamToys.build(engine, white)
  const patch = (x: number, z: number) => 0.22 + 0.78 * near(x, z, -0.8, 0.8, 1.2)
  const foamShops = new Foam(random, share).ring(buoyA, 0.86, 0.86, 0.02, 210, patch).ring(buoyB, 0.86, 0.86, 0.02, 210, patch)
  for (const [x, z, s, n] of [[-4.2, 4.2, 0.6, 46], [2.6, 3.8, 0.6, 50], [8.6, 2.4, 0.7, 50], [12.4, 3.6, 0.7, 50], [SHIRT_END.x - 2.6, 3.2, 0.7, 56], [SHIRT_END.x + 2.2, 2.4, 0.8, 60], [SHIRT_END.x - 0.4, 1.4, 1.1, 90]]) foamShops.raft(x, z, s, n)
  foamShops.build(engine, white)
  toys.add(foamToys.mesh)
  shops.add(foamShops.mesh)
  await rest()

  // Soap bubbles
  const rising = (sources: number[][], count: number): Bubble[] => Array.from({ length: count }, (_, i) => {
    const [x, z] = sources[i % sources.length], big = next()
    return { x: x + range(-0.7, 0.7), z: z + range(-0.6, 0.6), r: 0.045 + 0.2 * big ** 3 + 0.03 * next(), top: range(2.2, 5.4), seed: next(), speed: 1 / range(11, 22), drift: range(-0.5, 0.9) }
  })
  const resting = (list: { at: Float; hx: number; hz: number }[], count: number): Bubble[] => Array.from({ length: count }, (_, i) => {
    const { at, hx, hz } = list[i % list.length], a = range(-0.5, 3.6), yaw = at.rest[1], x = Math.cos(a) * hx, z = Math.abs(Math.sin(a)) * hz, r = 0.05 + 0.15 * next() ** 1.5
    return { x: at.x + x * Math.cos(yaw) + z * Math.sin(yaw), z: at.z - x * Math.sin(yaw) + z * Math.cos(yaw), r, top: r * 0.45 + 0.06 * next(), seed: next(), speed: 0, drift: 0, rest: true }
  })
  const toySources = tall ? [[-1.4, 1.4], [1.7, 1.5], [0.8, 6.9], [3.1, 6.6], [2.2, -3], [4.4, -3.4]] : [[-3.2, 1.4], [-0.5, 1.5], [0.6, 2.2], [2.9, 1.8], [3.5, 0.6], [5.9, 0.6], [-5.0, 2.6], [6.6, -1.5], [1.8, -2.2]]
  toys.add(createBubbles(engine, [...rising(toySources, full ? 46 : 18), ...resting([{ at: layout.machine, hx: 1.3, hz: 1.1 }, { at: layout.shirt, hx: 0.85, hz: 0.55 }, { at: layout.basket, hx: 1.15, hz: 0.85 }], full ? 60 : 18)], daylight, 'sea', !tall))
  const e = SHIRT_END
  shops.add(createBubbles(engine, [...rising([[spots[0].x + 1, spots[0].z + 1], [spots[1].x - 1, spots[1].z + 1], [e.x - 2.4, e.z + 0.5], [e.x + 2.2, e.z], [e.x + 1, e.z - 2], [e.x - 1.4, e.z - 2]], full ? 34 : 16), ...resting([{ at: A1.at, hx: 1.2, hz: 1.2 }, { at: A2.at, hx: 1.2, hz: 1.2 }], full ? 24 : 10)], daylight, 'sea'))
  const toy = createBubbleToy(), film = createFilm(engine, daylight, BIG, 0.62, 11), burst = createBurst(engine, daylight, BIG, next), moons = createMoons(engine, dryMaker, daylight, tall)
  const around = new THREE.Group()
  around.add(film.group, burst.mesh, moons.group)
  shops.add(around)

  const glints = createGlints(engine, Array.from({ length: full ? 70 : 30 }, () => {
    const z = 7 - 22 * next() ** 1.1, w = 3 + (14.2 - z) * 0.45
    return [1.2 + range(-w, w), z, range(0.06, 0.17) * (1 + (7 - z) * 0.03), next()] as [number, number, number, number]
  }))
  const lens = createLensBubbles(engine)
  scene.add(glints, lens.mesh)
  scene.updateMatrixWorld()

  const cleanAt = v3(e.x, 0, e.z), out = v3(0, 0, 0), globe = new THREE.Sphere(), hit = v3(0, 0, 0)
  /** The shirt has come up, so the bubble is there to play with. idle: seconds since it was last touched. */
  let up = false, idle = 0, popped = false, toEnd = 0
  const stamp = createStamp()
  const front = (object: THREE.Object3D, x: number, y: number, z: number) => object.localToWorld(out.set(x, y, z))
  let act: 'toys' | 'shops' = 'toys'
  return {
    scene, uniforms, machine, lens, water,
    /** Moves everything to time t and shot s. Has to run before the camera is placed: that may ride on the machine. */
    update(t: number, p: number, s: Shot) {
      act = actAt(p)
      toys.visible = clouds.visible = act === 'toys'
      shops.visible = cloudsEvening.visible = agung.mountain.visible = act === 'shops'
      const list = acts[act]
      uniforms.uA.value = list.map((i) => i.a)
      uniforms.uAh.value = list.map((i) => i.ah)
      uniforms.uB.value = list.map((i) => i.b)
      uniforms.uBh.value = list.map((i) => i.bh)
      uniforms.uTint.value = list.map((i) => i.tint)
      if (act === 'toys') {
        M.at.draft = layout.machine.draft - s.lift
        S.at.x = layout.shirt.x + s.apart * 7
        B.at.x = layout.basket.x + s.apart * 4
        B.at.z = layout.basket.z - s.apart * 3
        floatOn(machine, t, M.at, s.calm, s.lean)
        floatOn(shirt, t, S.at)
        floatOn(basket, t, B.at)
        machine.door.rotation.y = -s.door * 1.95
        machine.spin(t)
      } else {
        floatOn(buoyA, t, A1.at)
        floatOn(buoyB, t, A2.at)
        // Comes up out of the sea and hangs in the air, a little push up and down.
        const h = seaHeight(e.x, e.z, t), high = 2.15 + Math.sin(t * 0.8) * 0.07
        cleanAt.y = h * 0.35 * s.rise - 2.6 + s.rise * (2.6 + high)
        const { now } = toy, risen = Math.min(1, s.rise)
        clean.position.copy(cleanAt)
        clean.position.y += now.jump
        clean.position.x -= now.yaw * 0.16 // the hand pushes it away a little
        clean.rotation.set(Math.sin(t * 0.55) * 0.05 + now.pitch, Math.sin(t * 0.42) * 0.1 + (1 - risen) * 1.2 + now.yaw + now.spin, Math.sin(t * 0.63) * 0.04 - now.yaw * 0.12)
        swayEnd.value = 0.55 + now.flap * 1.5
        up = s.rise > 0.9
        clean.visible = around.visible = s.rise > 0.001
        toEnd = step(5.72, 6.12, p)
        print.show(now, stamp.now)
        C.tint.copy(print.dye(now))
        film.show(cleanAt, now)
        burst.show(cleanAt, now.axis, now.age)
        moons.show(cleanAt, t, risen)
      }
      scene.updateMatrixWorld()
      list.forEach((i, k) => {
        uniforms.uInv.value[k].copy(i.object.matrixWorld).invert()
        if (i.line !== dry) { // the sea around the thing as a flat, tilted plane
          const { x, z, reach: r } = i.at, sx = (seaHeight(x + r, z, t) - seaHeight(x - r, z, t)) / (2 * r), sz = (seaHeight(x, z + r, t) - seaHeight(x, z - r, t)) / (2 * r)
          i.line.value.set(seaHeight(x, z, t) - sx * x - sz * z, sx, sz)
        }
      })
      const xs = list.map((i) => i.at.x), zs = list.map((i) => i.at.z), x0 = Math.min(...xs) - 3.4, x1 = Math.max(...xs) + 3.4, z0 = Math.min(...zs) - 3.4, z1 = Math.max(...zs) + 3.4
      uniforms.uZone.value.set((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2)
      const foamNow = act === 'toys' ? foamToys : foamShops
      foamNow.update(t)
      if (act === 'toys') suds.update(t)
    },
    /** Lets time pass for the bubble and the stamp, in seconds as they are, not in those of the slow sea. */
    play(dt: number, p: number) {
      stamp.pass(p - 6, dt)
      const age = toy.now.age
      toy.pass(dt)
      moons.pass(dt)
      // The drops arrive on the water.
      if (toy.now.age >= 0) for (const [when, x, z, strength] of FALLEN) if (age < when && toy.now.age >= when) dropRing(e.x + x, e.z + z, strength)
      idle = up && !popped ? idle + dt : 0
      // Shows by itself that it can be touched, until somebody has done it.
      if (idle > (calm ? 9 : 4.5)) {
        idle = 0
        toy.nudge()
      }
    },
    /** Where a line from the eye meets the big bubble, seen from its middle. */
    bubbleUnder(ray: THREE.Ray): Direction | null {
      if (act !== 'shops' || !up || !ray.intersectSphere(globe.set(cleanAt, BIG), hit)) return null
      hit.sub(cleanAt).divideScalar(BIG)
      return [hit.x, hit.y, hit.z]
    },
    /** A hand over the water. null: there is none. Tells whether it is on a bubble. */
    hand(ray: THREE.Ray | null): boolean {
      const under = ray && this.bubbleUnder(ray)
      toy.aim(under)
      return moons.aim(ray && up && act === 'shops' && !under ? ray : null) || !!under
    },
    /** No ray: from the keyboard, in the middle. False: nothing was hit, or the last pop still runs. */
    pop(ray?: THREE.Ray): 'pop' | 'poke' | null {
      const under = ray ? this.bubbleUnder(ray) : act === 'shops' && up ? FRONT : null
      if (!under) return ray && up && act === 'shops' && moons.poke(ray) ? 'poke' : null
      if (!stamp.landed) return 'poke'
      popped = true
      if (!toy.pop(under)) return null
      moons.blow()
      return 'pop'
    },
    /** True once when the stamp has come down. */
    landed: () => toy.landed(),
    /** After the camera has its place. */
    look(camera: THREE.PerspectiveCamera, s: Shot) {
      agung.look(camera.position, agungSpot.shops + (agungSpot.end - agungSpot.shops) * toEnd, 1 + (agungSpot.high - 1) * toEnd)
      const { x } = camera.position, middle = act === 'toys' ? 1.2 : x
      uniforms.uAt.value.set(x, act === 'shops' ? seaShift(camera.position.z) : 0)
      ;(glints.material as THREE.ShaderMaterial).uniforms.uAt.value.set(act === 'toys' ? 0 : x - 1.2, 0)
      uniforms.uNear.value = camera.near
      uniforms.uFar.value = camera.far
      uniforms.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      sun.color.copy(daylight.uSunCol.value)
      sun.intensity = 2.1 + s.day * 0.5
      sun.target.position.set(middle, 0.4, tall ? 1.2 : 0.4)
      sun.position.copy(daylight.uSun.value).multiplyScalar(17).add(sun.target.position)
      scene.environmentIntensity = 0.6 - s.day * 0.12
      lens.uniforms.uSeen.value = s.lens
      lens.mesh.visible = s.lens > 0.01
    },
    /** Looks at the things from above, for phones. After update() and look(). */
    above() {
      nearMap?.draw(acts[act].map(({ object }) => object.position))
    },
    lamps(a: boolean, b: boolean) {
      buoyA.lamp(a ? 1 : 0)
      buoyB.lamp(b ? 1 : 0)
    },
    point: {
      bubble: () => out.copy(cleanAt),
      buoyA: () => front(buoyA, 0, 1, 0),
      buoyB: () => front(buoyB, 0, 1, 0),
      // Under the upper arc of the rings on top.
      ringA: () => front(buoyA, 0, 2.7, 0),
      ringB: () => front(buoyB, 0, 2.7, 0),
      display: () => front(machine, 0.64, 2.65, 0.96),
      knob: () => front(machine, -0.84, 2.65, 1.05),
    },
  }
}
export type SeaSet = ReturnType<typeof createSea>

/** Big number on the tower of a buoy, painted on a bent sheet. */
function sign({ keep }: Engine, text: string, color: string) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const pen = canvas.getContext('2d')!
  pen.fillStyle = color
  pen.font = '400 220px Getai, sans-serif'
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.fillText(text, 128, 140)
  const map = keep(new THREE.CanvasTexture(canvas))
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  const mesh = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.378, 0.47, 0.52, 20, 1, true, -0.62, 1.24)), keep(new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 })))
  mesh.position.y = 1.55
  mesh.renderOrder = 1
  return mesh
}
