// The whole trip as one object: give it time and progress, it draws the picture.
import * as THREE from 'three'
import { setDaylight } from './daylight.ts'
import { createEngine, type Engine, type Level, type Rest } from './engine.ts'
import { clock } from './materials.ts'
import type { Shapes } from './models.ts'
import { floodLine } from '../lib/flood.ts'
import type { Lens } from '../lib/lens.ts'
import { createTurns, settled } from '../lib/pace.ts'
import type { Stroke } from '../lib/words.ts'
import type { Way } from '../trip/steps.ts'
import type { WordPicture, WordPlace } from '../ui/words.ts'
import { createFloodPass } from './flood.ts'
import { createGlass } from './glass.ts'
import { createPost } from './post.ts'
import { createRope } from './rope.ts'
import { createRig, setAt, type Free, type Place, type Rig } from './rig.ts'
import { createRingField } from './rings.ts'
import { seaUnder, swell, waveAt } from './sea.ts'
import { createDeep } from './sets/deep.ts'
import { createDrum } from './sets/drum.ts'
import { createSea } from './sets/sea.ts'
import { aimPush, dropRing, moveTouch, stillWater } from './touch.ts'
import { createWipe } from './wipe.ts'
import { createWordPass } from './words.ts'

export { loadShapes } from './models.ts'
export type { Free, Level }
export type Input = {
  progress: number
  kilo: number
  display: { kilo: string; line: string }
  open: [first: boolean, second: boolean]
  /** Mouse, -1 to 1, for a slight lean of the camera. */
  lean: { x: number; y: number }
  /** The mouse is on the water, not on a card or button: it pushes the sea down a little. */
  push: boolean
  /** A finger on the screen, -1 to 1. It presses the bubble like the mouse does. */
  finger: readonly [x: number, y: number] | null
  /** How fast splashes and the hollow run, 1 = normal. */
  hand: number
  /** Water between two places after a jump. keep: this picture is the last one of the old place. */
  flood: { way: Way; at: number } | null
  keep: boolean
  /** The visitor wants less motion. */
  calm: boolean
  /** Titles on the water, and the hand that stirs them. */
  words: { places: readonly WordPlace[]; stroke: Stroke | null; steps: number; strength: number }
  /** Glass of the page that lies over the picture. */
  lenses: readonly Lens[]
  /** Ropes over it, as points with x, y and how clear. */
  ropes: readonly (readonly (readonly number[])[])[]
}
export type PointName = 'bubble' | 'buoyA' | 'buoyB' | 'ringA' | 'ringB' | 'display' | 'knob'

/** How often the start rests: 4 in build, 6 in the sea, 1 each in drum and deep, 6 in warm, about 9 in pace. */
const RESTS = 27
/** A card, the menu and a button, to have the glass ready and counted before any is seen. */
const SAMPLE: Lens[] = [[10, 200, 340, 380, 24, 1], [10, 600, 340, 60, 30, 0], [28, 520, 300, 48, 24, 0]].map(([x, y, w, h, round, soft]) => ({ x, y, w, h, round, rim: 22, bend: 30, soft, alpha: 1 }))

/** Builds the world in small steps. onPart hears 0 to 1, stopped() ends the work early. */
export async function createWorld(canvas: HTMLCanvasElement, shapes: Shapes, level: Level, aspect: number, onPart: (part: number) => void, stopped: () => boolean, calm = false, light = 0) {
  const engine = createEngine(canvas, level, light)
  let rests = 0
  const rest: Rest = async () => {
    onPart(Math.min(1, ++rests / RESTS))
    await new Promise<void>((done) => setTimeout(done))
    if (stopped()) throw new Error('stopped')
  }
  try {
    return await build(engine, shapes, level, aspect, rest, calm)
  } catch (error) {
    engine.dispose()
    engine.renderer.forceContextLoss()
    throw error
  }
}

