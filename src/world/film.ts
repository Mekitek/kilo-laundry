// Soap film that a hand can touch: it dents, makes waves, tears open from a point and closes again. And what flies away when it bursts.
// What it does in time is decided in src/lib/bubble.ts.
import * as THREE from 'three'
import { ALL, DENT, LIFE, TEAR, TEAR_POWER, type Direction } from '../lib/bubble.ts'
import { FILM_GLSL, PREMULTIPLIED } from './bubbles.ts'
import type { Engine } from './engine.ts'
import { OUT_GLSL, SKY_GLSL } from './glsl.ts'
import { clock } from './materials.ts'

type Light = Record<string, THREE.IUniform>
export type FilmShot = { touch: Direction; dent: number; stir: number; phase: number; wobble: number; axis?: Direction; hole?: number }

const FILM_VERT = /* glsl */ `
uniform float uTime, uSize, uSeed, uDent, uStir, uPhase, uWobble; uniform vec3 uAt, uTouch;
varying vec3 vN, vW, vD;
float reach(vec3 n){ // how far the film is from the middle in direction n
  float a = acos(clamp(dot(n, uTouch), -1., 1.)), ring = a - 1.1;
  return 1. - uDent*exp(-a*a*3.2) + uDent*.36*exp(-ring*ring*5.) + uStir*.02*sin(a*8. - uPhase)*exp(-a*.8) + uWobble*(1.5*n.y*n.y - .5);
}
void main(){
  float breath = sin(uTime*2.1 + uSeed*40.)*.05;
  vec3 sq = 1. + vec3(breath, -breath, 0.), n = position;
  vec3 u = normalize(cross(n, abs(n.y) > .9 ? vec3(1.,0.,0.) : vec3(0.,1.,0.))), v = cross(n, u), m = normalize(n + u*.03), l = normalize(n + v*.03);
  vec3 p = n*reach(n)*sq;
  vN = normalize(cross(m*reach(m)*sq - p, l*reach(l)*sq - p)); vN *= sign(dot(vN, n)); vD = n;
  vW = uAt + p*uSize;
  gl_Position = projectionMatrix*viewMatrix*vec4(vW, 1.);
}`
const FILM_FRAG = /* glsl */ `
uniform float uTime, uSeed, uDent, uStir, uPhase, uHole; uniform vec3 uTouch, uAxis;
varying vec3 vN, vW, vD;
${SKY_GLSL}${FILM_GLSL}
void main(){
  vec3 d = normalize(vD);
  float lip = 0., there = 1.;
  #ifdef INSIDE
    if (uHole <= 0.) discard;
  #endif
  if (uHole > 0.) { // the edge of the hole is uneven, and the water of the film gathers there
    float q = acos(clamp(dot(d, uAxis), -1., 1.)) - uHole + min(uHole, 1.)*(.075*sin(dot(d, vec3(9.,13.,7.))) + .045*sin(dot(d, vec3(-17.,11.,19.)) + uTime));
    float w = max(fwidth(q), .001);
    there = smoothstep(0., w*1.5, q); if (there <= 0.) discard;
    lip = exp(-q*q*500.) + .35*exp(-max(q, 0.)*7.);
  }
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  #ifdef INSIDE
    N = -N;
  #endif
  // A pressed film has other colours: rainbow rings around the finger, and light on the waves that run away from it. At rest none of this is counted.
  float pressed = 0.; vec4 rings = vec4(0.);
  if (abs(uDent) + uStir > .004) {
    float a = acos(clamp(dot(d, uTouch), -1., 1.)), ripple = sin(a*8. - uPhase)*exp(-a*.8)*uStir, wave = max(0., ripple), edge = a - .5, near = clamp(uDent/${DENT}, 0., 1.);
    pressed = uDent*5.*exp(-a*a*2.6) + ripple*.2;
    rings = vec4(filmColour(a*2.4 - uTime*.25), .5)*(near*(.5*exp(-edge*edge*70.) + .2*exp(-a*a*9.)) + .55*wave*wave);
  }
  vec4 c = filmAt(N, V, uTime, uSeed, pressed, vec3(-.80,.92,-.10), vec4(.26,.40,.2,.3), vec2(.10,.14));
  c += rings;
  c += vec4(mix(vec3(1.), filmColour(d.x*1.4 + d.y*2.4 + uTime*.4), .62), .7)*min(1., lip)*.72;
  #ifdef INSIDE
    c *= .55;
  #endif
  gl_FragColor = vec4(c.rgb, 1.);
  ${OUT_GLSL}
  gl_FragColor = vec4(gl_FragColor.rgb, min(1., c.a))*there;
}`

