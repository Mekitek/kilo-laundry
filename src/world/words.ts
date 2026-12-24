// Draws the name and the titles as if they lay on the water. A small field of waves follows the hand: it bends the letters,
// turns them to glass where they were touched, and comes to rest again.
import * as THREE from 'three'
import type { Stroke } from '../lib/words.ts'
import type { WordPicture, WordPlace } from '../ui/words.ts'
import type { Engine } from './engine.ts'
import { FULLSCREEN_VERT } from './glsl.ts'

/** CSS pixels for one dot of the field. */
const CELL = 5

export function createWordPass({ keep, blit, renderer }: Engine) {
  const field = () => keep(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }))
  let [now, next] = [field(), field()], still = true
  const page = { value: new THREE.Vector2(1, 1) }
  // x = height, y = its speed, z and w = how far the hand has pulled the letters, in pixels.
  const wave = { t: { value: now.texture }, uCell: { value: new THREE.Vector2() }, uPage: page, uFrom: { value: new THREE.Vector2() }, uTo: { value: new THREE.Vector2() }, uTouch: { value: new THREE.Vector2() } }
  const step = keep(new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false, uniforms: wave, vertexShader: FULLSCREEN_VERT,
    fragmentShader: /* glsl */ `varying vec2 vUv; uniform sampler2D t; uniform vec2 uCell, uPage, uFrom, uTo, uTouch;
      void main(){
        vec4 c = texture2D(t, vUv), s = texture2D(t, vUv+vec2(uCell.x,0.)) + texture2D(t, vUv-vec2(uCell.x,0.)) + texture2D(t, vUv+vec2(0.,uCell.y)) + texture2D(t, vUv-vec2(0.,uCell.y));
        c.y = (c.y + (s.x*.25 - c.x)*.62)*.984; c.x = (c.x + c.y)*.997;
        c.zw = mix(c.zw, s.zw*.25, .10)*.9845;
        // uTouch.x: a hand passes, uTouch.y: a tap.
        if (uTouch.x + uTouch.y > 0.) {
          vec2 p = vec2(vUv.x, 1.-vUv.y)*uPage, way = uTo-uFrom; float l = dot(way, way), k = l > 0. ? clamp(dot(p-uFrom, way)/l, 0., 1.) : 0.;
          vec2 off = p-uFrom-way*k; float d2 = dot(off, off), near = exp(-d2/900.);
          c.zw += way*near*.42*uTouch.x; float pull = length(c.zw); c.zw *= min(1., 38./max(pull, .001));
          c.y -= near*min(sqrt(l), 60.)*.011*uTouch.x;
          c.y -= exp(-d2/1500.)*1.15*uTouch.y;
        }
        gl_FragColor = clamp(c, -60., 60.);
      }`,
  }))

  let pictures: { map: THREE.CanvasTexture; size: THREE.Vector2 }[] = []
  keep({ dispose: () => pictures.forEach(({ map }) => map.dispose()) })
  const look = {
    tWords: { value: null as THREE.Texture | null }, tField: wave.t, uPage: page, uCell: wave.uCell, uBox: { value: new THREE.Vector4() }, uAlpha: { value: 1 }, uStir: { value: 0 }, uTime: { value: 0 }, uCalm: { value: 1 },
  }
  const letters = keep(new THREE.ShaderMaterial({
    uniforms: look, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */ `uniform vec4 uBox; uniform vec2 uPage; varying vec2 vAt; void main(){ vAt = position.xy*.5+.5; vAt.y = 1.-vAt.y; vec2 p = (uBox.xy + vAt*uBox.zw)/uPage; gl_Position = vec4(p.x*2.-1., 1.-p.y*2., 0., 1.); }`,
    fragmentShader: /* glsl */ `varying vec2 vAt; uniform sampler2D tWords, tField; uniform vec2 uPage, uCell; uniform vec4 uBox; uniform float uAlpha, uStir, uTime, uCalm;
      vec4 ink(vec2 shift){ return texture2D(tWords, vAt - shift/uBox.zw); }
      void main(){
        vec2 p = uBox.xy + vAt*uBox.zw, shift = vec2(0.), slope = vec2(0.);
        if (uStir > 0.) {
          vec2 u = vec2(p.x, uPage.y-p.y)/uPage; vec4 f = texture2D(tField, u);
          slope = vec2(texture2D(tField, u+vec2(uCell.x,0.)).x - texture2D(tField, u-vec2(uCell.x,0.)).x, texture2D(tField, u-vec2(0.,uCell.y)).x - texture2D(tField, u+vec2(0.,uCell.y)).x);
          shift = (f.zw + slope*13.)*uStir*uCalm;
        }
        // Words that come or go are still under water: they sway, and lie flat when they are there.
        float under = 1.-uAlpha;
        shift += under*uCalm*vec2(13.*sin(p.y*.045 + uTime*3.1) + 6.*sin(p.y*.11 - uTime*4.), 9.*sin(p.x*.021 + uTime*2.6));
        float glass = smoothstep(.6, 13., length(shift))*(1.-.5*under);
        vec4 here = ink(shift);
        if (glass <= 0.) { gl_FragColor = here*uAlpha; return; }
        // What was stirred gets thin like water, so the sea shows through, and it splits the light at its edges.
        vec4 far = ink(shift*1.34), close = ink(shift*.72);
        vec3 n = normalize(vec3(-(slope*1.9 + shift*.018), 1.));
        vec3 pearl = mix(vec3(.80,.95,1.), .62+.38*cos(6.2831*(vec3(.0,.33,.67) + n.x*.9 + n.y*.7 + p.x*.0012 + .15)), .55);
        float shine = pow(max(dot(n, normalize(vec3(-.42,.55,.72))), 0.), 14.);
        float edge = clamp(far.a + close.a - 2.*here.a, 0., 1.);
        vec4 c = here*(1.-.70*glass);
        c.rgb += pearl*glass*here.a*(.20 + .75*shine);
        c.a = max(c.a, glass*here.a*(.34 + .5*shine));
        c += vec4(pearl, .55)*edge*glass*.34;
        gl_FragColor = c*uAlpha;
      }`,
  }))
  const scene = new THREE.Scene(), camera = new THREE.Camera(), sheet = new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), letters)
  sheet.frustumCulled = false
  scene.add(sheet)

  const rest = () => {
    for (const target of [now, next]) {
      renderer.setRenderTarget(target)
      renderer.clearColor()
    }
    renderer.setRenderTarget(null)
    still = true
  }
  return {
    resize(w: number, h: number) {
      page.value.set(w, h)
      const across = Math.max(8, Math.round(w / CELL)), down = Math.max(8, Math.round(h / CELL))
      if (now.width === across && now.height === down) return
      now.setSize(across, down)
      next.setSize(across, down)
      wave.uCell.value.set(1 / across, 1 / down)
      rest()
    },
    /** New titles. Throws when the browser does not hand out their picture. */
    set(titles: readonly WordPicture[]) {
      for (const { map } of pictures) map.dispose()
      pictures = titles.map(({ canvas, w, h }) => {
        const map = new THREE.CanvasTexture(canvas)
        map.generateMipmaps = false
        map.minFilter = map.magFilter = THREE.LinearFilter
        map.premultiplyAlpha = true
        map.flipY = false
        renderer.initTexture(map)
        return { map, size: new THREE.Vector2(w, h) }
      })
    },
    /** steps: how far the wave goes. strength: 0 when nobody has touched the words for a while. */
    stir(stroke: Stroke | null, steps: number, strength: number) {
      look.uStir.value = strength
      if (!strength) {
        if (!still) rest()
        return
      }
      still = false
      if (stroke) {
        wave.uFrom.value.fromArray(stroke.from)
        wave.uTo.value.fromArray(stroke.to)
      }
      for (let i = 0; i < Math.max(steps, stroke ? 1 : 0); i++) {
        wave.uTouch.value.set(stroke && !i ? 1 : 0, stroke && !i ? stroke.drop : 0)
        wave.t.value = now.texture
        blit(step, next);
        [now, next] = [next, now]
      }
      wave.t.value = now.texture
    },
    /** Builds both shaders before anybody sees a title. */
    warm(any: THREE.Texture) {
      look.tWords.value = any
      this.stir({ from: [0, 0], to: [1, 1], drop: 1 }, 1, 1)
      renderer.setRenderTarget(null)
      renderer.render(scene, camera)
      this.stir(null, 0, 0)
    },
    draw(places: readonly WordPlace[], time: number, calm: boolean) {
      if (!places.length) return
      look.uTime.value = time
      look.uCalm.value = calm ? 0.7 : 1
      const auto = renderer.autoClear
      renderer.autoClear = false
      renderer.setRenderTarget(null)
      for (const { i, x, y, w, h, alpha } of places) {
        if (!pictures[i]) continue
        look.tWords.value = pictures[i].map
        look.uBox.value.set(x, y, w, h)
        look.uAlpha.value = alpha
        letters.uniformsNeedUpdate = true
        renderer.render(scene, camera)
      }
      renderer.autoClear = auto
    },
  }
}
