// One sea for JavaScript (floating things) and GLSL (the water itself). Both read the same numbers.
import * as THREE from 'three'
import { TOUCH_GLSL, touchHeight } from './touch.ts'

// direction x, direction z, height, waves per unit, speed
const WAVES = [
  [0.95, 0.3, 0.2, 0.95, 0.9],
  [0.6, -0.8, 0.13, 1.6, 1.25],
  [-0.35, 0.93, 0.08, 2.6, 1.6],
  [0.99, -0.12, 0.05, 4.1, 2.1],
]

/** 1 = the waves of the hero, lower = calmer water. */
export const swell = { value: 1 }

/** Only the waves that pass, without the long swell of the ground: about -0.3 to 0.5. */
export function waveAt(x: number, z: number, t: number): number {
  let h = 0
  for (const [dx, dz, a, k, s] of WAVES) h += a * (Math.exp(Math.sin((x * dx + z * dz) * k + t * s) - 1) * 2 - 0.9)
  return h
}
/** The sea as if nobody touched it. */
function calmHeight(x: number, z: number, t: number): number {
  let h = 0.95 * Math.sin(0.4 * x - 0.95 + 0.12 * z + 0.22 * Math.sin(t * 0.45)) + waveAt(x, z, t)
  const far = Math.min(1, Math.max(0, (z + 24) / 18))
  return h * (0.25 + 0.75 * far * far * (3 - 2 * far)) * swell.value
}
export const seaHeight = (x: number, z: number, t: number) => calmHeight(x, z, t) + touchHeight(x, z, t)

type Point = { x: number; y: number; z: number }
/**
 * Where the eye meets the water when it looks that way (length 1). null = sky, or farther than `far`.
 * Walks along the line, in long steps high above the water and in short ones near it. Rings and hollow are left out: they come from here.
 */
export function seaUnder(eye: Point, way: Point, t: number, far = 30): { x: number; z: number } | null {
  const above = (l: number) => eye.y + way.y * l - calmHeight(eye.x + way.x * l, eye.z + way.z * l, t)
  let near = 0, gap = above(0)
  if (gap < 0) return null
  while (near < far) {
    let next = near + Math.max(0.06, gap * 0.3)
    gap = above(next)
    if (gap > 0) {
      near = next
      continue
    }
    for (let i = 0; i < 14; i++) {
      const middle = (near + next) / 2
      if (above(middle) > 0) near = middle
      else next = middle
    }
    return next < far ? { x: eye.x + way.x * next, z: eye.z + way.z * next } : null
  }
  return null
}

const f = (n: number) => n.toFixed(4)
export const SEA_GLSL = /* glsl */ `
uniform float uSwell;
uniform float uTime;
${TOUCH_GLSL}
float waves(vec2 p, float t){
  float h = 0.95*sin(0.4*p.x - 0.95 + 0.12*p.y + 0.22*sin(t*0.45));
  ${WAVES.map(([dx, dz, a, k, s]) => `h += ${f(a)}*(exp(sin((p.x*${f(dx)}+p.y*${f(dz)})*${f(k)}+t*${f(s)})-1.0)*2.0-0.9);`).join('\n  ')}
  h *= (0.25+0.75*smoothstep(-24.0,-6.0,p.y))*uSwell;
  return h + pushAt(p, t);
}
float seaHeight(vec2 p, float t){ return waves(p, t) + ringsAt(p).x; }
vec3 seaNormal(vec2 p, float t){
  float e=0.03, h=waves(p,t);
  return normalize(vec3(vec2(h-waves(p+vec2(e,0.),t), h-waves(p+vec2(0.,e),t)) - ringsAt(p).yz*e, e).xzy);
}`

export type Float = { x: number; z: number; draft: number; tilt: number; rest: [number, number, number]; reach: number }
const normal = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), slope = new THREE.Quaternion(), pose = new THREE.Quaternion(), euler = new THREE.Euler()

/** Lets a thing ride the height and slope of the sea. calm 1 = it hardly moves, for reading and turning the knob. */
export function floatOn(obj: THREE.Object3D, t: number, { x, z, draft, tilt, rest, reach }: Float, calm = 0, lean = 0) {
  const right = seaHeight(x + reach, z, t), left = seaHeight(x - reach, z, t), front = seaHeight(x, z + reach, t), back = seaHeight(x, z - reach, t)
  const h = (right + left + front + back + seaHeight(x, z, t) * 2) / 6, k = tilt * (1 - calm * 0.86)
  obj.position.set(x, h - draft, z)
  normal.set((left - right) * k, 2 * reach, (back - front) * k).normalize()
  slope.setFromUnitVectors(up, normal)
  pose.setFromEuler(euler.set(rest[0] * (1 - calm) + lean, rest[1] + Math.sin(t * 0.35 + x) * 0.07 * (1 - calm), rest[2] * (1 - calm)))
  obj.quaternion.copy(slope).multiply(pose)
}
