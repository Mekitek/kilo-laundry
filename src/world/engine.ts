import * as THREE from 'three'
import { BAKE_FOAM, BAKE_RIPPLE, FULLSCREEN_VERT, GRADE_GLSL } from './glsl.ts'

/** full = refraction, soft focus and big shadows. phone = same shapes and colours, drawn once. */
export type Level = 'phone' | 'full'
/** Between two heavy steps: tells how far the start is and lets the browser draw and react. Throws when nobody waits for the world any more. */
export type Rest = () => Promise<void>

export type Engine = {
  renderer: THREE.WebGLRenderer
  level: Level
  foam: THREE.Texture
  ripple: THREE.Texture
  /** Draws one material over the whole target. null = screen. */
  blit: (material: THREE.Material, target: THREE.WebGLRenderTarget | null) => void
  /** Remembers what has to be freed at the end. */
  keep: <T extends { dispose(): void }>(thing: T) => T
  dispose: () => void
}

// Phones draw straight to the screen, so the colour grade runs inside every material there.
const HOOK = 'vec3 CustomToneMapping( vec3 color ) { return color; }'
if (THREE.ShaderChunk.tonemapping_pars_fragment.includes(HOOK)) {
  THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(HOOK, `${GRADE_GLSL}\nvec3 CustomToneMapping( vec3 color ) { return grade( color ); }`)
}

export function createEngine(canvas: HTMLCanvasElement, level: Level): Engine {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: level === 'phone', powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: false })
  renderer.debug.checkShaderErrors = import.meta.env.DEV
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = level === 'full' ? THREE.VSMShadowMap : THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = level === 'phone' ? THREE.CustomToneMapping : THREE.NoToneMapping
  renderer.setClearColor(0x000000, 0)

  const trash: { dispose(): void }[] = [renderer]
  const keep: Engine['keep'] = (thing) => {
    trash.push(thing)
    return thing
  }
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const quad = new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)))
  quad.frustumCulled = false
  const scene = new THREE.Scene()
  scene.add(quad)
  const blit: Engine['blit'] = (material, target) => {
    quad.material = material
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
  }
  const size = level === 'full' ? 1024 : 512
  const bake = (fragmentShader: string, type: THREE.TextureDataType) => {
    const target = keep(new THREE.WebGLRenderTarget(size, size, {
      type, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: level === 'full' ? 8 : 2,
    }))
    const material = new THREE.ShaderMaterial({ vertexShader: FULLSCREEN_VERT, fragmentShader, depthTest: false, depthWrite: false })
    blit(material, target)
    material.dispose()
    return target.texture
  }
  const foam = bake(BAKE_FOAM, THREE.UnsignedByteType), ripple = bake(BAKE_RIPPLE, THREE.HalfFloatType)
  renderer.setRenderTarget(null)
  return {
    renderer, level, foam, ripple, blit, keep,
    dispose() {
      for (const thing of trash.reverse()) thing.dispose()
    },
  }
}

type Card = { color: string; intensity: number; pos: [number, number, number]; size: [number, number] }
/** Soft studio light: a painted room with bright boxes, baked into an environment map. */
export function studio(engine: Engine, { top, mid, bottom, cards }: { top: string; mid: string; bottom: string; cards: Card[] }) {
  const room = new THREE.Scene()
  room.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(mid) }, c: { value: new THREE.Color(bottom) } },
    vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 v; uniform vec3 a,b,c; void main(){ float y=normalize(v).y; gl_FragColor=vec4(y>0.?mix(b,a,pow(y,.6)):mix(b,c,pow(-y,.5)),1.); }',
  })))
  for (const { color, intensity, pos, size } of cards) {
    const card = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }))
    card.position.set(...pos)
    card.lookAt(0, 0, 0)
    room.add(card)
  }
  const { renderer } = engine, toneMapping = renderer.toneMapping
  renderer.toneMapping = THREE.NoToneMapping
  const generator = new THREE.PMREMGenerator(renderer), target = engine.keep(generator.fromScene(room, 0.02))
  generator.dispose()
  renderer.toneMapping = toneMapping
  room.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose()
      o.material.dispose()
    }
  })
  return target.texture
}
