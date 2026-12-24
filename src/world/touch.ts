// What hands do to the sea: a ring for every click or tap, and a soft hollow that glides after the mouse.
// Both run on their own time in seconds, so they stay quick while the sea itself is slow.

export type Ring = { x: number; z: number; age: number; strength: number }

/** Seconds from the click until the ring is gone. */
export const LIFE = 4
/** Far more than anybody can click in one life. */
export const MOST_RINGS = 64
export const SPEED = 1.9, FADE = 0.8
/** All rings on the water. Each runs to its end, however many come after it. */
export const rings: Ring[] = []
/** The hollow under the mouse: x and z in the world, and how deep, 0 to 1. Goes to the graphics card as it is. */
export const push = { x: 0, y: 0, z: 0 }
const aim = { x: 0, z: 0, on: false }

/** A click on water that already moves gives a weaker ring: many quick clicks make one restless spot, not a heap of water. */
export function dropRing(x: number, z: number, strength: number) {
  if (rings.length >= MOST_RINGS) return
  let busy = 0
  for (const ring of rings) busy += (ring.strength / strength) * Math.exp(-3 * ring.age - 0.5 * ((x - ring.x) ** 2 + (z - ring.z) ** 2))
  rings.push({ x, z, age: 0, strength: strength * Math.max(0.5, 1 - busy * 0.6) })
}
/** Where the mouse is on the water. null = nowhere, the hollow fades. */
export function aimPush(x: number | null, z = 0) {
  aim.on = x !== null
  if (x === null) return
  aim.x = x
  aim.z = z
}
/** Lets time pass, in seconds. */
export function moveTouch(dt: number) {
  for (const ring of rings) ring.age += dt
  // The oldest is always the first.
  while (rings.length && rings[0].age >= LIFE) rings.shift()
  if (aim.on) {
    const follow = push.z < 0.02 ? 1 : 1 - Math.exp(-dt * 6)
    push.x += (aim.x - push.x) * follow
    push.y += (aim.z - push.y) * follow
  }
  push.z += ((aim.on ? 1 : 0) - push.z) * (1 - Math.exp(-dt * 2.6))
}
export function stillWater() {
  rings.length = 0
  push.x = push.y = push.z = 0
  aim.on = false
}

/** How much higher or lower the sea is through all this. The graphics card does the same below. */
export function touchHeight(x: number, z: number, t: number): number {
  let h = 0
  for (const { x: rx, z: rz, age, strength } of rings) {
    const q = Math.sqrt((x - rx) ** 2 + (z - rz) ** 2 + 0.04) - age * SPEED
    if (Math.abs(q) > 2.2) continue
    h += strength * Math.sin(q * 5.2) * Math.exp(-q * q * 1.3 - age * FADE) * (1 - Math.exp(-age * 6)) * Math.min(1, LIFE - age)
  }
  if (push.z > 0.001) {
    const d = Math.sqrt((x - push.x) ** 2 + (z - push.y) ** 2 + 0.04)
    h += push.z * (-0.32 * Math.exp(-d * d * 0.9) + 0.09 * Math.sin(d * 4 - t * 6) * Math.exp(-d * 0.7))
  }
  return h
}

/** The rings come ready made from a small picture of the sea from above (rings.ts): height, slope in x and z, and foam on the crest. */
export const TOUCH_GLSL = /* glsl */ `
uniform sampler2D tRings; uniform vec4 uRings; uniform vec3 uPush;
vec4 ringsAt(vec2 p){
  if (uRings.w < 0.5) return vec4(0.);
  vec2 u = (p-uRings.xy)*uRings.z, m = smoothstep(vec2(.5), vec2(.46), abs(u));
  return texture2D(tRings, u+.5)*m.x*m.y;
}
float pushAt(vec2 p, float t){
  vec2 w = p-uPush.xy; float d = sqrt(dot(w, w)+.04); if (uPush.z < .001 || d > 8.) return 0.;
  return uPush.z*(-.32*exp(-d*d*.9) + .09*sin(d*4.-t*6.)*exp(-d*.7));
}`
/** One ring, l = way from its middle. x = height, y = slope along the way out, z = foam. */
export const RING_GLSL = /* glsl */ `
vec3 ringAt(float l, float age, float strength){
  float q = l - age*${SPEED.toFixed(4)}, e = strength*exp(-q*q*1.3 - age*${FADE})*(1.-exp(-age*6.))*min(1., ${LIFE.toFixed(1)}-age), s = sin(q*5.2);
  return vec3(e*s, e*(5.2*cos(q*5.2) - 2.6*q*s), smoothstep(.55, 1., s)*e*7.);
}`