async function build(engine: Engine, shapes: Shapes, level: Level, aspect: number, rest: Rest, calm: boolean) {
  const { renderer } = engine
  await rest()
  const camera = new THREE.PerspectiveCamera(30, aspect, 0.5, 120)
  const sea = await createSea(engine, shapes, aspect, rest, calm)
  await rest()
  const drum = await createDrum(engine, shapes, aspect, rest)
  await rest()
  const deep = await createDeep(engine, shapes, aspect, rest)
  await rest()
  const scenes: Record<Place, THREE.Scene> = { sea: sea.scene, drum: drum.scene, deep: deep.scene }
  const post = level === 'full' ? createPost(engine) : null, wipe = createWipe(engine), glass = createGlass(engine), field = createRingField(engine), flooding = createFloodPass(engine), letters = createWordPass(engine), rope = createRope(engine)
  if (post) {
    sea.uniforms.tScene.value = post.below.texture
    sea.uniforms.tDepth.value = post.depthBelow
  }
  let sized: Parameters<typeof world.resize> | null = null
  let rig: Rig | null = null, place: Place = 'sea', shown = '', ratio = aspect, size = { w: 1, h: 1 }
  const lean = { x: 0, y: 0 }, turns = createTurns()
  const from = new THREE.Vector3(), to = new THREE.Vector3(), eye = new THREE.Vector3(), rideTurn = new THREE.Quaternion(), freeTurn = new THREE.Quaternion(), look = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0)
  const ray = new THREE.Raycaster(), spot = new THREE.Vector2(), ball = new THREE.Sphere(), hit = new THREE.Vector3()

  const placeCamera = (s: ReturnType<Rig['at']>) => {
    camera.fov = s.fov
    camera.near = s.near
    camera.position.set(s.px + lean.x * 0.8, s.py + lean.y * 0.3, s.pz)
    freeTurn.setFromRotationMatrix(look.lookAt(camera.position, to.set(s.lx, s.ly, s.lz), up))
    if (s.lock > 0) {
      const { machine } = sea
      from.set(s.mx + lean.x * 0.25, s.my + lean.y * 0.1, s.mz)
      rideTurn.setFromRotationMatrix(look.lookAt(from, to.set(s.nx, s.ny, s.nz), up)).premultiply(machine.quaternion)
      camera.position.lerp(machine.localToWorld(eye.copy(from)), s.lock)
      freeTurn.slerp(rideTurn, s.lock)
    }
    camera.quaternion.copy(freeTurn)
  }
  /** Puts the middle of the picture at x, y of the screen instead of in its centre. */
  const project = (x: number, y: number) => {
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[8] = -x
    camera.projectionMatrix.elements[9] = -y
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
  }

  /** The line from the eye through x, y of the screen, -1 to 1. */
  const through = (x: number, y: number) => {
    ray.setFromCamera(spot.set(x, y), camera)
    return ray.ray
  }
  /** The place on the water under x, y of the screen. */
  const onWater = (x: number, y: number) => {
    const { origin, direction } = through(x, y)
    return seaUnder(origin, direction, clock.uTime.value)
  }
  stillWater()

  const world = {
    level,
    resize(w: number, h: number, dpr: number, free: { counter: Free; end: Free }) {
      // Only another sharpness: the way of the camera stays the same.
      const same = !!sized && sized[0] === w && sized[1] === h && sized[3] === free
      sized = [w, h, dpr, free]
      // In one go: size and dots one after the other would make the canvas twice.
      renderer.setDrawingBufferSize(w, h, dpr)
      size = { w: Math.max(2, Math.floor(w * dpr)), h: Math.max(2, Math.floor(h * dpr)) }
      ratio = w / h
      camera.aspect = ratio
      post?.resize(size.w, size.h)
      glass.resize(w, h, size)
      flooding.resize(size.w, size.h)
      letters.resize(w, h)
      rope.resize(w, h, size.w / w)
      sea.uniforms.uRes.value.set(size.w, size.h)
      sea.lens.uniforms.uAspect.value = ratio
      turns.fresh()
      if (rig && same) return
      rig?.dispose()
      rig = createRig({ aspect: ratio, ...free })
    },
    frame(t: number, dt: number, { progress: p, kilo, display, open, lean: want, push, finger, hand, flood, keep, calm, words, lenses, ropes }: Input) {
      if (!rig) return
      const s = rig.at(p), ease = 1 - Math.exp(-dt * 3)
      lean.x += (want.x - lean.x) * ease
      lean.y += (want.y - lean.y) * ease
      clock.uTime.value = t
      moveTouch(dt * hand)
      sea.play(dt, p)
      swell.value = s.swell
      place = setAt(p)
      // Phones share out the heavy work. Things move slowly here, nobody sees it.
      const turn = level === 'full' ? { shadows: true, glass: true } : turns(place, lenses.length > 0)
      sea.lens.uniforms.uLean.value.set(lean.x, lean.y)
      if (place === 'sea') {
        setDaylight(s.day)
        const text = `${display.kilo}|${display.line}`
        if (text !== shown) {
          shown = text
          sea.machine.show(display.kilo, display.line)
        }
        sea.machine.turnKnob(kilo)
        sea.lamps(open[0], open[1])
        sea.update(t, p, s)
        placeCamera(s)
        project(s.sx, s.sy)
        sea.look(camera, s)
        const held = sea.hand(finger ? through(...finger) : push ? through(want.x, want.y) : null), under = push && !held ? onWater(want.x, want.y) : null
        aimPush(under && under.x, under?.z)
        field.draw(camera.position.x, camera.position.z - 14)
        if (turn.glass) sea.above()
      } else {
        aimPush(null)
        camera.fov = rig.fov
        camera.near = 0.12
        const set = place === 'drum' ? drum : deep
        set.update(t, p)
        set.look(camera, p, lean)
        project(0, 0)
      }
      const scene = scenes[place]
      renderer.shadowMap.needsUpdate = place !== 'deep' && turn.shadows
      if (post) {
        if (place === 'sea') {
          camera.layers.set(0)
          renderer.setRenderTarget(post.below)
          renderer.render(scene, camera)
          renderer.shadowMap.needsUpdate = false
        }
        camera.layers.enableAll()
        renderer.setRenderTarget(post.main)
        renderer.render(scene, camera)
        renderer.shadowMap.needsUpdate = false
        post.run(camera, place === 'sea' ? s : { blurNear: 0, blurFar: place === 'deep' ? 0.6 : 0 })
      } else {
        camera.layers.enableAll()
        renderer.setRenderTarget(null)
        renderer.render(scene, camera)
      }
      letters.stir(words.stroke, words.steps, words.strength)
      letters.draw(words.places, t, calm)
      wipe.draw(s.line, s.veil, s.tone, ratio)
      if (flood) flooding.draw(floodLine(flood.at, flood.way), flood.way, flood.at, calm)
      if (keep) flooding.keep()
      glass.draw(lenses, turn.glass)
      if (ropes.length) rope.draw(ropes)
    },
    setWords: (titles: readonly WordPicture[]) => letters.set(titles),
    /** Rings on the sea where the screen is touched, x and y from -1 to 1. */
    touch(x: number, y: number, strength: number) {
      const under = place === 'sea' && !world.bubbleAt(x, y) ? onWater(x, y) : null
      if (under) dropRing(under.x, under.z, strength)
    },
    bubbleAt: (x: number, y: number) => place === 'sea' && !!sea.bubbleUnder(through(x, y)),
    /** Bursts the bubble at x, y of the screen, or in its middle. Tells what happened. */
    pop: (x?: number, y?: number) => (place !== 'sea' ? null : sea.pop(x === undefined || y === undefined ? undefined : through(x, y))),
    /** True once when the stamp has come down on the shirt. */
    landed: () => sea.landed(),
    /** How high the wave under the machine stands, about -1 to 1, for the sound. */
    heave: () => waveAt(sea.machine.position.x, sea.machine.position.z, clock.uTime.value) * 2.4 - 0.2,
    knobAt(x: number, y: number) {
      if (place !== 'sea' || !rig) return false
      through(x, y)
      ball.set(sea.point.knob(), 0.27)
      if (ray.ray.intersectsSphere(ball)) return true
      ball.center.copy(sea.machine.localToWorld(hit.set(-0.47, 2.65, 1.05)))
      return ray.ray.intersectsSphere(ball)
    },
    /** Screen place of something, -1 to 1, and how high one unit is there (2 = whole screen). */
    point(name: PointName) {
      hit.copy(sea.point[name]())
      const unit = 1 / (Math.tan((camera.fov * Math.PI) / 360) * hit.distanceTo(camera.position))
      hit.project(camera)
      return hit.z < 1 ? { x: hit.x, y: hit.y, unit } : null
    },
    /** Builds all shaders and draws each place once behind the curtain, so that the trip does not stutter later. Needs resize() first. */
    async warm(input: Input) {
      camera.layers.enableAll()
      const hidden: THREE.Object3D[] = []
      for (const scene of Object.values(scenes)) scene.traverse((o) => {
        if (!o.visible) {
          hidden.push(o)
          o.visible = true
        }
      })
      for (const scene of Object.values(scenes)) {
        if (post) renderer.setRenderTarget(post.main)
        await renderer.compileAsync(scene, camera)
        renderer.setRenderTarget(null)
        await rest()
      }
      for (const o of hidden) o.visible = false
      // The page may start in a place without a sea.
      dropRing(0, 0, 0.1)
      field.draw(0, 0)
      sea.above()
      letters.warm(engine.foam)
      for (const progress of [2.4, 4.2, input.progress]) {
        world.frame(4, 0.016, { ...input, progress, lenses: SAMPLE, ropes: [[[0, 0, 1], [9, 9, 1]]], keep: true })
        flooding.draw(0.5, 'up', 0.5, false)
        if (progress !== input.progress) wipe.draw(0.5, 1, 1, ratio)
        await rest()
      }
      stillWater()
    },
    /** Milliseconds for one picture at so many dots and at half of them. awake: the chip has been working already. Needs resize() first, and again after it. Reading a pixel back waits until the picture is really done. */
    async pace(input: Input, dots: number, awake: boolean) {
      const gl = renderer.getContext(), pixel = new Uint8Array(4), [w, h, , free] = sized!
      const draw = () => {
        world.frame(4, 0.016, { ...input, lenses: SAMPLE })
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      }
      // Two pictures: one makes the shadows, the next one the glass.
      const time = async (dots: number, awake: boolean) => {
        world.resize(w, h, dots, free)
        draw()
        draw()
        return settled(() => {
          const start = performance.now()
          draw()
          draw()
          return (performance.now() - start) / 2
        }, rest, awake)
      }
      return { full: await time(dots, awake), half: await time(dots / 2, true) }
    },
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, place }),
    scenes,
    dispose() {
      rig?.dispose()
      engine.dispose()
      renderer.forceContextLoss()
    },
  }
  return world
}
export type World = Awaited<ReturnType<typeof createWorld>>
