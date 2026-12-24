// Toy materials: vinyl and cloth that sit in the water, light up at the edge and catch the light web of the sea.
import * as THREE from 'three'
import type { Engine } from './engine.ts'
import { CARD_GLSL } from './glsl.ts'
import { ringView } from './rings.ts'
import { SEA_GLSL, swell } from './sea.ts'
import { PRINT_GLSL, type Print } from './print.ts'
import { push } from './touch.ts'

/** sea = has a water line. dry = inside the drum. deep = under water, fades into the haze. */
export type Place = 'sea' | 'dry' | 'deep'
export const clock = { uTime: { value: 0 }, uSwell: swell, uPush: { value: push }, ...ringView }
export const haze = { uHaze: { value: new THREE.Color('#1c86c6') } }

/** Flat stand-in for the sea around one thing: height = x + y * worldX + z * worldZ. Used on phones. */
export type WaterLine = { value: THREE.Vector3 }
export const waterLine = (): WaterLine => ({ value: new THREE.Vector3() })

type Look = {
  rim?: string
  rimPower?: number
  gloss?: number
  /** 1 = lines across the short ends of a folded towel, 2 = lines near the lower end. */
  stripe?: 0 | 1 | 2
  fuzz?: number
  /** Threads that show when the camera is close: stitches of a shirt or loops of a towel. */
  thread?: 'knit' | 'loops'
  /** Darker collar of the shirt. */
  collar?: boolean
  line?: WaterLine
  /** Cloth moves by itself; the value is how much. */
  sway?: { value: number }
  /** Cloth that is dyed and stamped while one looks: see print.ts. */
  print?: Print
}

/** Height of the threads at a place on the cloth, 0 to 1. They fade out before they get smaller than the dots of the screen. */
const THREAD_GLSL = /* glsl */ `
float threadAt(vec3 p, out float seen){
  vec3 n = abs(cross(dFdx(p), dFdy(p)));
  vec2 c = n.z >= max(n.x, n.y) ? p.xy : n.y > n.x ? p.xz : p.zy;
  // Waves, not hard edges: nothing here is ever thinner than a few dots, so it does not flicker.
  #ifdef LOOPS
    c *= 40.; float h = .5 + .25*(sin(c.x*6.283) + sin(c.y*6.283 + 1.57*sin(c.x*3.1416)));
  #else
    c *= vec2(38., 44.); float side = abs(fract(c.x) - .5), h = (.5 + .5*cos(6.283*(c.y - side*1.1)))*(.6 - .4*cos(12.566*side));
  #endif
  vec2 w = fwidth(p.xy) + fwidth(p.zz); seen = 1. - smoothstep(.20, .44, 44.*max(w.x, w.y));
  return h;
}`

/** Same neck line as shirt() in scripts/shapes.ts. Colours are what turns the cloth into the rib and the inside. */
const COLLAR_GLSL = /* glsl */ `
varying vec3 vFront;
float neckAt(vec3 p){ return length(vec2(p.x, (p.y-1.12)*.95)) - .36; }
vec3 collarAt(vec3 p, vec3 rib){
  float n = neckAt(p), w = max(fwidth(n), .004), high = smoothstep(.55, .6, p.y);
  vec3 c = mix(vec3(1.), rib, high*step(0., p.z)*(1. - smoothstep(.100-w, .100+w, n)));
  return mix(c, rib*vec3(1.068,1.222,.819), high*(1. - smoothstep(-.02-w, -.02+w, n)));
}`

const SWAY_GLSL = /* glsl */ `
uniform float uSway;
vec2 swayOffset(vec3 p, out vec2 slope){ // y and z offset, slope of z
  float e = smoothstep(.6, 1.3, abs(p.x)), k = p.x > 0. ? 0. : 1.4;
  float z = .09*sin(p.x*2.2+uTime*1.5) + .07*sin(p.y*2.6-uTime*1.2) + .12*abs(p.x)*sin(uTime*1.1+k)*e;
  slope = uSway*vec2(.198*cos(p.x*2.2+uTime*1.5) + .12*sign(p.x)*sin(uTime*1.1+k)*e, .182*cos(p.y*2.6-uTime*1.2));
  return uSway*vec2(.03*sin(p.x*3.+uTime), z);
}`

