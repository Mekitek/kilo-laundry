// A small photo studio for the page's own 3D things. Runs in the browser, opened by scripts/signs.ts through the dev server.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { createEngine, studio } from '../src/world/engine.ts'
import { waterLine } from '../src/world/materials.ts'
import { KNOB_SWEEP, buildBasket, buildMachine, buildShirt, buildSock, buildTowel, createMaker, loadShapes, type Maker } from '../src/world/models.ts'

const still = { value: 1 }
/** Every picture: what stands in it, and the camera (place, height it looks at, height of the view). */
const THINGS: Record<string, { build: (maker: Maker) => THREE.Object3D; from: [number, number, number]; view: number; size: number }> = {
  // The knob of the machine with a ring of marks, set to 5 kg.
  kenop: {
    size: 420, view: 0.62, from: [-0.5, 0.45, 2], build: (maker) => {
      const g = new THREE.Group(), { knob } = buildMachine(maker, waterLine())
      knob.position.set(0, 0, 0)
      const at = KNOB_SWEEP / 2 - (4 / 29) * KNOB_SWEEP
      knob.rotation.z = at
      g.add(knob)
      const lit = maker.materials.vinyl('#8ff0ff', { emissive: '#3fc9e6', emissiveIntensity: 0.55 }), plain = maker.materials.vinyl('#fff1e4')
      for (let i = 0; i < 11; i++) {
        const a = KNOB_SWEEP / 2 - (i / 10) * KNOB_SWEEP
        const mark = maker.add(g, new RoundedBoxGeometry(0.028, 0.062, 0.03, 4, 0.012), a > at - 0.12 ? lit : plain, [-Math.sin(a) * 0.245, Math.cos(a) * 0.245, 0.02])
        mark.rotation.z = a
      }
      return g
    },
  },
  // The same knob alone, for the ruler under the weight.
  geser: {
    size: 144, view: 0.335, from: [-0.16, 0.2, 2], build: (maker) => {
      const g = new THREE.Group(), { knob } = buildMachine(maker, waterLine())
      knob.position.set(0, 0, 0)
      knob.rotation.z = 0
      return g.add(knob)
    },
  },
  // A message with two lines and its tail.
  pesan: {
    size: 420, view: 2.5, from: [-2.2, 1.5, 7], build: (maker) => {
      const g = new THREE.Group(), s = new THREE.Shape(), w = 0.95, h = 0.68, r = 0.42
      s.moveTo(-w + r, -h).lineTo(-0.5, -h).bezierCurveTo(-0.5, -0.84, -0.6, -0.96, -0.68, -1.02).bezierCurveTo(-0.76, -1.09, -0.7, -1.14, -0.6, -1.12).bezierCurveTo(-0.3, -1.06, -0.1, -0.9, 0.06, -h).lineTo(w - r, -h)
        .quadraticCurveTo(w, -h, w, -h + r).lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h).lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r).lineTo(-w, -h + r).quadraticCurveTo(-w, -h, -w + r, -h)
      const body = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 12, curveSegments: 24 }).translate(0, 0.12, -0.12)
      maker.add(g, body, maker.materials.vinyl('#69d2db'))
      const ink = maker.materials.vinyl('#fff6ee')
      for (const [x, y, long] of [[0, 0.36, 1.1], [-0.17, 0.02, 0.76]]) maker.add(g, new THREE.CapsuleGeometry(0.075, long, 8, 20).rotateZ(Math.PI / 2), ink, [x, y, 0.25])
      return g
    },
  },
  // A peg that holds the shop cards on the rope.
  jepit: {
    size: 168, view: 2.6, from: [0.9, 0.7, 6], build: (maker) => {
      const g = new THREE.Group(), wood = maker.materials.vinyl('#ffc98a'), steel = maker.materials.vinyl('#5f7f9d')
      for (const back of [0, 1]) {
        const leg = maker.add(g, new RoundedBoxGeometry(0.5, 2.1, 0.17, 5, 0.075), wood, [0, 0, 0.13 - back * 0.26])
        leg.rotation.x = back ? 0.05 : -0.05
      }
      // Notches in the wood, and the spring that goes round it.
      for (const y of [-0.62, 0.2]) maker.add(g, new THREE.CylinderGeometry(0.05, 0.05, 0.46, 12).rotateZ(Math.PI / 2), maker.materials.vinyl('#d9964f'), [0, y, 0.215])
      for (const x of [-0.32, 0.32]) maker.add(g, new THREE.TorusGeometry(0.15, 0.045, 12, 28).rotateY(Math.PI / 2), steel, [x, -0.2, 0.02])
      maker.add(g, new THREE.CapsuleGeometry(0.045, 0.62, 6, 12).rotateZ(Math.PI / 2), steel, [0, -0.2, 0.25])
      return g
    },
  },
  keranjang: { size: 460, view: 3.15, from: [-3.4, 3.6, 8], build: (maker) => buildBasket(maker, waterLine()).translateY(-1.15) },
  // The clothes that tumble behind the door of the loading screen.
  cucian: {
    size: 720, view: 4.9, from: [0, 0.6, 9], build: (maker) => {
      const g = new THREE.Group()
      const place = (thing: THREE.Object3D, at: [number, number, number], turn: [number, number, number], scale: number) => {
        thing.position.set(...at)
        thing.rotation.set(...turn)
        thing.scale.setScalar(scale)
        g.add(thing)
      }
      place(buildShirt(maker, still), [-0.72, 0.72, 0], [0.1, 0.4, 0.42], 1.16)
      place(buildTowel(maker, '#ffd766', '#fff0b0', { value: 1.6 }), [1.15, -0.2, 0.5], [0.3, -0.5, 1.15], 1.2)
      place(buildSock(maker), [-0.5, -1.3, 0.6], [0.2, 0.6, 1.0], 1.5)
      return g
    },
  },
}

