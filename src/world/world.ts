// The whole trip as one object: give it time and progress, it draws the picture.
import * as THREE from 'three'
import { setDaylight } from './daylight.ts'
import { createEngine, type Level } from './engine.ts'
import { clock } from './materials.ts'
import type { Shapes } from './models.ts'
import { createPost } from './post.ts'
import { createRig, setAt, type Free, type Place, type Rig } from './rig.ts'
import { dropRing, seaHeight, swell } from './sea.ts'
import { createDeep } from './sets/deep.ts'
import { createDrum } from './sets/drum.ts'
import { createSea } from './sets/sea.ts'
import { createWipe } from './wipe.ts'

export { loadShapes } from './models.ts'
export type { Free, Level }
export type Input = {
  progress: number
  kilo: number
  display: { kilo: string; line: string }
  open: [first: boolean, second: boolean]
  /** Mouse, -1 to 1, for a slight lean of the camera. */
  lean: { x: number; y: number }
  /** 0 to 1: water over the whole screen, for jumps from the menu. */
  cover: number
}
export type PointName = 'shirt' | 'buoyA' | 'buoyB' | 'display' | 'knob'

export function createWorld(canvas: HTMLCanvasElement, shapes: Shapes, level: Level, aspect: number) {
  const engine = createEngine(canvas, level), { renderer } = engine
  const camera = new THREE.PerspectiveCamera(30, aspect, 0.5, 120)
  const sea = createSea(engine, shapes, aspect), drum = createDrum(engine, shapes, aspect), deep = createDeep(engine, shapes, aspect)
  const scenes: Record<Place, THREE.Scene> = { sea: sea.scene, drum: drum.scene, deep: deep.scene }
  const post = level === 'full' ? createPost(engine) : null, wipe = createWipe(engine)
  if (post) {
    sea.uniforms.tScene.value = post.below.texture
    sea.uniforms.tDepth.value = post.depthBelow
  }
  let rig: Rig | null = null, place: Place = 'sea', shown = '', ratio = aspect, size = { w: 1, h: 1 }
  const lean = { x: 0, y: 0 }
  const from = new THREE.Vector3(), to = new THREE.Vector3(), eye = new THREE.Vector3(), rideTurn = new THREE.Quaternion(), freeTurn = new THREE.Quaternion(), look = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0)
  const ray = new THREE.Raycaster(), spot = new THREE.Vector2(), ball = new THREE.Sphere(), hit = new THREE.Vector3(), flat = new THREE.Plane(up, 0)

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

  return {
    level,
    resize(w: number, h: number, dpr: number, free: { counter: Free; end: Free }) {
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      size = { w: Math.max(2, Math.floor(w * dpr)), h: Math.max(2, Math.floor(h * dpr)) }
      ratio = w / h
      camera.aspect = ratio
      post?.resize(size.w, size.h)
      sea.uniforms.uRes.value.set(size.w, size.h)
      sea.lens.uniforms.uAspect.value = ratio
      rig?.dispose()
      rig = createRig({ aspect: ratio, ...free })
    },
    frame(t: number, dt: number, { progress: p, kilo, display, open, lean: want, cover }: Input) {
      if (!rig) return
      const s = rig.at(p), ease = 1 - Math.exp(-dt * 3)
      lean.x += (want.x - lean.x) * ease
      lean.y += (want.y - lean.y) * ease
      clock.uTime.value = t
      swell.value = s.swell
      place = setAt(p)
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
      } else {
        camera.fov = rig.fov
        camera.near = 0.12
        const set = place === 'drum' ? drum : deep
        set.update(t, p)
        set.look(camera, p, lean)
        project(0, 0)
      }
      const scene = scenes[place]
      renderer.shadowMap.needsUpdate = place !== 'deep'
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
      const line = Math.max(s.line, -0.2 + cover * 1.45)
      wipe.draw(line, s.veil, s.tone, ratio)
    },
    /** Rings on the sea where the screen is touched, x and y from -1 to 1. */
    touch(x: number, y: number, strength: number) {
      if (place !== 'sea') return
      ray.setFromCamera(spot.set(x, y), camera)
      flat.constant = -seaHeight(camera.position.x, camera.position.z - 9, clock.uTime.value)
      if (ray.ray.intersectPlane(flat, hit) && hit.distanceTo(camera.position) < 30) dropRing(hit.x, hit.z, clock.uTime.value, strength)
    },
    knobAt(x: number, y: number) {
      if (place !== 'sea' || !rig) return false
      ray.setFromCamera(spot.set(x, y), camera)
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
    /** Builds all shaders before the first picture, so that the trip does not stutter later. */
    async warm() {
      camera.layers.enableAll()
      const hidden: THREE.Object3D[] = []
      for (const scene of Object.values(scenes)) scene.traverse((o) => {
        if (!o.visible) {
          hidden.push(o)
          o.visible = true
        }
      })
      if (post) renderer.setRenderTarget(post.main)
      await Promise.all(Object.values(scenes).map((scene) => renderer.compileAsync(scene, camera)))
      renderer.setRenderTarget(null)
      for (const o of hidden) o.visible = false
    },
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, place }),
    dispose() {
      rig?.dispose()
      engine.dispose()
      renderer.forceContextLoss()
    },
  }
}
export type World = ReturnType<typeof createWorld>
