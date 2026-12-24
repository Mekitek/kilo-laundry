import { OUT_GLSL, SKY_GLSL } from './glsl.ts'
import { SEA_GLSL } from './sea.ts'

/** Up to three things float in the water. Each is two rounded boxes: enough for shadow, foam and mirror image. */
const THINGS_GLSL = /* glsl */ `
uniform mat4 uInv[3]; uniform vec4 uA[3], uB[3]; uniform vec3 uAh[3], uBh[3], uTint[3]; uniform vec4 uZone;
float rbox(vec3 p, vec3 b, float r){ vec3 q = abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float sdThing(int i, vec3 p){ return min(rbox(p-uA[i].xyz, uAh[i], uA[i].w), rbox(p-uB[i].xyz, uBh[i], uB[i].w)); }
// The point as each thing sees it. Steps from there are cheap: only the way is turned, once.
vec3 gAt[3], gSun[3];
void seen(vec3 w){ for (int i=0;i<3;i++){ gAt[i]=(uInv[i]*vec4(w,1.)).xyz; gSun[i]=mat3(uInv[i])*uSun; } }
float sdHere(){ float d=1e3; for (int i=0;i<3;i++) d=min(d, sdThing(i, gAt[i])); return d; }
float sdBeside(int axis, float e){ float d=1e3; for (int i=0;i<3;i++) d=min(d, sdThing(i, gAt[i]+uInv[i][axis].xyz*e)); return d; }
float sdToSun(float t){ float d=1e3; for (int i=0;i<3;i++) d=min(d, sdThing(i, gAt[i]+gSun[i]*t)); return d; }
float sdAll(vec3 w){ float d=1e3; for (int i=0;i<3;i++) d=min(d, sdThing(i, (uInv[i]*vec4(w,1.)).xyz)); return d; }`

export const WATER_VERT = /* glsl */ `
${SEA_GLSL}
uniform vec2 uAt; varying vec3 vW, vN; varying float vZ;
void main(){
  vec3 p = position; p.x += uAt.x; p.z += uAt.y; p.y = seaHeight(p.xz, uTime);
  vN = seaNormal(p.xz, uTime); vW = p;
  vec4 mv = viewMatrix * vec4(p, 1.0); vZ = -mv.z;
  gl_Position = projectionMatrix * mv;
}`

