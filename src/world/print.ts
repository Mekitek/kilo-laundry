// The clean shirt in its bubble: water runs down over it and leaves another colour, then the stamp comes down on the cloth itself.
import * as THREE from 'three'
import { WORDS, type BubbleShot } from '../lib/bubble.ts'
import type { Engine } from './engine.ts'

/** Cloth, and how the collar differs from it. As many as there are words. The evening light has little blue, so the blue cloth has more than enough. */
const DYES = ([[[1, 0.87, 0.9], [0.928, 0.532, 0.591]], [[0.36, 0.92, 1.7], [0.42, 0.62, 0.82]], [[1.1, 1.02, 0.3], [1, 0.62, 0.5]]] as const).map(([cloth, rib]) => ({ cloth: new THREE.Color(...cloth), rib: new THREE.Vector3(...rib) }))
/** Size of the stamp on the shirt, and of its picture. */
const WIDE = 1.34, HIGH = 0.47, DOTS = 1024

export const PRINT_GLSL = /* glsl */ `
uniform float uWash, uPress; uniform vec3 uDyeOld, uDyeNew, uRibOld, uRibNew; uniform vec4 uInk; uniform sampler2D tInk;
float washEdge(vec3 p){ return p.y - uWash - .05*sin(p.x*6. + uTime*7.) - .025*sin(p.x*15. - uTime*9.); }
float web2(vec3 p){ return .5 + .5*sin(p.x*21. + sin(p.y*9. + uTime*12.)*1.6); }
float inkRow(vec2 q, float row){
  vec2 u = q/vec2(${WIDE.toFixed(3)}, ${HIGH.toFixed(3)}) + .5; vec2 m = step(vec2(0.), u)*step(u, vec2(1.));
  return texture2D(tInk, vec2(u.x, (u.y + ${(WORDS.length - 1).toFixed(1)} - row)/${WORDS.length.toFixed(1)})).a*m.x*m.y;
}
float inkOn(vec3 p, float washed){ // x, y of uInk: which word, old and new. z, w: how much of it
  vec2 q = mat2(.988, -.156, .156, .988)*(p.xy - vec2(0., -.26)); // a little askew, as by hand
  // Ink never takes everywhere the same.
  float worn = .9 + .1*sin(p.x*31. + sin(p.y*27.)*2.);
  return step(0., p.z)*worn*max(inkRow(q, uInk.x)*uInk.z*(1. - washed), inkRow(q/uPress, uInk.y)*uInk.w);
}`

export function createPrint({ keep }: Engine) {
  const canvas = document.createElement('canvas'), high = Math.round((DOTS * HIGH) / WIDE)
  canvas.width = DOTS
  canvas.height = high * WORDS.length
  const pen = canvas.getContext('2d')!
  pen.textAlign = 'center'
  pen.textBaseline = 'alphabetic'
  pen.lineWidth = 24
  WORDS.forEach((word, i) => {
    pen.font = '400 200px Getai, sans-serif'
    const { width, actualBoundingBoxAscent: tall } = pen.measureText(word), scale = Math.min((DOTS * 0.82) / width, (high * 0.54) / tall)
    pen.save()
    pen.translate(DOTS / 2, high * (i + 0.5))
    pen.beginPath()
    const w = Math.min(DOTS - 40, width * scale + 120)
    pen.roundRect(-w / 2, -high / 2 + 20, w, high - 40, 44)
    pen.stroke()
    pen.scale(scale, scale)
    pen.fillText(word, 0, tall / 2)
    pen.restore()
  })
  const map = keep(new THREE.CanvasTexture(canvas))
  map.anisotropy = 8
  const uniforms = {
    uWash: { value: -9 }, uPress: { value: 1 }, uInk: { value: new THREE.Vector4(0, 0, 0, 1) }, tInk: { value: map as THREE.Texture },
    uDyeOld: { value: DYES[0].cloth }, uDyeNew: { value: DYES[0].cloth }, uRibOld: { value: DYES[0].rib }, uRibNew: { value: DYES[0].rib },
  }
  return {
    uniforms,
    /** Colour of the shirt right now. */
    dye: (now: BubbleShot) => DYES[now.colour].cloth,
    /** stamp: how the stamp comes down while one scrolls to the shirt. */
    show(now: BubbleShot, stamp: { scale: number; opacity: number }) {
      uniforms.uWash.value = now.wash
      uniforms.uPress.value = now.press * stamp.scale
      uniforms.uInk.value.set(now.colourOld, now.word, now.inkOld * stamp.opacity, now.inkNew * stamp.opacity)
      uniforms.uDyeOld.value = DYES[now.colourOld].cloth
      uniforms.uDyeNew.value = DYES[now.colour].cloth
      uniforms.uRibOld.value = DYES[now.colourOld].rib
      uniforms.uRibNew.value = DYES[now.colour].rib
    },
  }
}
export type Print = ReturnType<typeof createPrint>['uniforms']
