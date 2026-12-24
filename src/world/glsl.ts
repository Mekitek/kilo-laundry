// Shader parts of the look the team chose (look B, blue sea).

export const CARD_GLSL = /* glsl */ `
// soft studio light card seen in direction d. c = centre direction, s = half size (tangent units)
float card(vec3 d, vec3 c, vec2 s, float soft){
  c = normalize(c); float k = dot(d, c); if (k <= 0.02) return 0.0;
  vec3 u = normalize(cross(vec3(0.,1.,0.), c)), v = cross(c, u), p = d / k;
  vec2 q = abs(vec2(dot(p,u), dot(p,v))) - s + 0.12; float r = length(max(q, 0.0)) + min(max(q.x,q.y),0.0) - 0.12;
  return 1.0 - smoothstep(-soft, soft, r);
}`

/** Sky colour in direction d. The colours move from morning to sunset, see daylight.ts. */
export const SKY_GLSL = /* glsl */ `
uniform vec3 uHor, uMid, uTop, uZen, uGlow;
vec3 sky(vec3 d){
  float e = d.y;
  vec3 c = mix(uHor, uMid, smoothstep(-0.075, 0.045, e));
  c = mix(c, uTop, smoothstep(-0.02, 0.11, e));
  c = mix(c, uZen, smoothstep(0.15, 0.85, e));
  float g = max(dot(d, normalize(vec3(0.42, 0.0, -1.0))), 0.0);
  return c + uGlow * pow(g, 14.0) * smoothstep(0.16, -0.08, e);
}
${CARD_GLSL}`

export const FULLSCREEN_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }'

/** End of every own shader: does nothing in the full pipeline, grades the colour on phones. */
export const OUT_GLSL = /* glsl */ `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`

export const GRADE_GLSL = /* glsl */ `
vec3 grade(vec3 c){ // soft shoulder that keeps the hue, for milky pastels, then a little contrast
  c *= 1.06; float p = max(c.r, max(c.g, c.b)); const float s = .80;
  if (p > s) { float d = 1.-s, np = 1.-d*d/(p+d-s); c *= np/p; float g = 1.-1./(.18*(p-np)+1.); c = mix(c, vec3(np), g); }
  c = mix(vec3(dot(c, vec3(.2126,.7152,.0722))), c, 1.12);
  c = clamp(c, 0., 1.); return mix(c, c*c*(3.-2.*c), 0.46);
}`

/** Tile texture. R: soap lace, G: light web. */
export const BAKE_FOAM = /* glsl */ `
varying vec2 vUv;
vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
float bubbles(vec2 uv, float n){ // height of round suds, 1 in the middle of each
  vec2 p = uv*n, i = floor(p), f = fract(p); float a = 0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), o=h2(mod(i+g,n)); float R=0.42+0.5*o.x*o.y; float d=length(g+0.1+0.8*o-f)/R; a=max(a, sqrt(max(0.,1.-d*d))*(.55+.45*R)); }
  return a;
}
vec2 warp(vec2 u){ return u + 0.018*vec2(sin(6.2832*(u.y*2.+u.x)), cos(6.2832*(u.x*2.-u.y))) + 0.007*vec2(sin(6.2832*(u.y*5.)), sin(6.2832*(u.x*6.+u.y))); }
float web(vec2 uv, float n){
  vec2 p = uv*n, i = floor(p), f = fract(p); float a = 9., b = 9.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), o=h2(mod(i+g,n)+3.7); float d=length(g+o-f); if(d<a){b=a;a=d;} else if(d<b) b=d; }
  return b-a;
}
void main(){
  float l = max(bubbles(vUv, 8.), max(bubbles(vUv+.37, 17.)*0.82, bubbles(vUv+.11, 34.)*0.62));
  float w = web(warp(vUv), 5.); float c = pow(1.0 - clamp(w*1.05,0.,1.), 3.2);
  float w2 = web(warp(vUv+.4), 11.); c = c*0.85 + 0.25*pow(1.0 - clamp(w2*1.1,0.,1.), 3.0);
  gl_FragColor = vec4(l, min(c,1.0), 0., 1.);
}`

/** Tile texture. RG: slope of smooth noise, B: noise. */
export const BAKE_RIPPLE = /* glsl */ `
varying vec2 vUv;
vec2 g2(vec2 p){ float a=6.2832*fract(sin(dot(p,vec2(41.3,289.1)))*45758.5453); return vec2(cos(a),sin(a)); }
float vn(vec2 p, float n){ vec2 i=floor(p), f=fract(p), u=f*f*f*(f*(f*6.-15.)+10.); vec2 e=vec2(1,0);
  return .5+.72*mix(mix(dot(g2(mod(i,n)),f),dot(g2(mod(i+e,n)),f-e),u.x),mix(dot(g2(mod(i+e.yx,n)),f-e.yx),dot(g2(mod(i+1.,n)),f-1.),u.x),u.y); }
float hgt(vec2 u){ return vn(u*6.,6.) + 0.5*vn(u*13.+.3,13.) + 0.22*vn(u*27.+.6,27.); }
void main(){ float e=0.002, c=hgt(vUv); gl_FragColor=vec4((hgt(vUv+vec2(e,0.))-c)/e/12., (hgt(vUv+vec2(0.,e))-c)/e/12., c/1.72, 1.); }`