export const WATER_FRAG = /* glsl */ `
uniform float uTime, uNear, uFar, uDay; uniform vec2 uRes; uniform mat4 uVP; uniform vec4 uRing[4];
uniform sampler2D tScene, tDepth, tFoam, tRipple;
uniform vec3 uSun, uSunCol, uDeep, uBody, uLite, uFloor, uFoamLo, uFoamHi;
varying vec3 vW, vN; varying float vZ;
${SKY_GLSL}
${THINGS_GLSL}
float sceneZ(vec2 uv){ float z = texture2D(tDepth, uv).r; return uNear*uFar/(uFar - z*(uFar-uNear)); }
float caustic(vec2 p){ return min(texture2D(tFoam, p*0.105 + uTime*vec2(.011,.007)).g, texture2D(tFoam, p*0.09 + vec2(.43,.17) - uTime*vec2(.009,.012)).g); }
// first hit of a ray with the floating things; returns distance or -1
float thingHit(vec3 ro, vec3 rd, out float edge, out vec3 tint){
  float best = 1e5; edge = 0.0; tint = vec3(1.);
  for (int i=0;i<3;i++){
    vec3 o=(uInv[i]*vec4(ro,1.)).xyz-uB[i].xyz, d=(uInv[i]*vec4(rd,0.)).xyz, m=1.0/(d+1e-5), n=m*o, k=abs(m)*uBh[i];
    vec3 a=-n-k, b=-n+k; float tn=max(max(a.x,a.y),a.z), tf=min(min(b.x,b.y),b.z);
    if (tn<tf && tf>0.0 && tn<best){ best=max(tn,0.0); edge=smoothstep(0.0,0.5,tf-tn); tint=uTint[i]; }
  }
  return best > 9e4 ? -1.0 : best;
}
void main(){
  vec3 toCam = cameraPosition - vW; float dist = length(toCam); vec3 V = toCam/dist;
  float nearK = 1.0 - smoothstep(9.0, 30.0, dist);
  bool near = max(abs(vW.x-uZone.x)-uZone.z, abs(vW.z-uZone.y)-uZone.w) < 0.0; // close to something that floats
  float d = 4.0;
  if (near) { seen(vW); d = min(sdHere(), 4.0); }

  // slow ripples, rings that leave the things, rings where the sea was touched
  vec2 rp = texture2D(tRipple, vW.xz*0.075 + uTime*vec2(.012,.009)).rg*0.85 + texture2D(tRipple, vW.xz*0.19 - uTime*vec2(.017,-.013)).rg*0.28;
  vec2 grad = vec2(0.0);
  if (d < 2.6) {
    #ifdef PHONE
      grad = normalize(vec2(dFdx(d)*dFdx(vW.x)+dFdy(d)*dFdy(vW.x), dFdx(d)*dFdx(vW.z)+dFdy(d)*dFdy(vW.z))+1e-6);
    #else
      float e=.04; grad = normalize(vec2(sdBeside(0,e)-d, sdBeside(2,e)-d)+1e-5);
    #endif
  }
  float ring = cos(d*9.0 - uTime*2.4)*exp(-d*1.5)*smoothstep(0.0,0.25,d)*0.26;
  vec2 touch = vec2(0.); float crestLine = 0.;
  for (int i=0;i<4;i++){ float a=uTime-uRing[i].z; if (a<=0. || a>4. || uRing[i].w==0.) continue; vec2 r=vW.xz-uRing[i].xy; float l=length(r)+1e-4, q=l-a*1.9, env=exp(-q*q*1.3)*exp(-a*1.05)*uRing[i].w;
    touch += r/l*cos(q*5.2)*env*5.0; crestLine += smoothstep(.55,1.,sin(q*5.2))*env*7.0; }
  vec3 N = normalize(vN + vec3(rp.x,0.,rp.y)*mix(0.03,0.27,nearK) - vec3(grad.x,0.,grad.y)*ring - vec3(touch.x,0.,touch.y)*.35);
  float NV = max(dot(N,V), 0.0);
  float F = 0.03 + 0.97*pow(1.0-NV, 4.2); F = min(F, mix(0.52, 0.80, nearK));

  // below the surface
  vec3 rd = refract(-V, N, 0.752);
  float tf = (vW.y + 3.1)/max(-rd.y, 0.2);
  vec3 fp = vW + rd*tf;
  float ca = caustic(fp.xz + fp.z*.2), shF = 1.0, hasObj = 0.0;
  #ifndef PHONE
    if (near) shF = smoothstep(-0.4, 1.5, sdAll(vec3(fp.x, max(vW.y,0.0), fp.z) + uSun*vec3(2.2,0.,2.2)));
  #endif
  vec3 under = uFloor*(0.34 + 1.35*ca*nearK*shF); float thick = tf;
  #ifndef PHONE
    vec2 uv = gl_FragCoord.xy/uRes, ruv = uv + (N.xz-vN.xz*0.4)*vec2(0.045,-0.05)*clamp(8.0/dist,0.2,1.2);
    float sz = sceneZ(ruv); if (sz < vZ){ ruv = uv; sz = sceneZ(uv); }
    vec4 sc = texture2D(tScene, ruv);
    float objT = max(sz - vZ, 0.0)*dist/max(vZ,0.01);
    hasObj = sc.a*(1.0-smoothstep(3.0,7.0,objT));
    thick = mix(tf, min(objT, tf), hasObj);
    under = mix(under, sc.rgb/max(sc.a,0.001), hasObj);
  #endif
  vec3 T = exp(-thick*vec3(0.46,0.10,0.085));
  float crest = smoothstep(-0.9, 1.35, vW.y);
  float wrap = clamp(dot(vN, uSun)*0.75+0.25, 0., 1.);
  vec3 body = mix(uDeep, uBody, clamp(crest*0.62 + wrap*wrap*0.55, 0., 1.));
  vec3 water = under*T*mix(0.74, 0.95, hasObj) + body*(1.0-exp(-thick*mix(0.24,0.20,hasObj)))*0.90;
  float thru = pow(clamp(dot(normalize(vN*vec3(1.,.55,1.)), normalize(vec3(uSun.x,.25,uSun.z)))*.5+.5, 0., 1.), 3.0); // light through a thin swell
  water += uLite*(0.24*thru*crest + 0.02*crest);
  water += uLite*caustic(vW.xz*0.8 + N.xz*1.2)*0.20*nearK*(0.25+0.75*thru);

  // shadow of the floating things
  float sh = 1.0, ao = 1.0;
  if (near) {
    float t = 0.08, m = 1.0;
    #ifdef PHONE
      for (int i=0;i<4;i++){ float h = sdToSun(t); m = min(m, h/(t*0.50+0.06)); t += clamp(h*1.6, 0.3, 1.4); if (m < 0.0) break; }
    #else
      for (int i=0;i<6;i++){ float h = sdToSun(t); m = min(m, h/(t*0.50+0.06)); t += clamp(h*1.25, 0.2, 1.1); if (m < 0.0) break; }
    #endif
    sh = smoothstep(-0.15, 1.0, m); ao = smoothstep(-0.05, 0.85, d);
  }
  water *= mix(vec3(0.34,0.62,0.76), vec3(1.0), sh)*mix(vec3(0.46,0.72,0.82), vec3(1.0), ao);

  // above the surface
  vec3 R = reflect(-V, N); R.y = abs(R.y)+0.01; R = normalize(R);
  vec3 refl = sky(normalize(R + vec3(0.,0.16,0.)));
  float c1 = card(R, vec3(-0.45,0.62,-0.75), vec2(0.42,0.20), 0.07), c2 = card(R, vec3(0.62,0.5,-0.8), vec2(0.26,0.42), 0.12);
  refl += vec3(1.0,0.97,0.92)*uSunCol*c1*1.9*(.3+.7*nearK)*(1.-.45*uDay) + vec3(1.0,0.72,0.66)*c2*0.55;
  if (near) {
    float ed; vec3 tint; float th = thingHit(vW, R, ed, tint);
    if (th >= 0.0) {
      #ifdef PHONE
        refl = mix(refl, tint, ed*exp(-th*0.35)*0.75);
      #else
        vec4 q = uVP*vec4(vW + R*th, 1.0); vec4 hc = texture2D(tScene, q.xy/q.w*.5+.5); refl = mix(refl, hc.rgb/max(hc.a,.001), hc.a*ed*exp(-th*0.35)*0.92);
      #endif
      F = mix(F, max(F,0.34), ed*exp(-th*0.8));
    }
  }
  vec3 c = mix(water, refl, F);
  vec3 H = normalize(uSun*vec3(1.,1.,-0.55)+V); float nh = max(dot(N,H),0.0);
  c += uSunCol*(pow(nh, 260.0)*1.6 + pow(nh, 40.0)*0.10)*sh;

  // soap
  float n1 = texture2D(tRipple, vW.xz*0.045 + uTime*vec2(.004,.002)).b, n2 = texture2D(tRipple, vW.xz*0.17 - uTime*.006).b;
  vec2 drift = vW.xz + rp*0.12 + uTime*vec2(.02,.008);
  float suds = max(texture2D(tFoam, drift*0.95).r, texture2D(tFoam, drift*1.9+.3).r*0.85);
  float cover = 0.80*(1.0-smoothstep(0.0, 0.10+0.34*n2, d)) + 0.42*(1.0-smoothstep(0.10, 0.75+0.9*n2, d));
  float vein = (1.0-smoothstep(0.0, 0.055, abs(n1-0.52)))*smoothstep(0.35,0.62,n2), inView = smoothstep(22.,13.,dist);
  cover = max(cover, 0.36*vein*inView);
  cover = max(cover, 0.34*smoothstep(1.15,1.7,vW.y+1.1*n2-0.45)*inView);
  cover = max(cover, min(crestLine, .42));
  float foam = smoothstep(0.98, 1.06, suds + cover), puff = clamp((suds + cover - 0.98)*1.6, 0., 1.), lit = clamp(dot(N, uSun)*.55+.5, 0., 1.);
  c = mix(c, mix(uFoamLo, uFoamHi, lit*mix(.55,1.,sh)*mix(.8,1.,ao)*mix(.62,1.,puff)), foam*0.94*(1.0-smoothstep(16.0,30.0,dist)*0.7));

  // haze: the sea melts into the sky
  float hz = smoothstep(19.0, 50.0, dist); c = mix(c, mix(uTop, sky(-V), smoothstep(0.0,0.6,hz)), 1.0-pow(1.0-hz, 2.0));
  gl_FragColor = vec4(c, 1.0);
  ${OUT_GLSL}
}`
