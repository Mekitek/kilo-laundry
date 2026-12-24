// Small bubbles with a sock and a towel in them, that drift around the big one. A hand pushes them away, and so does the burst.
import * as THREE from 'three'
import { createSpring, type Direction } from '../lib/bubble.ts'
import type { Engine } from './engine.ts'
import { createFilm } from './film.ts'
import type { Maker } from './models.ts'

/** Place seen from the middle of the big bubble, size of the bubble and of the cloth, and how the cloth lies in it. */
const spots = (tall: boolean) => tall
  ? [{ x: -1.52, y: 1.62, z: -0.5, size: 0.43, scale: 0.4, turn: [0.2, -0.5, 0.35] }, { x: 1.62, y: -1.42, z: 0.35, size: 0.36, scale: 0.3, turn: [0.75, 0.5, -0.2] }]
  : [{ x: 2.05, y: 1.32, z: -0.7, size: 0.52, scale: 0.48, turn: [0.2, -0.5, 0.35] }, { x: 1.86, y: -1.12, z: 0.5, size: 0.46, scale: 0.38, turn: [0.75, 0.5, -0.2] }, { x: -1.74, y: -1.2, z: 0.3, size: 0.29, scale: 0, turn: [0, 0, 0] }]

export function createMoons(engine: Engine, { shapes, materials, add }: Maker, light: Record<string, THREE.IUniform>, tall: boolean) {
  const group = new THREE.Group(), globe = new THREE.Sphere(), hit = new THREE.Vector3(), way = new THREE.Vector3()
  const cloths = [() => ({ shape: shapes.sock, skin: materials.cloth('#fff3ea', '#ffffff', { vertexColors: true }) }), () => ({ shape: shapes.towel3, skin: materials.cloth('#ffd766', '#fff0b0', { vertexColors: true }, { stripe: 1 }) })]
  const moons = spots(tall).map((spot, i) => {
    const film = createFilm(engine, light, spot.size, 0.17 + i * 0.29, 11 + (spot.z > 0 ? 0.5 : -0.5), false), cloth = new THREE.Group()
    group.add(film.group)
    if (spot.scale) {
      const { shape, skin } = cloths[i]()
      shape.computeBoundingSphere()
      const { x, y, z } = shape.boundingSphere!.center
      // Nothing stands in their shadow.
      add(cloth, shape, skin, [-x, -y, -z]).castShadow = false
      cloth.scale.setScalar(spot.scale)
      group.add(cloth)
    }
    return { spot, film, cloth, at: new THREE.Vector3(), aside: createSpring(26, 4.2), wobble: createSpring(120, 4), dent: createSpring(150, 11), turn: createSpring(8, 1.6), touch: [0, 0, 1] as Direction, way: new THREE.Vector3(), held: false }
  })
  const under = (ray: THREE.Ray, m: (typeof moons)[number]) => ray.intersectSphere(globe.set(m.at, m.spot.size * 1.05), hit)
  /** Away from the hand, never towards the eye. */
  const kick = (m: (typeof moons)[number], speed: number) => {
    hit.sub(m.at).divideScalar(m.spot.size)
    m.touch = [hit.x, hit.y, hit.z]
    m.way.set(-hit.x, -hit.y, 0)
    if (m.way.length() < 0.2) m.way.set(m.spot.x, m.spot.y, 0)
    m.way.normalize()
    m.aside.speed += speed
    m.wobble.speed += speed * 1.1
    m.turn.speed += speed * 2.2
  }
  return {
    group,
    show(middle: THREE.Vector3, t: number, risen: number) {
      moons.forEach((m, i) => {
        const { x, y, z, turn } = m.spot, s = i * 2.1
        m.at.set(x + Math.sin(t * 0.5 + s) * 0.12, y + Math.sin(t * 0.72 + s * 1.7) * 0.11 - (1 - risen) * (1 + i * 0.7), z).add(middle).addScaledVector(way.copy(m.way), m.aside.at)
        m.cloth.position.copy(m.at)
        m.cloth.rotation.set(turn[0] + Math.sin(t * 0.6 + s) * 0.16, turn[1] + Math.sin(t * 0.38 + s) * 0.5 + m.turn.at, turn[2] + Math.sin(t * 0.47 + s) * 0.14)
        m.film.show(m.at, { touch: m.touch, dent: m.dent.at, stir: Math.min(1, Math.abs(m.wobble.speed) * 0.5), phase: t * 14, wobble: m.wobble.at })
      })
    },
    pass(dt: number) {
      for (let left = Math.min(dt, 1); left > 1e-9; left -= 1 / 120) for (const m of moons) {
        const step = Math.min(1 / 120, left)
        m.aside.pass(m.held ? 0.16 : 0, step)
        m.wobble.pass(0, step)
        m.turn.pass(0, step)
        m.dent.pass(m.held ? 0.13 : 0, step)
      }
    },
    /** The line under a hand, or nothing. Tells whether it is on one of them. */
    aim(ray: THREE.Ray | null) {
      let any = false
      for (const m of moons) {
        const on: boolean = !!ray && !any && !!under(ray, m)
        if (on && !m.held) kick(m, 0.7)
        m.held = on
        any ||= on
      }
      return any
    },
    poke(ray: THREE.Ray) {
      const m = moons.find((one) => under(ray, one))
      if (m) kick(m, 2.4)
      return !!m
    },
    /** The big bubble has burst: all are blown away from it for a moment. */
    blow() {
      for (const m of moons) {
        m.way.set(m.spot.x, m.spot.y, m.spot.z).normalize()
        m.aside.speed += 2.6
        m.wobble.speed += 1.6
        m.turn.speed += 5
      }
    },
  }
}
