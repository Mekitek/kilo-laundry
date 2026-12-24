// Glossy white foam balls. They sit around floating things or drift in rafts, and always ride the waves.
import * as THREE from 'three'
import type { Engine } from './engine.ts'
import type { Materials } from './materials.ts'
import { seaHeight } from './sea.ts'

export function createRandom(seed: number) {
  const next = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
  return { next, range: (a: number, b: number) => a + (b - a) * next() }
}
export type Random = ReturnType<typeof createRandom>

export const foamMaterial = ({ toy }: Materials, { level }: Engine) =>
  toy(new THREE.MeshPhysicalMaterial({
    color: '#fbf6f3', roughness: 0.38,
    ...(level === 'full' ? { clearcoat: 0.8, clearcoatRoughness: 0.2, iridescence: 0.55, iridescenceIOR: 1.35, iridescenceThicknessMinimum: 160, iridescenceThicknessMaximum: 420 } : {}),
  }), { rim: '#e4e6ff', rimPower: 0.1, gloss: 0.6 })

type Ball = { on: THREE.Object3D | null; x: number; y: number; z: number; r: number; up: number; phase: number }
const matrix = new THREE.Matrix4(), place = new THREE.Vector3(), still = new THREE.Quaternion(), size = new THREE.Vector3()

export class Foam {
  mesh!: THREE.InstancedMesh
  private balls: Ball[] = []
  private readonly random: Random
  private readonly share: number
  /** share: part of the balls to keep, for phones. */
  constructor(random: Random, share: number) {
    this.random = random
    this.share = share
  }
  /** Piles along the water line of a box. clump gives how dense it is at a place, 0 to 1. */
  ring(on: THREE.Object3D, halfX: number, halfZ: number, y: number, count: number, clump: (x: number, z: number) => number) {
    const { next, range } = this.random
    count = Math.round(count * this.share)
    for (let i = 0; i < 6000 && count > 0; i++) {
      const box = 4 * (halfX + halfZ)
      let s = next() * box, x: number, z: number, nx = 0, nz = 0
      if (s < 2 * halfX) { x = -halfX + s; z = halfZ; nz = 1 }
      else if ((s -= 2 * halfX) < 2 * halfZ) { x = halfX; z = halfZ - s; nx = 1 }
      else if ((s -= 2 * halfZ) < 2 * halfX) { x = halfX - s; z = -halfZ; nz = -1 }
      else { s -= 2 * halfX; x = -halfX; z = -halfZ + s; nx = -1 }
      const dense = clump(x, z)
      if (next() > dense) continue
      const big = (0.55 + 0.65 * dense) * (this.share < 1 ? 1.25 : 1), out = next() ** 1.7 * 0.42, r = (0.034 + 0.125 * next() ** 2.4) * big * (1 - out * 0.9)
      this.balls.push({ on, x: x + nx * (out + r * 0.35), y, z: z + nz * (out + r * 0.35), r, up: r * range(-0.1, 0.35) + Math.max(0, 0.2 - out) * next() * 0.75 * big, phase: next() * 6.3 })
      count--
    }
    return this
  }
  raft(x: number, z: number, wide: number, count: number) {
    const { next, range } = this.random
    for (let i = 0; i < count * this.share; i++) {
      const a = next() * 6.283, q = next() ** 0.7 * wide, r = (0.032 + 0.13 * next() ** 2.6) * (1.15 - (q / wide) * 0.6) * (this.share < 1 ? 1.25 : 1)
      this.balls.push({ on: null, x: x + Math.cos(a) * q * 1.35, y: 0, z: z + Math.sin(a) * q * 0.75, r, up: r * range(-0.1, 0.3) + (1 - q / wide) * 0.1 * next(), phase: next() * 6.3 })
    }
    return this
  }
  build({ keep, level }: Engine, material: THREE.Material) {
    this.mesh = keep(new THREE.InstancedMesh(keep(new THREE.IcosahedronGeometry(1, level === 'full' ? 3 : 2)), material, this.balls.length))
    this.mesh.castShadow = level === 'full'
    this.mesh.receiveShadow = true
    this.mesh.frustumCulled = false
    this.mesh.layers.set(1)
    return this.mesh
  }
  update(t: number) {
    this.balls.forEach((b, i) => {
      if (b.on) place.set(b.x, b.y, b.z).applyMatrix4(b.on.matrixWorld)
      else place.set(b.x + Math.sin(t * 0.13 + b.z) * 0.25, 0, b.z + Math.cos(t * 0.11 + b.x * 0.3) * 0.15)
      place.x += 0.012 * Math.sin(t * 1.3 + b.phase)
      place.y = seaHeight(place.x, place.z, t) + b.up + 0.01 * Math.sin(t * 1.7 + b.phase)
      this.mesh.setMatrixAt(i, matrix.compose(place, still, size.setScalar(b.r * (1 + 0.05 * Math.sin(t * 0.9 + b.phase * 3)))))
    })
    this.mesh.instanceMatrix.needsUpdate = true
  }
}

/** Suds on the water line behind the machine door. */
export function createSuds({ keep }: Engine, material: THREE.Material, water: THREE.PlaneGeometry, middle: number, random: Random) {
  const list = Array.from({ length: 34 }, () => ({ at: Math.floor(random.range(3, 58)), r: random.range(0.025, 0.075), y: random.range(-0.02, 0.05), z: random.range(0, 0.09), phase: random.next() * 6.3 }))
  const mesh = keep(new THREE.InstancedMesh(keep(new THREE.IcosahedronGeometry(1, 2)), material, list.length))
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  const line = water.attributes.position
  return {
    mesh,
    update(t: number) {
      list.forEach(({ at, r, y, z, phase }, i) => {
        const x = line.getX(at), h = line.getY(at)
        place.set(x, middle + h + y * 0.6, line.getZ(at) + 0.01 - z)
        mesh.setMatrixAt(i, matrix.compose(place, still, size.setScalar(Math.hypot(x, h) < 0.62 ? r * (1 + 0.1 * Math.sin(t * 2 + phase)) : 1e-4)))
      })
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}
