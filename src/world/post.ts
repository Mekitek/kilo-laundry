// Full level only: soft focus near and far, a little mist, colour grade. Phones grade inside their materials instead.
import * as THREE from 'three'
import type { Engine } from './engine.ts'
import { FULLSCREEN_VERT, GRADE_GLSL } from './glsl.ts'
import type { Shot } from './rig.ts'

const STEPS = 5
const FOCUS = /* glsl */ `uniform float uNear, uFar; uniform vec2 uBlur;
float viewZ(sampler2D t, vec2 u){ float z=texture2D(t,u).r; return uNear*uFar/(uFar-z*(uFar-uNear)); }
float blurAt(float z){ return max(smoothstep(19.0,40.0,z)*(1.0-step(110.0,z))*uBlur.y, smoothstep(7.6,4.2,z)*uBlur.x); }`
const tent = (type: 'vec3' | 'vec4', get: string) => /* glsl */ `
${type} tent(sampler2D t, vec2 u, vec2 p){ ${type} c=texture2D(t,u+vec2(-2.*p.x,0.))${get}+texture2D(t,u+vec2(2.*p.x,0.))${get}+texture2D(t,u+vec2(0.,2.*p.y))${get}+texture2D(t,u-vec2(0.,2.*p.y))${get};
  c+=2.*(texture2D(t,u+p)${get}+texture2D(t,u-p)${get}+texture2D(t,u+vec2(p.x,-p.y))${get}+texture2D(t,u+vec2(-p.x,p.y))${get}); return c/12.; }`

export function createPost({ keep, blit }: Engine) {
  const type = THREE.HalfFloatType, plain = () => keep(new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false }))
  const depthBelow = keep(new THREE.DepthTexture(4, 4)), depthMain = keep(new THREE.DepthTexture(4, 4))
  /** Everything without the sea, half size: what the sea bends and mirrors. */
  const below = keep(new THREE.WebGLRenderTarget(4, 4, { type, samples: 4, depthTexture: depthBelow }))
  const main = keep(new THREE.WebGLRenderTarget(4, 4, { type, samples: 4, depthTexture: depthMain }))
  const down = Array.from({ length: STEPS }, plain), up = Array.from({ length: STEPS - 1 }, plain), soft = plain()
  const pass = <U extends Record<string, THREE.IUniform>>(fragmentShader: string, uniforms: U) =>
    keep(new THREE.ShaderMaterial({ vertexShader: FULLSCREEN_VERT, fragmentShader: `varying vec2 vUv;\n${fragmentShader}`, uniforms, depthTest: false, depthWrite: false })) as unknown as THREE.ShaderMaterial & { uniforms: U }
  const texture = (value: THREE.Texture | null = null) => ({ value }), pixel = () => ({ value: new THREE.Vector2() })
  const lens = { uNear: { value: 0.5 }, uFar: { value: 120 }, uBlur: { value: new THREE.Vector2(1, 1) } }

  const downPass = pass('uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture2D(t,vUv).rgb*4.; c+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb; gl_FragColor=vec4(min(c/8.,vec3(6.)),1.); }', { t: texture(), px: pixel() })
  const upPass = pass(`uniform sampler2D t, b; uniform vec2 px; ${tent('vec3', '.rgb')} void main(){ gl_FragColor=vec4(mix(texture2D(b,vUv).rgb, tent(t,vUv,px), 0.62),1.); }`, { t: texture(), b: texture(), px: pixel() })
  const softPass = pass(`uniform sampler2D tM, tD; uniform vec2 px; ${FOCUS}
    void main(){ vec4 s=vec4(0.); for(int y=0;y<3;y++) for(int x=0;x<3;x++){ vec2 u=vUv+(vec2(x,y)-1.)*px*1.35; float w=0.004+blurAt(viewZ(tD,u)); s+=vec4(min(texture2D(tM,u).rgb,vec3(4.))*w,w); } gl_FragColor=s/9.; }`, { tM: texture(main.texture), tD: texture(depthMain), px: pixel(), ...lens })
  const endPass = pass(/* glsl */ `uniform sampler2D tM, tD, tB, tS; uniform vec2 px, one; ${FOCUS} ${tent('vec4', '')} ${GRADE_GLSL}
    void main(){
      vec3 c = texture2D(tM, vUv).rgb;
      float z = min(viewZ(tD,vUv), min(min(viewZ(tD,vUv+vec2(one.x,0.)), viewZ(tD,vUv-vec2(one.x,0.))), min(viewZ(tD,vUv+vec2(0.,one.y)), viewZ(tD,vUv-vec2(0.,one.y)))));
      vec4 b = tent(tB, vUv, px); c = mix(c, b.rgb/max(b.a,1e-4), blurAt(z)*0.92);
      vec3 mist = texture2D(tS, vUv).rgb; c = mix(c, mist, 0.03) + max(mist-0.95,0.)*0.18;
      vec2 q = vUv-.5; c *= 1.0 - dot(q,q)*vec3(0.20,0.13,0.10);
      c = grade(c);
      gl_FragColor = linearToOutputTexel(vec4(c,1.));
      gl_FragColor.rgb += (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))))-.5)/255.*1.4;
    }`, { tM: texture(main.texture), tD: texture(depthMain), tB: texture(soft.texture), tS: texture(up[0].texture), px: pixel(), one: pixel(), ...lens })

  return {
    main, below, depthBelow,
    resize(w: number, h: number) {
      main.setSize(w, h)
      below.setSize(w >> 1, h >> 1)
      let bh = Math.min(h / 2, 540), bw = (bh * w) / h
      for (let i = 0; i < STEPS; i++, bw /= 2, bh /= 2) {
        const a = Math.max(2, Math.round(bw)), b = Math.max(2, Math.round(bh))
        down[i].setSize(a, b)
        up[i]?.setSize(a, b)
      }
      soft.setSize(down[1].width, down[1].height)
      softPass.uniforms.px.value.set(1 / w, 1 / h)
      endPass.uniforms.one.value.set(1.25 / w, 1.25 / h)
      endPass.uniforms.px.value.set(0.6 / soft.width, 0.6 / soft.height)
    },
    run(camera: THREE.PerspectiveCamera, s: Pick<Shot, 'blurNear' | 'blurFar'>) {
      lens.uNear.value = camera.near
      lens.uFar.value = camera.far
      lens.uBlur.value.set(s.blurNear, s.blurFar)
      let from: THREE.WebGLRenderTarget = main
      for (const to of down) {
        downPass.uniforms.t.value = from.texture
        downPass.uniforms.px.value.set(1 / from.width, 1 / from.height)
        blit(downPass, to)
        from = to
      }
      for (let i = STEPS - 2; i >= 0; i--) {
        upPass.uniforms.t.value = from.texture
        upPass.uniforms.b.value = down[i].texture
        upPass.uniforms.px.value.set(0.5 / from.width, 0.5 / from.height)
        blit(upPass, up[i])
        from = up[i]
      }
      blit(softPass, soft)
      blit(endPass, null)
    },
  }
}
