// The things that float in the sea, as simple boxes for the graphics chip.

/** Up to three things float in the water. Each is two rounded boxes: enough for shadow, foam and mirror image. */
export const THINGS_GLSL = /* glsl */ `
uniform mat4 uInv[3]; uniform vec4 uA[3], uB[3]; uniform vec3 uAh[3], uBh[3], uTint[3]; uniform vec4 uZone;
float rbox(vec3 p, vec3 b, float r){ vec3 q = abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float sdThing(int i, vec3 p){ return min(rbox(p-uA[i].xyz, uAh[i], uA[i].w), rbox(p-uB[i].xyz, uBh[i], uB[i].w)); }`
