// Liquid glass of the page. The finished picture is copied, blurred in two strengths, and drawn again inside every lens:
// bent and split into colours at the edge, calm in the middle. In the canvas it works in every browser, on phones too.
import * as THREE from 'three'
import { MOST_LENSES, type Lens } from '../lib/lens.ts'
import type { Engine } from './engine.ts'
import { FULLSCREEN_VERT } from './glsl.ts'

export function createGlass({ keep, blit, renderer }: Engine) {
  const plain = () => keep(new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }))
  /** 1/2, 1/4, 1/8 and 1/16 of the page in CSS pixels, and the way back up. */
  const down = [plain(), plain(), plain(), plain()], clear = plain(), wide = plain(), soft = plain()
  let picture = new THREE.FramebufferTexture(4, 4)
  keep({ dispose: () => picture.dispose() })
  const pass = (main: string) => keep(new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: null as THREE.Texture | null }, px: { value: new THREE.Vector2() } },
    fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; vec3 at(float x, float y){ return texture2D(t, vUv + px*vec2(x,y)).rgb; } void main(){ gl_FragColor = vec4(${main}, 1.); }`,
  }))
  const shrink = pass('(at(0.,0.)*4. + at(1.,1.) + at(-1.,-1.) + at(1.,-1.) + at(-1.,1.)) / 8.')
  const grow = pass('(at(-2.,0.) + at(2.,0.) + at(0.,2.) + at(0.,-2.) + 2.*(at(1.,1.) + at(-1.,-1.) + at(1.,-1.) + at(-1.,1.))) / 12.')
  const step = (material: typeof shrink, from: THREE.Texture, to: THREE.WebGLRenderTarget, reach: number, { width, height }: { width: number; height: number }) => {
    material.uniforms.t.value = from
    material.uniforms.px.value.set(reach / width, reach / height)
    blit(material, to)
  }

  const boxes = new THREE.InstancedBufferAttribute(new Float32Array(MOST_LENSES * 4), 4), looks = new THREE.InstancedBufferAttribute(new Float32Array(MOST_LENSES * 4), 4), lights = new THREE.InstancedBufferAttribute(new Float32Array(MOST_LENSES), 1)
  const shape = keep(new THREE.InstancedBufferGeometry()), square = new THREE.PlaneGeometry(2, 2)
  shape.setIndex(square.index)
  shape.setAttribute('position', square.getAttribute('position'))
  for (const [name, values] of [['aBox', boxes], ['aLook', looks], ['aLight', lights]] as const) shape.setAttribute(name, values.setUsage(THREE.DynamicDrawUsage))
  const uniforms = { tPicture: { value: picture as THREE.Texture }, tClear: { value: clear.texture }, tSoft: { value: soft.texture }, uPage: { value: new THREE.Vector2(1, 1) }, uDots: { value: 1 } }
  const material = keep(new THREE.ShaderMaterial({
    uniforms, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `attribute vec4 aBox, aLook; attribute float aLight; uniform vec2 uPage;
      varying vec2 vAt, vMiddle; flat varying vec2 vHalf; flat varying vec4 vLook; flat varying float vLight;
      void main(){
        vHalf = aBox.zw*.5; vLook = aLook; vLight = aLight; vMiddle = aBox.xy + vHalf;
        vAt = position.xy*(vHalf + 1.);
        vec2 p = (vMiddle + vAt)/uPage; gl_Position = vec4(p.x*2.-1., 1.-p.y*2., 0., 1.);
      }`,
    fragmentShader: /* glsl */ `uniform sampler2D tPicture, tClear, tSoft; uniform vec2 uPage; uniform float uDots;
      varying vec2 vAt, vMiddle; flat varying vec2 vHalf; flat varying vec4 vLook; flat varying float vLight;
      vec2 on(vec2 p){ p = (vMiddle + p)/uPage; return vec2(p.x, 1.-p.y); }
      void main(){
        float corner = vLook.x, rim = vLook.y, bend = vLook.z, soft = vLook.w;
        vec2 q = abs(vAt) - vHalf + corner;
        float far = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - corner; // < 0 inside
        float cover = clamp(.5 - far*uDots, 0., 1.)*vLight;
        if (cover <= 0.) discard;
        vec2 out_ = sign(vAt)*(q.x > 0. && q.y > 0. ? normalize(q) : q.x > q.y ? vec2(1., 0.) : vec2(0., 1.));
        // The edge is round like that of a drop: steep outside, flat where the middle begins.
        float t = clamp(-far/rim, 0., 1.), steep = 1. - sqrt(1. - (1.-t)*(1.-t));
        vec2 push = -out_*bend*steep;
        vec3 edge = vec3(texture2D(tPicture, on(vAt + push*.92)).r, texture2D(tPicture, on(vAt + push)).g, texture2D(tPicture, on(vAt + push*1.08)).b);
        vec2 here = on(vAt + push);
        vec3 middle = mix(texture2D(tClear, here).rgb, texture2D(tSoft, here).rgb, soft);
        vec3 c = mix(edge, middle, smoothstep(.0, mix(.85, .62, soft), t));
        c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1.16);
        // Light from the top left runs along the edge, and leaves on the other side.
        float side = dot(out_, vec2(-.55, -.835)), glow = steep*(.10 + .42*pow(max(side, 0.), 2.) + .26*pow(max(-side, 0.), 3.));
        c = mix(c*(1. - mix(.09, .03, soft)*smoothstep(.55, .0, abs(t - .45))), vec3(1.), glow);
        gl_FragColor = vec4(c, cover);
      }`,
  }))
  const mesh = new THREE.Mesh(shape, material), scene = new THREE.Scene(), camera = new THREE.Camera()
  mesh.frustumCulled = false
  scene.add(mesh)

  return {
    /** w, h: the page in CSS pixels. size: the canvas in its own dots. */
    resize(w: number, h: number, size: { w: number; h: number }) {
      picture.dispose()
      picture = new THREE.FramebufferTexture(size.w, size.h)
      picture.minFilter = picture.magFilter = THREE.LinearFilter
      picture.generateMipmaps = false
      uniforms.tPicture.value = picture
      uniforms.uPage.value.set(w, h)
      uniforms.uDots.value = size.w / w
      down.forEach((target, i) => target.setSize(Math.max(2, Math.round(w / 2 ** (i + 1))), Math.max(2, Math.round(h / 2 ** (i + 1)))))
      clear.setSize(down[0].width, down[0].height)
      soft.setSize(down[1].width, down[1].height)
      wide.setSize(down[2].width, down[2].height)
    },
    /** Goes over the finished picture on the screen. */
    draw(lenses: readonly Lens[]) {
      if (!lenses.length) return
      lenses.forEach((l, i) => {
        boxes.setXYZW(i, l.x, l.y, l.w, l.h)
        looks.setXYZW(i, l.round, l.rim, l.bend, l.soft)
        lights.setX(i, l.alpha)
      })
      boxes.needsUpdate = looks.needsUpdate = lights.needsUpdate = true
      shape.instanceCount = lenses.length
      renderer.setRenderTarget(null)
      renderer.copyFramebufferToTexture(picture)
      let from: THREE.Texture = picture
      down.forEach((to, i) => {
        step(shrink, from, to, i ? 0.5 : 0.3, to)
        from = to.texture
      })
      step(grow, down[1].texture, clear, 0.5, down[1])
      step(grow, down[3].texture, wide, 0.5, down[3])
      step(grow, wide.texture, soft, 0.5, wide)
      const auto = renderer.autoClear
      renderer.autoClear = false
      renderer.setRenderTarget(null)
      renderer.render(scene, camera)
      renderer.autoClear = auto
    },
  }
}
