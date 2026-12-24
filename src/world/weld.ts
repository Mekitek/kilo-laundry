// Fewer things to draw for phones: parts that never move against each other become one mesh.
import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

type Keep = <T extends { dispose(): void }>(thing: T) => T
type Painted = THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>

/** The colours of the parts move into the vertices. All other settings come from the material of the first part. */
export function weld(group: THREE.Object3D, parts: THREE.Mesh[], keep: Keep): Painted {
  group.updateWorldMatrix(true, false)
  const home = group.matrixWorld.clone().invert(), place = new THREE.Matrix4()
  const pieces = (parts as Painted[]).map((part) => {
    part.updateWorldMatrix(true, false)
    const { position, normal, color } = part.geometry.attributes, { index } = part.geometry
    // Shared materials turn white below, so the real colour is remembered.
    const paint: THREE.Color = (part.material.userData.paint ??= part.material.color.clone())
    const colors = new Float32Array(position.count * 3), piece = new THREE.BufferGeometry()
    for (let i = 0; i < position.count; i++) {
      colors[i * 3] = paint.r * (color ? color.getX(i) : 1)
      colors[i * 3 + 1] = paint.g * (color ? color.getY(i) : 1)
      colors[i * 3 + 2] = paint.b * (color ? color.getZ(i) : 1)
    }
    piece.setAttribute('position', position.clone())
    piece.setAttribute('normal', normal.clone())
    piece.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    piece.setAttribute('aLocal', position.clone()) // place inside the part, for woven stripes
    piece.setIndex(index ? index.clone() : Array.from({ length: position.count }, (_, i) => i))
    piece.applyMatrix4(place.multiplyMatrices(home, part.matrixWorld))
    return piece
  })
  const { material } = parts[0] as Painted
  material.color.set(1, 1, 1)
  material.vertexColors = true
  material.defines = { ...material.defines, WELDED: '' }
  const one = new THREE.Mesh(keep(mergeGeometries(pieces)), material)
  one.castShadow = parts.some((part) => part.castShadow)
  one.receiveShadow = parts.some((part) => part.receiveShadow)
  for (const part of parts) part.removeFromParent()
  group.add(one)
  return one
}

/** Round ball with shared corners: a sixth of the corner work of the one from three.js. */
export function ball(detail: number) {
  const round = new THREE.IcosahedronGeometry(1, detail)
  round.deleteAttribute('uv')
  return mergeVertices(round)
}
