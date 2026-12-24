// Inside the drum: one machine, the clothes of one customer.
import * as THREE from 'three'
import { createBubbles } from '../bubbles.ts'
import { daylight } from '../daylight.ts'
import { studio, type Engine, type Rest } from '../engine.ts'
import { createRandom } from '../foam.ts'
import { OUT_GLSL } from '../glsl.ts'
import { clock } from '../materials.ts'
import { buildShirt, buildSock, buildTowel, createMaker, step, type Shapes } from '../models.ts'
import { weld } from '../weld.ts'
import type { RoundedBoxGeometry as Rounded } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const R = 3.2, DEEP = 6.4, LEVEL = -1.55

export async function createDrum(engine: Engine, shapes: Shapes, aspect: number, rest: Rest) {
  const { keep, level, foam, ripple } = engine, full = level === 'full', tall = aspect < 0.85
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#dff2f6')
  scene.environment = studio(engine, { top: '#ffffff', mid: '#dfeef4', bottom: '#7fb9d6', cards: [
    { color: '#ffffff', intensity: 5, pos: [0, 3, 14], size: [12, 10] }, // the open door behind the camera
    { color: '#ffe9dc', intensity: 3, pos: [-9, 9, 2], size: [5, 9] },
    { color: '#c9f4ff', intensity: 3, pos: [10, 2, -2], size: [4, 10] },
  ] })
  scene.environmentIntensity = 0.78
  await rest()
  const lamp = new THREE.DirectionalLight('#fff6ea', 2.3)
  lamp.position.set(-2.4, 4.5, 8)
  lamp.target.position.set(0, -0.8, 0)
  lamp.castShadow = true
  lamp.shadow.mapSize.setScalar(full ? 2048 : 1024)
  Object.assign(lamp.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 18 })
  lamp.shadow.radius = full ? 8 : 3
  lamp.shadow.bias = -0.0008
  lamp.shadow.normalBias = 0.03
  scene.add(lamp, lamp.target)

  const maker = createMaker(engine, shapes, 'dry'), { materials: m, add } = maker
  const drum = new THREE.Group()
  scene.add(drum)
  // Steel with holes: the same picture gives colour and bumps.
  const paint = (background: string, hole: string, rim: string) => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 512
    const pen = canvas.getContext('2d')!
    pen.fillStyle = background
    pen.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const px = 64 + x * 128 + (y % 2) * 64, py = 64 + y * 128
      for (const [r, color] of [[25, rim], [18, hole]] as const) for (const shift of [0, -512]) {
        pen.fillStyle = color
        pen.beginPath()
        pen.arc(px + shift, py, r, 0, 7)
        pen.fill()
      }
    }
    const texture = keep(new THREE.CanvasTexture(canvas))
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.anisotropy = 8
    return texture
  }
  const color = paint('#ffffff', '#86aec4', '#f4fbff'), bump = paint('#bbbbbb', '#000000', '#ffffff')
  color.colorSpace = THREE.SRGBColorSpace
  for (const t of [color, bump]) t.repeat.set(9, 3)
  const wall = add(drum, new THREE.CylinderGeometry(R, R, DEEP, full ? 120 : 72, 1, true).rotateX(Math.PI / 2), m.toy(new THREE.MeshPhysicalMaterial({ color: '#cfe0e8', map: color, bumpMap: bump, bumpScale: 2, roughness: 0.3, metalness: 0.4, side: THREE.BackSide, emissive: '#bfe6f5', emissiveIntensity: tall ? 0.42 : 0.2 }), { rim: '#ffffff', rimPower: 0.05 }))
  wall.castShadow = false
  const backColor = color.clone(), backBump = bump.clone()
  for (const t of [backColor, backBump]) t.repeat.set(3.4, 3.4)
  keep(backColor)
  keep(backBump)
  const back = add(drum, new THREE.CircleGeometry(R, 96), m.toy(new THREE.MeshPhysicalMaterial({ color: '#b9d3df', map: backColor, bumpMap: backBump, bumpScale: 3, roughness: 0.34, metalness: 0.5 })), [0, 0, -DEEP / 2])
  back.castShadow = false
  // Raised star in the back wall and three lifters that carry the clothes up.
  const steel = m.vinyl('#d8e8ee', { roughness: 0.28, metalness: 0.35 })
  const lifter: Rounded = new RoundedBoxGeometry(0.62, 0.62, DEEP - 0.3, 5, 0.26)
  const ribs: THREE.Mesh[] = []
  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Group()
    arm.rotation.z = (i / 3) * Math.PI * 2 + 0.5
    ribs.push(add(arm, lifter, steel, [0, R - 0.08, 0]), add(arm, new RoundedBoxGeometry(0.5, R - 0.7, 0.26, 4, 0.12), steel, [0, R / 2 + 0.15, -DEEP / 2 + 0.06]))
    drum.add(arm)
  }
  ribs.push(add(drum, new THREE.SphereGeometry(0.62, 40, 20).scale(1, 1, 0.42), steel, [0, 0, -DEEP / 2 + 0.06]))
  weld(drum, ribs, keep)

  // Water in the lower part
  const water = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1, 60, 60).rotateX(-Math.PI / 2)), keep(new THREE.ShaderMaterial({
    transparent: true, uniforms: { ...clock, tFoam: { value: foam }, tRipple: { value: ripple } },
    vertexShader: /* glsl */ `uniform float uTime; varying vec3 vW; varying float vE;
      void main(){ vec3 p = position*vec3(${(2 * R).toFixed(2)}, 1., ${DEEP.toFixed(2)});
        p.y = ${LEVEL.toFixed(2)} + .07*sin(p.x*2.1+uTime*2.2) + .05*sin(p.z*2.6-uTime*1.7+p.x) + p.x*.05*sin(uTime*.9);
        float w = sqrt(max(0., ${(R * R).toFixed(3)} - p.y*p.y)) - .02; vE = w - abs(p.x); p.x = clamp(p.x, -w, w); vW = p; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`,
    fragmentShader: /* glsl */ `uniform float uTime; uniform sampler2D tFoam, tRipple; varying vec3 vW; varying float vE;
      void main(){ if (vE < -.05) discard; vec2 q = vW.xz*.09;
        vec2 r = texture2D(tRipple, q + uTime*vec2(.02,.013)).rg + texture2D(tRipple, q*2.3 - uTime*vec2(.019,.024)).rg*.5;
        vec3 N = normalize(vec3(r.x*.5, 1., r.y*.5)), V = normalize(cameraPosition - vW); float f = .04 + .8*pow(1.-max(dot(N,V),0.), 3.2);
        float web = min(texture2D(tFoam, q*2.4 + r*.02 + uTime*vec2(.011,.007)).g, texture2D(tFoam, q*2. + .4 - uTime*vec2(.009,.012)).g);
        vec3 c = mix(vec3(.05,.42,.78), vec3(.36,.80,.95), clamp(.5+vW.z*.12+r.x*.3, 0., 1.)) + vec3(.6,.9,1.)*web*.35;
        c = mix(c, vec3(.93,.98,1.), f);
        float suds = max(texture2D(tFoam, vW.xz*.42 + uTime*.012).r, texture2D(tFoam, vW.xz*.9 + .3).r*.85), cover = .62*(1.-smoothstep(0.,.95,vE)) + .34*smoothstep(.45,.62,texture2D(tRipple, q*1.4+uTime*.004).b) + .3*smoothstep(-1.6,-3.1,vW.z);
        float s = smoothstep(.98,1.06,suds+cover); c = mix(c, vec3(1.,.99,.97), s*.95);
        gl_FragColor = vec4(c, mix(.86, 1., max(f,s))); ${OUT_GLSL} }`,
  })))
  water.frustumCulled = false
  water.renderOrder = 4
  water.layers.set(1)
  scene.add(water)

  // The clothes ride up with the wall, then fall in a curve.
  const sways = Array.from({ length: 5 }, () => ({ value: 1.6 }))
  const clothes = [buildShirt(maker, sways[0]), buildTowel(maker, '#ffd766', '#fff0b0', sways[1]), buildSock(maker), buildTowel(maker, '#7fd5e2', '#d8fbff', sways[2]), buildSock(maker)]
  clothes[1].scale.setScalar(0.9)
  clothes[2].scale.setScalar(0.62)
  clothes[3].scale.setScalar(0.72)
  clothes[4].scale.setScalar(0.62)
  scene.add(...clothes)
  const random = createRandom(23)
  scene.add(createBubbles(engine, Array.from({ length: full ? 34 : 14 }, () => ({ x: random.range(-2.2, 2.2), z: random.range(-2.6, 1.6), r: 0.05 + 0.17 * random.next() ** 2.4, top: random.range(0.6, 2.4), seed: random.next(), speed: 1 / random.range(7, 13), drift: random.range(-0.3, 0.3) })), daylight, LEVEL))

  const target = new THREE.Vector3()
  return {
    scene,
    update(t: number, p: number) {
      const spin = t * 0.42 + p * 7.5
      drum.rotation.z = spin
      clothes.forEach((c, i) => {
        const u = (((spin / (Math.PI * 2)) * 1.0 + i / clothes.length + 0.07 * (i % 2)) % 1 + 1) % 1, ride = 0.56, r = R - 1.15 - (i % 3) * 0.2
        const a0 = -Math.PI / 2 - 0.35, a1 = Math.PI * 0.3
        let x: number, y: number
        if (u < ride) {
          const a = a0 + (a1 - a0) * (u / ride)
          x = Math.cos(a) * r
          y = Math.sin(a) * r
        } else { // thrown off the wall
          const k = (u - ride) / (1 - ride), sx = Math.cos(a1) * r, sy = Math.sin(a1) * r, ex = Math.cos(a0) * r, ey = Math.sin(a0) * r
          x = sx + (ex - sx) * k
          y = sy + (ey - sy) * k * k + Math.sin(k * Math.PI) * 0.55
        }
        c.position.set(x, y, -1.5 + (i % 3) * 0.62 + Math.sin(t * 0.7 + i) * 0.1)
        c.rotation.set(Math.sin(u * 6.28 + i) * 0.7, Math.cos(u * 6.28 + i * 2) * 0.8, u * Math.PI * 2 + i * 1.3)
      })
      scene.updateMatrixWorld()
    },
    look(camera: THREE.PerspectiveCamera, p: number, lean: { x: number; y: number }) {
      const q = step(1.86, 2.3, p), out = step(2.6, 2.9, p)
      camera.fov = tall ? camera.fov : 46
      camera.position.set(lean.x * 0.25 + (tall ? 0 : -1.0), 0.3 + lean.y * 0.15, (tall ? 6.6 : 4.1) - 1.4 * (1 - q) + out * 0.9)
      camera.lookAt(target.set(tall ? 0 : -1.0, tall ? 0.75 - 0.4 * (1 - q) : -0.15, -2))
      camera.rotateZ(Math.sin(p * 2.2) * 0.05)
    },
  }
}
