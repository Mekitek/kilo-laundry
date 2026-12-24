import * as THREE from 'three'

type Light = Record<'uHor' | 'uMid' | 'uTop' | 'uZen' | 'uGlow' | 'uDeep' | 'uBody' | 'uLite' | 'uFloor' | 'uFoamLo' | 'uFoamHi' | 'uSunCol', string> & { sun: [number, number, number]; glow: number }

const MORNING: Light = {
  uHor: '#ffeee2', uMid: '#fff8f1', uTop: '#c6eef2', uZen: '#9fdfe8', uGlow: '#ffb48f', glow: 0.16,
  uDeep: '#0b62a8', uBody: '#2c9fd6', uLite: '#b4ecec', uFloor: '#9fd8ea', uFoamLo: '#9fd6e6', uFoamHi: '#fffbf6',
  uSunCol: '#fff0dc', sun: [-0.62, 0.72, 0.42],
}
/** The light comes from the west, so Mount Agung in the north-east glows pink. */
const SUNSET: Light = {
  uHor: '#ffbe8a', uMid: '#ffd3b0', uTop: '#f8bcc4', uZen: '#a99fdc', uGlow: '#ff8a5c', glow: 0.22,
  uDeep: '#1f5aa6', uBody: '#4f97d6', uLite: '#ffd0bd', uFloor: '#93c0e2', uFoamLo: '#b7a9d4', uFoamHi: '#fff2e6',
  uSunCol: '#ffbd8a', sun: [-0.78, 0.36, 0.52],
}
const COLOURS = ['uHor', 'uMid', 'uTop', 'uZen', 'uGlow', 'uDeep', 'uBody', 'uLite', 'uFloor', 'uFoamLo', 'uFoamHi', 'uSunCol'] as const
const linear = (l: Light) => Object.fromEntries(COLOURS.map((k) => [k, new THREE.Color(l[k]).multiplyScalar(k === 'uGlow' ? l.glow : 1)])) as Record<(typeof COLOURS)[number], THREE.Color>
const from = linear(MORNING), to = linear(SUNSET)
const sunFrom = new THREE.Vector3(...MORNING.sun).normalize(), sunTo = new THREE.Vector3(...SUNSET.sun).normalize()

/** Colours that sky, sea, foam and mountain share. */
export const daylight = {
  ...(Object.fromEntries(COLOURS.map((k) => [k, { value: from[k].clone() }])) as Record<(typeof COLOURS)[number], { value: THREE.Color }>),
  uSun: { value: sunFrom.clone() },
  uDay: { value: 0 },
}
/** 0 = fresh morning, 1 = Bali sunset. */
export function setDaylight(k: number) {
  if (k === daylight.uDay.value) return
  daylight.uDay.value = k
  for (const name of COLOURS) daylight[name].value.lerpColors(from[name], to[name], k)
  daylight.uSun.value.copy(sunFrom).lerp(sunTo, k).normalize()
}