/** One bubble with its own shape. order: when it is drawn among the other bubbles. */
export function createFilm({ keep, level }: Engine, light: Light, size: number, seed: number, order: number, fine = level === 'full') {
  const ball = keep(new THREE.SphereGeometry(1, fine ? 96 : 56, fine ? 64 : 38))
  const uniforms = {
    ...clock, ...light, uAt: { value: new THREE.Vector3() }, uSize: { value: size }, uSeed: { value: seed }, uTouch: { value: new THREE.Vector3(0, 0, 1) }, uDent: { value: 0 }, uStir: { value: 0 }, uPhase: { value: 0 }, uWobble: { value: 0 },
    uAxis: { value: new THREE.Vector3(0, 0, 1) }, uHole: { value: 0 },
  }
  const skin = (inside: boolean) => {
    const mesh = new THREE.Mesh(ball, keep(new THREE.ShaderMaterial({ ...PREMULTIPLIED, uniforms, side: inside ? THREE.BackSide : THREE.FrontSide, defines: inside ? { INSIDE: '' } : {}, vertexShader: FILM_VERT, fragmentShader: FILM_FRAG })))
    mesh.frustumCulled = false
    mesh.renderOrder = inside ? order - 0.1 : order
    mesh.layers.set(1)
    return mesh
  }
  // Through a hole one sees the far side from within. A whole bubble does not need it.
  const group = new THREE.Group(), outside = skin(false), inside = skin(true)
  group.add(inside, outside)
  return {
    group,
    show({ x, y, z }: { x: number; y: number; z: number }, { touch, dent, stir, phase, wobble, axis, hole = 0 }: FilmShot) {
      uniforms.uAt.value.set(x, y, z)
      uniforms.uTouch.value.set(...touch)
      uniforms.uDent.value = dent
      uniforms.uStir.value = stir
      uniforms.uPhase.value = phase
      uniforms.uWobble.value = wobble
      uniforms.uHole.value = hole
      if (axis) uniforms.uAxis.value.set(...axis)
      inside.visible = hole > 0
      outside.visible = hole < ALL
    },
  }
}

