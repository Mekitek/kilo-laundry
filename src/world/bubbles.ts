// Soap bubbles, glints and big soft bubbles close to the lens.
import * as THREE from 'three'
import type { Engine } from './engine.ts'
import { OUT_GLSL, SKY_GLSL } from './glsl.ts'
import { clock } from './materials.ts'
import { SEA_GLSL } from './sea.ts'

export const PREMULTIPLIED = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const

/** Colours of thin soap film, and one point of it: colour and cover. more: thicker here by that much. lamp: where its light comes from. */
export const FILM_GLSL = /* glsl */ `
vec3 filmColour(float t){ return 0.5 + 0.5*cos(6.2832*(t + vec3(0.0,0.33,0.62))); }
vec4 filmAt(vec3 N, vec3 V, float t, float seed, float more, vec3 lamp, vec4 sizes, vec2 soft){
  float nv = clamp(dot(N,V),0.,1.), rim = pow(1.0-nv, 2.2);
  float th = 0.55*N.y + 0.9*rim + 0.16*sin(N.x*4.0+t*0.7+seed*20.) + 0.12*sin(N.y*7.0 - t*0.5) + seed*3.0 + more;
  vec3 ir = mix(vec3(1.0), filmColour(th), 0.72), R = reflect(-V,N);
  float s1 = card(R, lamp, sizes.xy, soft.x), s2 = card(vec3(-R.x,-R.y,R.z), lamp, sizes.zw, soft.y);
  return vec4(ir*(rim*0.78 + 0.04) + vec3(1.)*s1*0.95 + ir*s2*0.30, clamp(rim*0.80 + 0.04 + s1*0.7, 0., 1.))*smoothstep(0.0,0.16,nv);
}`

export type Bubble = { x: number; z: number; r: number; top: number; seed: number; speed: number; drift: number; /** stays in the foam */ rest?: boolean }
/** floor: 'sea' starts at the waves, a number starts at that height. */
export function createBubbles({ keep, level }: Engine, list: Bubble[], uniforms: Record<string, THREE.IUniform>, floor: 'sea' | number, calmCorner = false) {
  const ball = level === 'full' ? new THREE.SphereGeometry(1, 28, 18) : new THREE.SphereGeometry(1, 20, 13), geometry = keep(new THREE.InstancedBufferGeometry())
  geometry.index = ball.index
  geometry.setAttribute('position', ball.attributes.position)
  geometry.setAttribute('aA', new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap((b) => [b.x, b.z, b.r, b.top])), 4))
  geometry.setAttribute('aB', new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap((b) => [b.seed, b.speed, b.drift, b.rest ? 1 : 0])), 4))
  geometry.instanceCount = list.length
  const material = keep(new THREE.ShaderMaterial({
    ...PREMULTIPLIED, uniforms: { ...clock, uMove: { value: new THREE.Vector3() }, ...uniforms },
    vertexShader: /* glsl */ `
      ${floor === 'sea' ? SEA_GLSL : `uniform float uTime; float seaHeight(vec2 p, float t){ return ${floor.toFixed(2)}; }`}
      attribute vec4 aA, aB; uniform vec3 uMove; varying vec3 vN, vW; varying float vS, vA;
      void main(){
        float k = fract(uTime*aB.y + aB.x);
        vec3 c = vec3(aA.x, 0., aA.y);
        c.y = mix(seaHeight(c.xz, uTime) - aA.z*0.4, aA.w, k*k*0.35+k*0.65);
        c.x += sin(uTime*0.6 + aB.x*30.)*0.22*k + k*aB.z; c.z += cos(uTime*0.5 + aB.x*19.)*0.2*k;
        float r = aA.z*smoothstep(0.0,0.10,k)*(1.0-smoothstep(0.985,1.0,k));
        if (aB.w > 0.5) { c = vec3(aA.x, 0., aA.y); c.y = seaHeight(c.xz, uTime) + aA.w; r = aA.z*(1.0+0.04*sin(uTime+aB.x*30.)); }
        c += uMove;
        vec3 sq = 1.0 + 0.05*vec3(sin(uTime*2.1+aB.x*40.), -sin(uTime*2.1+aB.x*40.), 0.);
        vec4 clip = projectionMatrix*viewMatrix*vec4(c,1.); vec2 s = clip.xy/clip.w*.5+.5;
        vA = ${calmCorner ? '1.0 - smoothstep(0.62,0.72,s.y)*(1.0-smoothstep(0.62,0.72,s.x))' : '1.0'}; // no bubbles over the headline
        r *= smoothstep(2.6, 5.2, distance(c, cameraPosition)); // none right in front of the lens
        vN = normalize(position/sq); vW = c + position*sq*r; vS = aB.x;
        gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; varying vec3 vN, vW; varying float vS, vA;
      ${SKY_GLSL}${FILM_GLSL}
      void main(){
        vec4 c = filmAt(normalize(vN), normalize(cameraPosition - vW), uTime, vS, 0., vec3(-0.6,0.75,0.75), vec4(.42,.42,.3,.3), vec2(.07,.12));
        gl_FragColor = vec4(c.rgb, 1.0);
        ${OUT_GLSL}
        gl_FragColor = vec4(gl_FragColor.rgb, c.a)*vA;
      }`,
  }))
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 10
  mesh.layers.set(1)
  return mesh
}

