// Draws the water between two places. The old place is a picture: above the climbing line, or under the falling one. The new
// place is live on the other side of the line.
import * as THREE from 'three'
import type { Way } from '../trip/steps.ts'
import type { Engine } from './engine.ts'
import { FULLSCREEN_VERT } from './glsl.ts'
import { clock } from './materials.ts'

export function createFloodPass({ keep, blit, renderer, foam, ripple }: Engine) {
  let old = new THREE.FramebufferTexture(4, 4), size = { w: 4, h: 4 }, holds = false
  keep({ dispose: () => old.dispose() })
  const uniforms = { ...clock, tOld: { value: old as THREE.Texture }, tFoam: { value: foam }, tRipple: { value: ripple }, uLine: { value: 0 }, uUp: { value: 1 }, uGone: { value: 0 }, uAspect: { value: 1 }, uBend: { value: 1 } }
  const material = keep(new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: FULLSCREEN_VERT,
    // Colours are those of the screen: the kept picture is finished already.
    fragmentShader: /* glsl */ `varying vec2 vUv; uniform sampler2D tOld, tFoam, tRipple; uniform float uTime, uLine, uUp, uGone, uAspect, uBend;
      vec3 oldAt(vec2 p){ return texture2D(tOld, clamp(p, .002, .998)).rgb; }
      void main(){
        vec2 q = vec2(vUv.x*uAspect, vUv.y); float t = uGone*7.;
        vec2 r = texture2D(tRipple, q*.32 + vec2(uGone*.22, uGone*uUp*.5)).rg;
        // The line runs as a swell, with smaller waves on it. All of it round: water has no torn edge.
        float line = uLine + uBend*(.032*sin(q.x*2.1 + t*1.0 + .6) + .015*sin(q.x*4.7 - t*1.5) + .0045*sin(q.x*13. + t*2.3 + 2.*sin(q.x*3.)));
        float d = vUv.y - line, near = exp(-abs(d)*8.), w = fwidth(d) + 1e-5;
        // The film of water on the glass pulls the picture with it: strong at the line, nothing further away.
        float drag = .26*uGone*uGone;
        vec2 p = vUv - vec2(0., drag*uUp);
        p.y += uBend*near*(.115*uUp + .045*sin(q.x*9. + r.y*5. - t*1.3));
        p.x += uBend*near*(.034*sin(d*46. - t*3. + sin(q.x*7.)*1.4) + .05*r.x)/uAspect;
        // The edge itself is as round as that of a drop and bends once more.
        float lip = smoothstep(.022, .0, abs(d));
        p.y += uBend*uUp*lip*lip*.05;
        vec3 deep = vec3(.05,.42,.74), light = vec3(.45,.85,.97);
        float web = min(texture2D(tFoam, q*.5 + r*.06 + vec2(.05,.1)*t*.2).g, texture2D(tFoam, q*.41 + .4 - vec2(.04,-.05)*t*.2).g);
        vec4 c;
        if (uUp > 0.) {
          vec3 above = mix(oldAt(p), vec3(.93,.985,1.), .14*near);
          // Under the line the new place is still a little blue, and gets clear.
          float a = .62*exp(d*6.) + .38*(1.-smoothstep(.3, .95, uGone));
          vec3 water = mix(deep, light, clamp(.8 + d*1.1, 0., 1.)) + web*.25*light;
          c = mix(vec4(water, clamp(a, 0., .9)), vec4(above, 1.), smoothstep(-w, w, d));
        } else {
          // The old place sinks: it gets bluer the longer it is under water.
          vec3 blue = mix(light, deep, clamp(.15 - d*1.2, 0., 1.)) + web*.22*light;
          vec4 below = vec4(mix(oldAt(p), blue, smoothstep(0., .35, uGone)*clamp(.22 + .42*uGone - d*.45, 0., .8)), 1.);
          c = mix(below, vec4(.86,.97,1., .30*exp(-d*13.)), smoothstep(-w, w, d));
        }
        // Light in the edge, a thin shade above it, and a few suds that hang below.
        c = mix(c, vec4(.04,.34,.62,1.), .22*exp(-pow((d - .009)/.006, 2.)));
        c = mix(c, vec4(light*1.06, 1.), .55*exp(-pow((d + .010)/.009, 2.)));
        c = mix(c, vec4(1.), .92*exp(-pow(d/.0026, 2.)));
        float suds = texture2D(tFoam, vec2(q.x*1.1 + uGone*.06, d*1.1 + uGone*.12)).r, band = exp(-max(-d, 0.)*30.)*step(d, 0.);
        c = mix(c, vec4(1.,.995,.985,1.), smoothstep(.80, 1.02, suds*.66 + band*.52)*.85);
        gl_FragColor = c;
      }`,
  }))
  return {
    resize(w: number, h: number) {
      // The kept picture stays while it is seen. The next one gets the new size.
      size = { w, h }
      uniforms.uAspect.value = w / h
    },
    /** Keeps what is on the screen right now. */
    keep() {
      if (old.image.width !== size.w || old.image.height !== size.h) {
        old.dispose()
        old = new THREE.FramebufferTexture(size.w, size.h)
        old.minFilter = old.magFilter = THREE.LinearFilter
        old.generateMipmaps = false
        uniforms.tOld.value = old
      }
      renderer.setRenderTarget(null)
      renderer.copyFramebufferToTexture(old)
      holds = true
    },
    /** line: height of the water. gone: how much of the time has passed, 0 to 1. */
    draw(line: number, way: Way, gone: number, calm: boolean) {
      if (!holds) return
      uniforms.uLine.value = line
      uniforms.uUp.value = way === 'up' ? 1 : -1
      uniforms.uGone.value = gone
      uniforms.uBend.value = calm ? 0.55 : 1
      const auto = renderer.autoClear
      renderer.autoClear = false
      blit(material, null)
      renderer.autoClear = auto
    },
  }
}
