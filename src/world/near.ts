// What floats in the sea, seen from above in a small picture: how near it is, which way it lies, and its shadow on the water. On phones
// the sea looks it up here instead of working it out again for every dot of the screen. That was a fifth of the whole picture.
import * as THREE from 'three'
import type { Engine } from './engine.ts'
import { SEA_GLSL } from './sea.ts'
import { THINGS_GLSL } from './things.ts'

/** Half the side of the square of sea around one thing, in units of the world, and the dots along it. */
const HALF = 4.2, DOTS = 160
/** Three squares side by side, one for each thing. */
export const nearView = { tNear: { value: null as THREE.Texture | null }, uSpot: { value: [0, 1, 2].map(() => new THREE.Vector2()) } }

/** uniforms: those of the sea, which know the things and the sun. */
export function createNearMap({ keep, renderer }: Engine, uniforms: Record<string, THREE.IUniform>) {
  const target = keep(new THREE.WebGLRenderTarget(DOTS * 3, DOTS, { type: THREE.HalfFloatType, depthBuffer: false }))
  const shape = keep(new THREE.InstancedBufferGeometry()), square = new THREE.PlaneGeometry(2, 2)
  shape.setIndex(square.index)
  shape.setAttribute('position', square.getAttribute('position'))
  shape.instanceCount = 3
  const material = keep(new THREE.ShaderMaterial({
    uniforms: { ...uniforms, ...nearView }, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: /* glsl */ `uniform vec2 uSpot[3]; varying vec2 vAt; flat varying int vI;
      void main(){ vI = gl_InstanceID; vAt = uSpot[vI] + position.xy*${HALF.toFixed(1)}; gl_Position = vec4((position.x + float(vI)*2. - 2.)/3., position.y, 0., 1.); }`,
    fragmentShader: /* glsl */ `varying vec2 vAt; flat varying int vI; uniform vec3 uSun;
      ${SEA_GLSL}${THINGS_GLSL}
      void main(){
        mat4 inv = uInv[vI]; vec3 at = (inv*vec4(vAt.x, seaHeight(vAt, uTime), vAt.y, 1.)).xyz, sun = mat3(inv)*uSun;
        float d = sdThing(vI, at), e = .04;
        vec2 way = normalize(vec2(sdThing(vI, at + inv[0].xyz*e) - d, sdThing(vI, at + inv[2].xyz*e) - d) + 1e-5);
        float t = .08, m = 1.;
        for (int i=0;i<6;i++){ float h = sdThing(vI, at + sun*t); m = min(m, h/(t*.50+.06)); t += clamp(h*1.25, .2, 1.1); if (m < 0.) break; }
        gl_FragColor = vec4(min(d, 4.), way, max(m, -1.));
      }`,
  }))
  const mesh = new THREE.Mesh(shape, material), scene = new THREE.Scene(), camera = new THREE.Camera()
  mesh.frustumCulled = false
  scene.add(mesh)
  return {
    /** Before the sea is drawn. at: where the three things are. */
    draw(at: readonly THREE.Vector3[]) {
      at.forEach(({ x, z }, i) => nearView.uSpot.value[i].set(x, z))
      nearView.tNear.value = null
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      nearView.tNear.value = target.texture
    },
  }
}

/** For the sea: distance, way out of the thing, and shadow at a place on the water. Without a thing nearby: 4, 0, 0, 1. */
export const NEAR_GLSL = /* glsl */ `
uniform sampler2D tNear; uniform vec2 uSpot[3];
vec4 nearAt(vec2 p){
  vec4 all = vec4(4., 0., 0., 1.);
  for (int i=0;i<3;i++){
    vec2 q = (p - uSpot[i])/${HALF.toFixed(1)}; float edge = max(abs(q.x), abs(q.y)); if (edge > .985) continue;
    vec4 one = textureLod(tNear, vec2((q.x*.5 + .5 + float(i))/3., q.y*.5 + .5), 0.);
    if (one.x < all.x) all.xyz = one.xyz;
    all.w = min(all.w, mix(one.w, 1., smoothstep(.8, .98, edge)));
  }
  return all;
}`