/** Stars of light on the waves. */
export function createGlints({ keep }: Engine, spots: [x: number, z: number, size: number, seed: number][]) {
  const quad = new THREE.PlaneGeometry(2, 2), geometry = keep(new THREE.InstancedBufferGeometry())
  geometry.index = quad.index
  geometry.setAttribute('position', quad.attributes.position)
  geometry.setAttribute('uv', quad.attributes.uv)
  geometry.setAttribute('aA', new THREE.InstancedBufferAttribute(Float32Array.from(spots.flat()), 4))
  geometry.instanceCount = spots.length
  const mesh = new THREE.Mesh(geometry, keep(new THREE.ShaderMaterial({
    ...PREMULTIPLIED, uniforms: { ...clock, uAt: { value: new THREE.Vector2() } },
    vertexShader: /* glsl */ `${SEA_GLSL}
      attribute vec4 aA; uniform vec2 uAt; varying vec2 vUv; varying float vK;
      void main(){ vUv = uv*2.-1.; vec2 xz = aA.xy + uAt; float h = seaHeight(xz,uTime); vec3 n = seaNormal(xz,uTime);
        float tw = pow(max(sin(uTime*(1.1+fract(aA.w*7.)*1.4)+aA.w*50.),0.), 6.0);
        vK = tw*smoothstep(-0.1,0.6,h + n.x*-.4);
        vec4 mv = viewMatrix*vec4(xz.x, h+0.05, xz.y, 1.); mv.xy += position.xy*aA.z*(0.35+0.65*tw);
        gl_Position = projectionMatrix*mv; }`,
    fragmentShader: 'varying vec2 vUv; varying float vK; void main(){ vec2 p=abs(vUv); float s=max(0.,1.-pow(pow(p.x,.5)+pow(p.y,.5),2.)); float g=smoothstep(0.,.35,s)+0.5*pow(max(0.,1.-length(vUv)),3.); gl_FragColor=vec4(vec3(1.,.99,.96)*g*vK*1.4,0.); }',
  })))
  mesh.frustumCulled = false
  mesh.renderOrder = 8
  mesh.layers.set(1)
  return mesh
}

/** Out-of-focus bubbles fixed to the lens: screen place -1..1, size as part of the height. */
export function createLensBubbles({ keep }: Engine) {
  const list: [number, number, number, number][] = [[0.86, -0.42, 0.3, 0], [-0.88, -0.66, 0.24, 0.137], [0.97, 0.28, 0.11, 0.274], [-0.36, -0.86, 0.09, 0.411], [0.34, -0.93, 0.08, 0.548]]
  const quad = new THREE.PlaneGeometry(2, 2), geometry = keep(new THREE.InstancedBufferGeometry())
  geometry.index = quad.index
  geometry.setAttribute('position', quad.attributes.position)
  geometry.setAttribute('uv', quad.attributes.uv)
  geometry.setAttribute('aA', new THREE.InstancedBufferAttribute(Float32Array.from(list.flat()), 4))
  geometry.instanceCount = list.length
  const uniforms = { ...clock, uAspect: { value: 1 }, uSeen: { value: 1 }, uLean: { value: new THREE.Vector2() } }
  const mesh = new THREE.Mesh(geometry, keep(new THREE.ShaderMaterial({
    ...PREMULTIPLIED, depthTest: false, uniforms,
    vertexShader: /* glsl */ `attribute vec4 aA; uniform float uTime, uAspect; uniform vec2 uLean; varying vec2 vUv; varying float vS;
      void main(){ vUv = uv; vS = aA.w; float s = aA.z*min(1., .55+.45*uAspect); vec2 c = aA.xy + vec2(sin(uTime*.21+aA.w*12.)*.03, sin(uTime*.33+aA.w*17.)*.04) + uLean*.05;
        gl_Position = vec4(c + position.xy*s*vec2(1./uAspect, 1.), 0., 1.); }`,
    fragmentShader: /* glsl */ `varying vec2 vUv; varying float vS; uniform float uTime, uSeen;
      void main(){ vec2 p = vUv*2.-1.; float r = length(p), disc = 1.0-smoothstep(.66, 1.0, r), rim = smoothstep(0.42,0.80,r)*disc;
        vec3 ir = mix(vec3(1.), 0.5+0.5*cos(6.2832*(vec3(0.,.33,.62)+p.y*.35+p.x*.2+vS*3.+uTime*.03)), 0.42);
        float hl = 1.0-smoothstep(0.02,0.42,length(p-vec2(-.38,.42)));
        gl_FragColor = vec4(ir*(disc*0.12+rim*0.46) + vec3(1.)*hl*0.5*disc, disc*0.12 + rim*0.46 + hl*0.45*disc)*uSeen; }`,
  })))
  mesh.frustumCulled = false
  mesh.renderOrder = 30
  mesh.layers.set(1)
  return { mesh, uniforms }
}
