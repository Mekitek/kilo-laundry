// Things far away: foam clouds on the horizon and Mount Agung.
import * as THREE from 'three'
import { daylight } from './daylight.ts'
import type { Engine } from './engine.ts'
import { AGUNG, agungAt, agungHeight, MIST } from './far.ts'
import type { Random } from './foam.ts'
import { OUT_GLSL, SKY_GLSL } from './glsl.ts'
import { ball } from './weld.ts'

export function createSky({ keep }: Engine) {
  const dome = new THREE.Mesh(keep(new THREE.SphereGeometry(90, 48, 32)), keep(new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...daylight },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }',
    fragmentShader: `${SKY_GLSL} varying vec3 vD; void main(){ gl_FragColor=vec4(sky(normalize(vD)),1.); ${OUT_GLSL} }`,
  })))
  dome.renderOrder = -10
  dome.frustumCulled = false
  dome.layers.set(1)
  return dome
}

export function createClouds({ keep, level }: Engine, random: Random, banks: [x: number, z: number, wide: number, high: number][]) {
  const list = banks.flatMap(([x, z, w, h]) => Array.from({ length: 26 }, () => {
    const u = random.range(-1, 1), top = h * (1 - u * u) ** 0.7, r = (0.35 + 0.65 * random.next()) * h * 0.42
    return [x + u * w, Math.max(-0.2, random.next() * (top - r)), z + random.range(-1.2, 1.2), r]
  }))
  const cloud = keep(new THREE.InstancedMesh(keep(ball(level === 'full' ? 3 : 2)), keep(new THREE.ShaderMaterial({
    uniforms: { ...daylight },
    vertexShader: 'varying vec3 vN, vW; void main(){ vec4 w=instanceMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(position); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: /* glsl */ `${SKY_GLSL} varying vec3 vN, vW; uniform vec3 uSun; uniform float uDay;
      void main(){ vec3 s=sky(normalize(vW-cameraPosition)); float l=clamp(dot(vN,normalize(uSun+vec3(0.,.35,.3)))*.6+.4,0.,1.);
        vec3 c=mix(mix(vec3(.80,.86,.93), vec3(.86,.62,.78), uDay), mix(vec3(1.10,1.06,1.02), vec3(1.14,.88,.72), uDay), l);
        gl_FragColor=vec4(mix(c, s, .30+.55*smoothstep(1.6,-.6,vW.y)),1.); ${OUT_GLSL} }`,
  })), list.length))
  const m = new THREE.Matrix4()
  list.forEach(([x, y, z, r], i) => cloud.setMatrixAt(i, m.makeScale(r, r, r).setPosition(x, y, z)))
  cloud.frustumCulled = false
  cloud.layers.set(1)
  return cloud
}

/** The volcano that stands over the east of Bali: steep and hollow at the top, flat and wide at the foot. */
export function createMountAgung({ keep }: Engine) {
  const around = 160, up = 46, { wide, deep, sunk } = AGUNG, f = (n: number) => n.toFixed(2)
  const geometry = keep(new THREE.CylinderGeometry(0.001, 1, 1, around, up, true)), p = geometry.attributes.position
  const wave = (a: number, n: number, s: number) => Math.sin(a * n + s) * 0.5 + Math.sin(a * n * 2.3 + s * 3) * 0.3 + Math.sin(a * n * 4.9 + s * 7) * 0.2
  for (let i = 0; i <= up; i++) for (let j = 0; j <= around; j++) {
    const k = i * (around + 1) + j, a = ((j % around) / around) * Math.PI * 2, r = i / up
    const ridge = 0.5 + 0.5 * wave(a + r * 0.3, 5, 1.3)
    let h = (agungHeight(r) + sunk) * (1 - ridge * 0.17 * Math.sin(Math.min(1, r * 1.6) * Math.PI)) - sunk
    if (r < 0.05) h -= (0.05 - r) * 15 + (Math.sin(a + 2.1) > 0.3 ? 0.18 : 0) // crater, one side lower
    p.setXYZ(k, Math.cos(a) * r * wide, h, Math.sin(a) * r * wide * deep)
  }
  geometry.computeVertexNormals()
  const mountain = new THREE.Mesh(geometry, keep(new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, uniforms: { ...daylight },
    vertexShader: 'varying vec3 vN, vW; varying float vH; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vH=position.y; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: /* glsl */ `${SKY_GLSL} varying vec3 vN, vW; varying float vH; uniform vec3 uSun; uniform float uDay;
      void main(){ vec3 n=normalize(vN); n*=sign(n.y); float l=smoothstep(-.35,1.,dot(n,normalize(uSun*vec3(1.,.8,1.))));
        vec3 dark=mix(vec3(.24,.48,.64), vec3(.20,.20,.46), uDay), lit=mix(vec3(.46,.70,.78), vec3(.80,.42,.50), uDay);
        vec2 way=vW.xz-cameraPosition.xz; vec3 s=sky(normalize(vec3(way.x, .05*length(way), way.y)));
        float haze=mix(.30,.80,exp(-max(vH-.4,0.)*.44));
        gl_FragColor=vec4(mix(mix(dark,lit,l), s, haze),smoothstep(${f(MIST.a)},${f(MIST.b)}+${f(MIST.more)}*smoothstep(${f(MIST.pale[0])},${f(MIST.pale[1])},length(vW-cameraPosition)),vH)); ${OUT_GLSL} }`,
  })))
  mountain.renderOrder = -1 // see-through at the foot, and behind everything else that is
  mountain.layers.set(1)
  return {
    mountain,
    /** eye: the camera, when it has its place. x: the place of the mountain on the map. high: how much of its height is left. */
    look(eye: THREE.Vector3, x: number, high: number) {
      const at = agungAt(eye, x)
      mountain.position.set(at.x, 0, at.z)
      mountain.scale.set(at.size, at.size * high, at.size)
    },
  }
}
