// All rings on the sea in one small picture, seen from above. The sea reads it once per place, no matter how many rings there are.
import * as THREE from 'three'
import type { Engine } from './engine.ts'
import { MOST_RINGS, RING_GLSL, rings, SPEED } from './touch.ts'

/** Side of the square of sea in the picture, in units of the world. */
const SIDE = 44
/** For every material that knows the sea. */
export const ringView = { tRings: { value: null as THREE.Texture | null }, uRings: { value: new THREE.Vector4(0, 0, 1 / SIDE, 0) } }

/** Fine enough for the thin line of foam. With half of it the line gets steps. */
const DOTS = 512
export function createRingField({ keep, renderer }: Engine) {
  const target = keep(new THREE.WebGLRenderTarget(DOTS, DOTS, { type: THREE.HalfFloatType, depthBuffer: false }))
  const data = new THREE.InstancedBufferAttribute(new Float32Array(MOST_RINGS * 4), 4).setUsage(THREE.DynamicDrawUsage)
  const shape = keep(new THREE.InstancedBufferGeometry()), square = new THREE.PlaneGeometry(2, 2)
  shape.setIndex(square.index)
  shape.setAttribute('position', square.getAttribute('position'))
  shape.setAttribute('aRing', data)
  const middle = { value: new THREE.Vector2() }
  const material = keep(new THREE.ShaderMaterial({
    uniforms: { uMiddle: middle }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    // Heights add up, foam does not: it only gets as thick as the thickest ring. And it is made ring by ring, or quick clicks would wipe out each other's foam.
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, blendEquationAlpha: THREE.MaxEquation,
    vertexShader: /* glsl */ `attribute vec4 aRing; uniform vec2 uMiddle; varying vec2 vR; flat varying vec2 vAge;
      void main(){ vAge = aRing.zw; vR = position.xy*(aRing.z*${SPEED.toFixed(4)} + 2.2); gl_Position = vec4((aRing.xy + vR - uMiddle)*${(2 / SIDE).toFixed(6)}, 0., 1.); }`,
    fragmentShader: /* glsl */ `varying vec2 vR; flat varying vec2 vAge; ${RING_GLSL}
      void main(){ float l = sqrt(dot(vR, vR) + .04); vec3 r = ringAt(l, vAge.x, vAge.y); gl_FragColor = vec4(r.x, vR/l*r.y, r.z); }`,
  }))
  const mesh = new THREE.Mesh(shape, material), scene = new THREE.Scene(), camera = new THREE.Camera()
  mesh.frustumCulled = false
  scene.add(mesh)
  return {
    /** Draws the rings around x, z. Before the sea is drawn. */
    draw(x: number, z: number) {
      const { uRings, tRings } = ringView
      tRings.value = target.texture
      uRings.value.w = rings.length ? 1 : 0
      if (!rings.length) return
      rings.forEach((ring, i) => data.setXYZW(i, ring.x, ring.z, ring.age, ring.strength))
      data.needsUpdate = true
      shape.instanceCount = rings.length
      middle.value.set(x, z)
      uRings.value.x = x
      uRings.value.y = z
      renderer.setRenderTarget(target)
      renderer.clear()
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
    },
  }
}