export function createMaterials(engine: Engine, place: Place) {
  const { keep, foam, ripple, level } = engine
  const exact = place === 'sea' && level === 'full'

  function toy<M extends THREE.MeshStandardMaterial>(material: M, look: Look = {}): M {
    const { rim = '#ffd9c8', rimPower = 0.22, gloss = 0, stripe = 0, fuzz = 0, thread, collar, line = waterLine(), sway, print } = look
    const uniforms = {
      ...clock, ...haze, tFoamT: { value: foam }, tRippleT: { value: ripple }, uRim: { value: new THREE.Color(rim) }, uRimK: { value: rimPower }, uGloss: { value: gloss },
      uStripe: { value: stripe }, uFuzz: { value: fuzz }, uLine: line, uSway: sway ?? { value: 0 }, ...print,
    }
    material.defines = { ...material.defines, ...(sway ? { SWAY: '' } : {}), [`PLACE_${place.toUpperCase()}`]: '', ...(exact ? { EXACT: '' } : {}), ...(thread ? { THREAD: '', [thread.toUpperCase()]: '' } : {}), ...(collar ? { COLLAR: '' } : {}), ...(print ? { PRINT: '' } : {}) }
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms)
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vWp, vLp;\n#ifdef WELDED\nattribute vec3 aLocal;\n#endif\n#ifdef SWAY\nuniform float uTime;\n${SWAY_GLSL}\n#endif\n#ifdef COLLAR\nvarying vec3 vFront;\n#endif`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          #ifdef SWAY
            vec2 swaySlope; vec2 swayMove = swayOffset(position, swaySlope); objectNormal = normalize(vec3(objectNormal.xy - objectNormal.z*swaySlope, objectNormal.z));
          #endif`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef SWAY
            transformed.yz += swayMove;
          #endif`)
        .replace('#include <project_vertex>', `#include <project_vertex>
          #ifdef WELDED
            vLp = aLocal;
          #else
            vLp = position;
          #endif
          { vec4 wp4 = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            wp4 = instanceMatrix*wp4;
          #endif
          vWp = (modelMatrix*wp4).xyz; }
          #ifdef COLLAR
            vFront = normalMatrix*vec3(0., .35, 1.);
          #endif`)
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vWp, vLp; uniform sampler2D tFoamT, tRippleT; uniform vec3 uRim, uLine, uHaze; uniform float uRimK, uGloss, uStripe, uFuzz;
          ${CARD_GLSL}${thread ? THREAD_GLSL : ''}${collar ? COLLAR_GLSL : ''}
          ${exact ? SEA_GLSL : 'uniform float uTime;'}${print ? PRINT_GLSL : ''}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          if (uStripe > 0.5) { // woven lines on the towels
            float q = uStripe > 1.5 ? vLp.y - 0.60 : 0.80 - abs(vLp.x + 0.06), w = fwidth(q);
            float b = smoothstep(.12-w,.12+w,q)*(1.-smoothstep(.16-w,.16+w,q)) + smoothstep(.20-w,.20+w,q)*(1.-smoothstep(.27-w,.27+w,q));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.,.965,.92)*mix(vec3(1.), diffuseColor.rgb, .25), b*.85);
          }
          vec3 rib = vec3(.928,.532,.591);
          #ifdef PRINT
            float washAt = washEdge(vLp), washed = smoothstep(-.012, .012, washAt);
            diffuseColor.rgb *= mix(uDyeOld, uDyeNew, washed); rib = mix(uRibOld, uRibNew, washed);
          #endif
          #ifdef COLLAR
            diffuseColor.rgb *= collarAt(vLp, rib);
          #endif
          #ifdef PRINT
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.0025,.080,.270), inkOn(vLp, washed)*.93);
          #endif
          #ifdef THREAD
            float threadSeen, threadHigh = threadAt(vLp, threadSeen);
            diffuseColor.rgb *= mix(vec3(1.), mix(diffuseColor.rgb*.35 + .42, vec3(1.05), threadHigh), threadSeen*.38);
          #endif`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          #ifdef COLLAR // the shape is cut open at the neck, which leaves it without good normals inside
            normal = normalize(mix(normal, normalize(vFront), smoothstep(.55, .6, vLp.y)*(1. - smoothstep(-.05, -.01, neckAt(vLp)))));
          #endif
          if (uFuzz > 0.) { vec3 g = vec3(texture2D(tRippleT, vLp.xy*1.1 + vLp.z*.37).rg, texture2D(tRippleT, vLp.zy*1.1 + vLp.x*.41).r); normal = normalize(normal + (viewMatrix*vec4(g,0.)).xyz*uFuzz); }`)
        .replace('#include <opaque_fragment>', `{
          vec3 Nw = inverseTransformDirection(normal, viewMatrix);
          float nv = saturate(dot(normal, geometryViewDir));
          outgoingLight += diffuseColor.rgb * uRim * pow(1.0-nv, 2.6) * uRimK * 2.0; // light through soft vinyl
          vec2 q = vWp.xz*0.35 + vec2(vWp.y*0.5, vWp.y*0.32);
          #ifndef PLACE_DRY
            float web = min(texture2D(tFoamT, q*0.62 + uTime*vec2(.013,.02)).g, texture2D(tFoamT, q*0.5 + .4 - uTime*vec2(.016,.011)).g);
          #endif
          #ifdef PLACE_SEA
            #ifdef EXACT
              float h = vWp.y - seaHeight(vWp.xz, uTime);
            #else
              float h = vWp.y - uLine.x - uLine.y*vWp.x - uLine.z*vWp.z;
            #endif
            outgoingLight += diffuseColor.rgb * vec3(.42,.95,1.) * exp(-max(h,0.)*1.5) * (0.10 + 0.85*web) * (0.6 - 0.4*Nw.y); // light web of the sea
          #endif
          vec3 Rw = reflect(normalize(vWp - cameraPosition), Nw); // soft boxes mirrored in the clear coat
          outgoingLight += uGloss * (vec3(1.,.985,.96)*card(Rw, vec3(.02,.20,.95), vec2(.20,.13), .035)*.26 + vec3(1.,.985,.96)*card(Rw, vec3(-.66,.16,.75), vec2(.14,.22), .06)*.22 + vec3(1.,.93,.88)*card(Rw, vec3(1.,.22,.42), vec2(.16,.5), .1)*.30 + vec3(.95,1.,1.)*card(Rw, vec3(-.25,1.,-.55), vec2(.6,.22), .12)*.32);
          #ifdef PRINT
            outgoingLight += vec3(.80,.96,1.)*(exp(-washAt*washAt*700.)*.75 + step(0., washAt)*exp(-washAt*6.)*(.10 + .22*web2(vLp))); // the water that runs down over it
          #endif
          #ifdef PLACE_SEA
            outgoingLight *= mix(vec3(.60,.80,.86), vec3(1.), smoothstep(-0.02, 0.36, h)); // shade right at the water line
          #endif
          #ifdef PLACE_DEEP
            outgoingLight = outgoingLight*vec3(.92,.98,1.06) + diffuseColor.rgb*vec3(.75,1.,1.)*web*max(Nw.y+.35,0.)*1.2;
            outgoingLight = mix(outgoingLight, uHaze, 1.0-exp(-max(length(vWp-cameraPosition)-8.0,0.)*0.07));
          #endif
          diffuseColor.a = opacity;
        }
        #include <opaque_fragment>`)
    }
    return keep(material)
  }

  type Physical = THREE.MeshPhysicalMaterialParameters
  /** Glossy toy skin. On phones without the second clear layer, that is the costly part. */
  const vinyl = (color: string, o: Physical = {}, look: Look = {}) =>
    toy(new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, ior: 1.45, ...(level === 'full' ? { clearcoat: 1, clearcoatRoughness: 0.13 } : {}), ...o, ...(level === 'phone' ? { clearcoat: 0, iridescence: 0, roughness: Math.max(0.3, (o.roughness ?? 0.42) - 0.06) } : {}) }), { gloss: 1, ...look })
  const cloth = (color: string, sheen: string, o: Physical = {}, look: Look = {}) =>
    toy(new THREE.MeshPhysicalMaterial({ color, roughness: 0.86, specularIntensity: 0.4, ...(level === 'full' ? { sheen: 0.75, sheenRoughness: 0.42, sheenColor: new THREE.Color(sheen) } : {}), ...o }), { rim: '#ffc9b0', rimPower: level === 'full' ? 0.3 : 0.42, fuzz: 0.1, thread: look.stripe ? 'loops' : 'knit', ...look })
  /** Shadow of swaying cloth has to sway too. */
  const swayDepth = (sway: { value: number }) => {
    const material = keep(new THREE.MeshDepthMaterial())
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uTime: clock.uTime, uSway: sway })
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uTime;\n${SWAY_GLSL}`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec2 swaySlope; transformed.yz += swayOffset(position, swaySlope);')
    }
    return material
  }
  return { toy, vinyl, cloth, swayDepth }
}
export type Materials = ReturnType<typeof createMaterials>
