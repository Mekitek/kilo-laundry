// What covers the screen between two places: water that rises on the lens, or a burst of soap foam.
import * as THREE from 'three'
import type { Engine } from './engine.ts'
import { FULLSCREEN_VERT } from './glsl.ts'
import { clock } from './materials.ts'

export function createWipe({ keep, blit, renderer, foam, ripple }: Engine) {
  const uniforms = { ...clock, tFoam: { value: foam }, tRipple: { value: ripple }, uLine: { value: -0.2 }, uVeil: { value: 0 }, uTone: { value: 0 }, uAspect: { value: 1 } }
  const material = keep(new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: FULLSCREEN_VERT,
    fragmentShader: /* glsl */ `varying vec2 vUv; uniform float uTime, uLine, uVeil, uTone, uAspect; uniform sampler2D tFoam, tRipple;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      // foam balls that grow until they touch: x = inside, y = shading
      vec2 balls(vec2 p, float grow, float seed){ vec2 i=floor(p), f=fract(p); vec2 best=vec2(0.,0.);
        for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); float h=hash(i+g+seed); vec2 c=g+.5+.34*vec2(sin(h*40.),cos(h*31.))-f; float r=clamp(grow*2.3-h*1.15,0.,1.)*(.80+.42*h), d=length(c);
          if(d<r){ float k=1.-d/r; vec2 n=-c/max(r,.001); float l=smoothstep(.0,.46,k)*.62+.38*clamp(.5+n.y*.55-n.x*.35,0.,1.); if(k>best.x){ best=vec2(max(k,.001),l); } } }
        return best; }
      void main(){
        vec2 q = vec2(vUv.x*uAspect, vUv.y); float t=uTime;
        float line = uLine + .018*sin(q.x*7.+t*2.6) + .012*sin(q.x*13.-t*3.4) + .02*sin(q.x*3.1-t*1.7);
        float depth = line - vUv.y, a = 0.; vec3 c = vec3(0.);
        vec2 r = texture2D(tRipple, q*.5 + t*vec2(.03,.05)).rg;
        vec3 water = mix(vec3(.10,.55,.86), vec3(.016,.23,.52), clamp(depth*.9, 0., 1.));
        float web = min(texture2D(tFoam, q*.55 + r*.05 + t*vec2(.02,.05)).g, texture2D(tFoam, q*.45 + .4 - t*vec2(.03,-.03)).g);
        water += vec3(.35,.75,.9)*web*.35 + r.x*.06;
        if (depth > 0.) { a = 1.; c = water + vec3(.55,.8,.85)*exp(-depth*26.);
          float suds = texture2D(tFoam, q*vec2(1.3,1.3) + vec2(t*.03, -uLine*1.3)).r; c = mix(c, vec3(1.,.985,.965), smoothstep(.98,1.04, suds + .75*exp(-depth*16.))); }
        if (uVeil > 0.) {
          if (uTone > .5) { vec2 b1=balls(q*3.4, uVeil, 0.), b2=balls(q*7.5+3.7, uVeil*1.05-.02, 9.), b3=balls(q*13.+1.3, uVeil, 4.);
            vec3 white=vec3(1.,.985,.96), shade=vec3(.62,.86,.96); float full=smoothstep(.86,.98,uVeil);
            for(int i=0;i<3;i++){ vec2 b=i==0?b3:i==1?b2:b1; if(b.x>0.){ c=mix(shade, white, b.y); a=1.; } }
            c = a > 0. ? c : mix(shade, white, .4); a = max(a, full); }
          else { c = a > 0. ? mix(water, c, 1.) : water; a = max(a, uVeil); } }
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  }))
  return {
    draw(line: number, veil: number, tone: number, aspect: number) {
      if (line <= -0.06 && veil <= 0.001) return
      uniforms.uLine.value = line
      uniforms.uVeil.value = veil
      uniforms.uTone.value = tone
      uniforms.uAspect.value = aspect
      const auto = renderer.autoClear
      renderer.autoClear = false
      blit(material, null)
      renderer.autoClear = auto
    },
  }
}
