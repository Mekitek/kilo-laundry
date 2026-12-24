// Under water: light from above, slow clothes, bubbles.
import * as THREE from 'three'
import { createBubbles } from '../bubbles.ts'
import { daylight } from '../daylight.ts'
import { studio, type Engine, type Rest } from '../engine.ts'
import { createRandom } from '../foam.ts'
import { OUT_GLSL } from '../glsl.ts'
import { clock, haze } from '../materials.ts'
import { buildShirt, buildSock, buildTowel, createMaker, step, type Shapes } from '../models.ts'

const TOP = 7.5
const DEEP_GLSL = /* glsl */ `
vec3 deepWater(vec3 d){ // colour of the water far away in direction d
  vec3 c = mix(vec3(.004,.075,.235), vec3(.012,.215,.50), smoothstep(-.7,.05,d.y));
  c = mix(c, vec3(.05,.44,.76), smoothstep(-.05,.42,d.y));
  return c + vec3(.35,.72,.80)*pow(max(dot(d, normalize(vec3(-.32,.80,-.62))),0.), 5.)*.55; }`

export async function createDeep(engine: Engine, shapes: Shapes, aspect: number, rest: Rest) {
  const { keep, level, foam, ripple } = engine, full = level === 'full', tall = aspect < 0.85
  haze.uHaze.value.setRGB(0.014, 0.23, 0.52)
  const scene = new THREE.Scene()
  scene.environment = studio(engine, { top: '#c8fbff', mid: '#4fb4e6', bottom: '#0a3f86', cards: [
    { color: '#ffffff', intensity: 5, pos: [-4, 13, 4], size: [12, 9] },
    { color: '#9ff0ff', intensity: 2.6, pos: [12, 5, 3], size: [6, 9] },
  ] })
  scene.environmentIntensity = 0.75
  await rest()
  const sun = new THREE.DirectionalLight('#eaffff', 2)
  sun.position.set(-3, 9, 5)
  scene.add(sun)

  const back = new THREE.Mesh(keep(new THREE.SphereGeometry(80, 40, 24)), keep(new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }',
    fragmentShader: `${DEEP_GLSL} varying vec3 vD; void main(){ gl_FragColor=vec4(deepWater(normalize(vD)),1.); ${OUT_GLSL} }`,
  })))
  back.renderOrder = -10
  back.frustumCulled = false
  back.layers.set(1)
  // The sea seen from below: a bright window straight above, a dark mirror further away.
  const surface = new THREE.Mesh(keep(new THREE.PlaneGeometry(120, 90).rotateX(Math.PI / 2)), keep(new THREE.ShaderMaterial({
    uniforms: { ...clock, tFoam: { value: foam }, tRipple: { value: ripple } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: /* glsl */ `uniform float uTime; uniform sampler2D tFoam, tRipple; varying vec3 vW; ${DEEP_GLSL}
      void main(){ vec3 V = vW - cameraPosition; float dist = length(V); V /= dist; vec2 q = vW.xz*.045;
        vec2 r = texture2D(tRipple, q + uTime*vec2(.011,.006)).rg + texture2D(tRipple, q*2.7 - uTime*vec2(.017,.012)).rg*.55;
        float up = clamp(V.y + (r.x*.5 + r.y*.3), 0., 1.), window = smoothstep(.42,.78,up);
        float web = min(texture2D(tFoam, q*3.1 + r*.03 + uTime*.008).g, texture2D(tFoam, q*2.4 + .37 - uTime*.01).g);
        vec3 c = mix(vec3(.015,.27,.60), vec3(.62,.95,1.), window) + vec3(.75,1.,1.)*web*(.35+.9*window) + vec3(.4,.8,.9)*max(r.x+r.y,0.)*.35;
        c = mix(c, deepWater(V), 1.-exp(-max(dist-5.,0.)*.055)); gl_FragColor = vec4(c, 1.); ${OUT_GLSL} }`,
  })))
  surface.position.set(0, TOP, -14)
  surface.layers.set(1)
  // Light beams: tall sheets that all lean the same way.
  const random = createRandom(41), { next, range } = random
  const beams = new THREE.Group()
  const beam = keep(new THREE.PlaneGeometry(1, 1)), beamMaterial = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: clock,
    vertexShader: 'varying vec2 vUv; varying float vS, vD; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vS=modelMatrix[3].x*3.7; vec4 v=viewMatrix*w; vD=-v.z; gl_Position=projectionMatrix*v; }',
    fragmentShader: /* glsl */ `varying vec2 vUv; varying float vS, vD; uniform float uTime;
      void main(){ float x=min(abs(vUv.x*2.-1.), 1.), k=.55+.45*sin(uTime*.5+vS)*sin(uTime*.31+vS*2.1);
        float a=(1.-x)*(1.-x)*smoothstep(0.,.75,vUv.y)*smoothstep(1.,.93,vUv.y)*k*smoothstep(2.,6.,vD);
        gl_FragColor=vec4(vec3(.34,.78,.92)*a*.17,1.); }`,
  }))
  for (let i = 0; i < (full ? 13 : 7); i++) {
    const m = new THREE.Mesh(beam, beamMaterial), z = range(-17, -3)
    m.position.set(range(-1, 1) * (5 - z * 0.5), 1.4, z)
    m.scale.set(range(0.8, 2.8), 15, 1)
    m.rotation.set(0, range(-0.2, 0.2), -0.3)
    m.layers.set(1)
    m.renderOrder = 6
    beams.add(m)
  }
  scene.add(back, surface, beams)

  const maker = createMaker(engine, shapes, 'deep'), slow = { value: 1.9 }
  const things: { object: THREE.Object3D; x: number; y: number; z: number; size: number; turn: [number, number, number] }[] = [
    { object: buildShirt(maker, slow), x: tall ? 1.4 : 4.4, y: tall ? 2.3 : 1.7, z: -4.2, size: 0.95, turn: [-0.35, -0.5, 0.35] },
    { object: buildTowel(maker, '#ffd766', '#fff0b0', slow), x: tall ? -1.9 : -4.9, y: tall ? -2.6 : -1.9, z: -3.6, size: 1, turn: [0.5, 0.6, -0.5] },
    { object: buildSock(maker), x: tall ? 1.9 : 3.3, y: tall ? -3.0 : -2.2, z: -2.4, size: 0.7, turn: [0.3, -0.4, 0.7] },
    { object: buildTowel(maker, '#fbc4d2', '#ffe4e8', slow), x: tall ? -2.4 : -6.2, y: tall ? 3.4 : 2.7, z: -9, size: 1.1, turn: [-0.6, 0.4, 0.4] },
    { object: buildSock(maker), x: tall ? -1.0 : -2.3, y: tall ? 0.4 : 2.1, z: -8, size: 0.75, turn: [0.2, 0.9, -0.5] },
    { object: buildTowel(maker, '#8be2e6', '#e0ffff', slow), x: tall ? 3.4 : 7.6, y: tall ? 0.2 : -0.9, z: -11, size: 1.2, turn: [0.3, -0.7, 0.2] },
  ]
  for (const { object, size } of things) {
    object.scale.setScalar(size)
    object.traverse((o) => void (o.castShadow = o.receiveShadow = false))
    scene.add(object)
  }
  scene.add(createBubbles(engine, Array.from({ length: full ? 90 : 34 }, () => ({ x: range(-1, 1) * (tall ? 3.4 : 7), z: range(-10, 1.5), r: 0.03 + 0.15 * next() ** 3, top: TOP - 0.5, seed: next(), speed: 1 / range(9, 20), drift: range(-0.6, 0.6) })), daylight, -6.5))

  const target = new THREE.Vector3()
  return {
    scene,
    update(t: number, p: number) {
      const q = p - 4
      things.forEach(({ object, x, y, z, turn }, i) => {
        const s = i * 1.9
        object.position.set(x + Math.sin(t * 0.21 + s) * 0.22, y + Math.sin(t * 0.33 + s) * 0.16 + (q - 0.4) * (1.6 + (i % 3) * 0.7), z)
        object.rotation.set(turn[0] + Math.sin(t * 0.27 + s) * 0.22 + q * 0.5, turn[1] + Math.sin(t * 0.19 + s) * 0.3 + q * (i % 2 ? 1.4 : -1.2), turn[2] + Math.sin(t * 0.23 + s) * 0.16)
      })
      scene.updateMatrixWorld()
    },
    look(camera: THREE.PerspectiveCamera, p: number, lean: { x: number; y: number }) {
      const sink = step(3.85, 4.12, p), rise = step(4.64, 4.9, p)
      camera.position.set(lean.x * 0.4, 1.9 - sink * 1.9 + rise * 3.6, tall ? 7.4 : 7)
      camera.lookAt(target.set(0, 0.15 + (1 - sink) * 2.4 + rise * 7.4, -4))
    },
  }
}