export const names = Object.keys(THINGS)
/** One picture with a clear background, as webp or png. */
export async function shoot(name: string, type: string, quality: number): Promise<string> {
  const { build, from, view, size } = THINGS[name], canvas = document.createElement('canvas'), over = 2
  // The phone engine draws straight to the canvas, the materials are the rich ones.
  const engine = createEngine(canvas, 'phone'), { renderer } = engine
  const maker = createMaker({ ...engine, level: 'full' }, await loadShapes('/models.kl', () => {}), 'dry')
  const scene = new THREE.Scene(), thing = build(maker)
  scene.add(thing)
  scene.environment = studio(engine, { top: '#ffffff', mid: '#cfe9f4', bottom: '#5aa9d6', cards: [
    { color: '#ffffff', intensity: 6, pos: [-8, 9, 8], size: [7, 7] }, { color: '#ffe2cf', intensity: 2.5, pos: [9, 4, 5], size: [3, 8] }, { color: '#bff2ff', intensity: 3, pos: [2, -4, -9], size: [9, 4] },
  ] })
  scene.environmentIntensity = 0.85
  const lamp = new THREE.DirectionalLight('#fff4e6', 2.2), reach = view * 0.8
  lamp.position.set(-3, 4.5, 5).multiplyScalar(view / 2)
  lamp.castShadow = true
  lamp.shadow.mapSize.setScalar(2048)
  Object.assign(lamp.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.01, far: view * 8 })
  lamp.shadow.radius = 5
  lamp.shadow.bias = -0.0006
  lamp.shadow.normalBias = 0.004 * view
  scene.add(lamp)
  const camera = new THREE.PerspectiveCamera(1, 1, 0.01, 100), eye = new THREE.Vector3(...from)
  camera.position.copy(eye)
  camera.fov = (Math.atan(view / 2 / eye.length()) * 360) / Math.PI
  camera.lookAt(0, 0, 0)
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(1)
  renderer.setSize(size * over, size * over, false)

  // On black and on white: the difference tells how clear every dot is.
  const paper = Object.assign(document.createElement('canvas'), { width: size, height: size }), pen = paper.getContext('2d', { willReadFrequently: true })!
  const picture = (background: number) => {
    scene.background = null
    renderer.setClearColor(background, 1)
    renderer.setRenderTarget(null)
    renderer.shadowMap.needsUpdate = true
    renderer.render(scene, camera)
    pen.imageSmoothingQuality = 'high'
    pen.drawImage(canvas, 0, 0, size, size)
    return pen.getImageData(0, 0, size, size)
  }
  picture(0x000000)
  const dark = picture(0x000000), light = picture(0xffffff)
  for (let i = 0; i < dark.data.length; i += 4) {
    const clear = Math.min(255, Math.max(0, (light.data[i] - dark.data[i] + light.data[i + 1] - dark.data[i + 1] + light.data[i + 2] - dark.data[i + 2]) / 3)), solid = 255 - clear
    for (let c = 0; c < 3; c++) dark.data[i + c] = solid > 0 ? Math.min(255, (dark.data[i + c] * 255) / solid) : 0
    dark.data[i + 3] = solid > 250 ? 255 : solid
  }
  pen.putImageData(dark, 0, 0)
  engine.dispose()
  renderer.forceContextLoss()
  return paper.toDataURL(type, quality).split(',')[1]
}