/** Drops, sparks and small bubbles that fly off as the tear runs over the film. */
export function createBurst({ keep, level }: Engine, light: Light, size: number, next: () => number) {
  const full = level === 'full', counts = full ? [230, 60, 26] : [110, 30, 14]
  const quad = new THREE.PlaneGeometry(2, 2), geometry = keep(new THREE.InstancedBufferGeometry()), way: number[] = [], chance: number[] = []
  counts.forEach((count, kind) => {
    for (let i = 0; i < count; i++) {
      const y = 1 - (2 * (i + 0.5)) / count, a = i * 2.39996 + next() * 0.5, r = Math.sqrt(1 - y * y)
      way.push(Math.cos(a) * r, y, Math.sin(a) * r, kind)
      chance.push(next(), next(), next(), next())
    }
  })
  geometry.index = quad.index
  geometry.setAttribute('position', quad.attributes.position)
  geometry.setAttribute('aWay', new THREE.InstancedBufferAttribute(Float32Array.from(way), 4))
  geometry.setAttribute('aChance', new THREE.InstancedBufferAttribute(Float32Array.from(chance), 4))
  geometry.instanceCount = way.length / 4
  const uniforms = { ...clock, ...light, uAt: { value: new THREE.Vector3() }, uAxis: { value: new THREE.Vector3(0, 0, 1) }, uAge: { value: 0 }, uSize: { value: size } }
  const mesh = new THREE.Mesh(geometry, keep(new THREE.ShaderMaterial({
    ...PREMULTIPLIED, uniforms,
    vertexShader: /* glsl */ `
      attribute vec4 aWay, aChance; uniform vec3 uAt, uAxis; uniform float uAge, uSize; varying vec2 vUv; varying vec3 vW, vX; varying float vKind, vSeen;
      void main(){
        vec3 n = aWay.xyz; float q = acos(clamp(dot(n, uAxis), -1., 1.)); vKind = aWay.w; vX = aChance.xyz;
        // It leaves when the edge of the hole passes by.
        float t = uAge - ${TEAR.toFixed(3)}*(1. - pow(max(0., 1. - q/${ALL.toFixed(4)}), ${(1 / TEAR_POWER).toFixed(4)}));
        float life = vKind < .5 ? .55 + .75*aChance.y : vKind < 1.5 ? .35 + .5*aChance.y : 1.1 + ${(LIFE - 1.9).toFixed(2)}*aChance.y, u = t/life;
        vSeen = step(0., t)*step(u, 1.); t = max(t, 0.);
        vec3 along = n*dot(n, uAxis) - uAxis; along /= max(length(along), .001);
        vec3 fly = n*(.5 + 1.9*aChance.x*aChance.x) + along*(.35 + 1.1*aChance.z); float drag = vKind < 1.5 ? 1.5 : 2.6;
        vec3 c = uAt + n*uSize + fly*(1. - exp(-t*drag))/drag;
        c.y += vKind < .5 ? -1.7*t*t : vKind < 1.5 ? -.3*t*t : .34*t;
        if (vKind > 1.5) c.x += .08*sin(t*3. + aChance.w*30.);
        float r = vKind < .5 ? (.012 + .036*aChance.w*aChance.w)*(1. - .5*u) : vKind < 1.5 ? (.05 + .1*aChance.w)*sin(3.1416*min(u, 1.)) : (.05 + .13*aChance.w*aChance.w)*smoothstep(0., .12, u)*(1. + .5*smoothstep(.94, 1., u));
        if (vKind > 1.5) vSeen *= 1. - smoothstep(.94, 1., u); else vSeen *= 1. - smoothstep(.7, 1., u);
        vUv = position.xy; vec4 mv = viewMatrix*vec4(c, 1.); mv.xy += position.xy*r*step(.001, vSeen); vW = c; gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; varying vec2 vUv; varying vec3 vW, vX; varying float vKind, vSeen;
      ${SKY_GLSL}${FILM_GLSL}
      void main(){
        if (vSeen <= 0.) discard;
        if (vKind > .5 && vKind < 1.5) { // a spark
          vec2 p = abs(vUv); float s = max(0., 1. - pow(pow(p.x, .5) + pow(p.y, .5), 2.)), g = smoothstep(0., .35, s) + .5*pow(max(0., 1. - length(vUv)), 3.);
          gl_FragColor = vec4(mix(vec3(1.,.99,.96), filmColour(vX.x), .3)*g*vSeen, 0.); return;
        }
        float l = dot(vUv, vUv); if (l > 1.) discard;
        vec3 N = normalize((vec4(vUv, sqrt(1. - l), 0.)*viewMatrix).xyz), V = normalize(cameraPosition - vW); vec4 c;
        if (vKind < .5) { // a drop of soapy water: the sky upside down, a bright edge, a light
          float rim = pow(l, 1.6);
          c = vec4(sky(refract(-V, N, .75)*vec3(1.,-1.,1.))*.5 + mix(vec3(1.), filmColour(vX.x + N.y*.4), .4)*rim*.5 + vec3(1.)*card(reflect(-V, N), vec3(-.6,.75,.75), vec2(.5), .2), .82);
        } else c = filmAt(N, V, uTime, vX.x, 0., vec3(-.6,.75,.75), vec4(.42,.42,.3,.3), vec2(.07,.12));
        gl_FragColor = vec4(c.rgb, 1.);
        ${OUT_GLSL}
        gl_FragColor = vec4(gl_FragColor.rgb, min(1., c.a))*(vKind < .5 ? .82 : 1.)*vSeen*smoothstep(1., .8, l);
      }`,
  })))
  mesh.frustumCulled = false
  mesh.renderOrder = 13
  mesh.layers.set(1)
  return {
    mesh,
    /** age: seconds since the click, below 0 nothing flies. */
    show({ x, y, z }: { x: number; y: number; z: number }, axis: Direction, age: number) {
      mesh.visible = age >= 0
      if (age < 0) return
      uniforms.uAt.value.set(x, y, z)
      // The hole that closes again has another axis. The drops keep the one of the tear.
      if (age < TEAR) uniforms.uAxis.value.set(...axis)
      uniforms.uAge.value = age
    },
  }
}
