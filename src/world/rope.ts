// The rope of the shop cards, drawn flat over the finished picture: three strands of cotton, lit from above.
import * as THREE from 'three'
import type { Engine } from './engine.ts'

const MOST = 260
export function createRope({ keep, renderer }: Engine) {
  const spots = new THREE.BufferAttribute(new Float32Array(MOST * 2 * 2), 2), marks = new THREE.BufferAttribute(new Float32Array(MOST * 2 * 3), 3)
  const shape = keep(new THREE.BufferGeometry()), order: number[] = []
  for (let i = 0; i < MOST - 1; i++) order.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3)
  shape.setIndex(order)
  // three wants a position; it is not used.
  shape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOST * 2 * 3), 3))
  shape.setAttribute('aSpot', spots.setUsage(THREE.DynamicDrawUsage))
  shape.setAttribute('aMark', marks.setUsage(THREE.DynamicDrawUsage))
  const uniforms = { uPage: { value: new THREE.Vector2(1, 1) }, uDots: { value: 1 }, uThick: { value: 3.4 } }
  const material = keep(new THREE.ShaderMaterial({
    uniforms, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `attribute vec2 aSpot; attribute vec3 aMark; uniform vec2 uPage; varying vec3 vMark; void main(){ vMark = aMark; vec2 p = aSpot/uPage; gl_Position = vec4(p.x*2.-1., 1.-p.y*2., 0., 1.); }`,
    // x: pixels along, y: pixels from the middle, up is +, z: how clear.
    fragmentShader: /* glsl */ `varying vec3 vMark; uniform float uDots, uThick;
      void main(){
        float v = vMark.y/uThick, strand = fract(vMark.x/(uThick*2.1) + v*.62), bulge = sin(3.14159*strand);
        // The strands stand out a little, so the edge is not a ruler line.
        float cover = clamp((uThick*(.90 + .12*bulge) - abs(vMark.y))*uDots + .5, 0., 1.)*vMark.z;
        if (cover <= 0.) discard;
        vec3 c = mix(vec3(.60,.47,.36), vec3(1.,.95,.85), smoothstep(.0, .75, bulge));
        c *= .80 + .26*smoothstep(-1., .7, v);
        gl_FragColor = vec4(c, cover);
      }`,
  }))
  const mesh = new THREE.Mesh(shape, material), scene = new THREE.Scene(), camera = new THREE.Camera()
  mesh.frustumCulled = false
  scene.add(mesh)
  return {
    resize(w: number, h: number, dots: number) {
      uniforms.uPage.value.set(w, h)
      uniforms.uDots.value = dots
      uniforms.uThick.value = w < 1000 ? 2.9 : 3.4
    },
    /** Lines of points: x, y on the page and how clear, 0 to 1. */
    draw(lines: readonly (readonly (readonly number[])[])[]) {
      const auto = renderer.autoClear, half = uniforms.uThick.value + 1
      renderer.autoClear = false
      renderer.setRenderTarget(null)
      for (const line of lines) {
        const n = Math.min(line.length, MOST)
        let along = 0
        for (let i = 0; i < n; i++) {
          const [x, y, light = 1] = line[i], [ax, ay] = line[Math.max(0, i - 1)], [bx, by] = line[Math.min(n - 1, i + 1)], long = Math.hypot(bx - ax, by - ay) || 1
          if (i) along += Math.hypot(x - ax, y - ay)
          const ux = ((by - ay) / long) * half, uy = (-(bx - ax) / long) * half
          spots.setXY(i * 2, x + ux, y + uy)
          spots.setXY(i * 2 + 1, x - ux, y - uy)
          marks.setXYZ(i * 2, along, half, light)
          marks.setXYZ(i * 2 + 1, along, -half, light)
        }
        spots.needsUpdate = marks.needsUpdate = true
        shape.setDrawRange(0, (n - 1) * 6)
        renderer.render(scene, camera)
      }
      renderer.autoClear = auto
    },
  }
}
