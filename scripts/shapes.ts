// Soft cloth shapes, described by distance functions and turned into meshes (surface nets).
import * as THREE from 'three'

export type Sdf = (x: number, y: number, z: number) => number
export type Mesh = { position: Float32Array; normal: Float32Array; color: Float32Array | null; index: Uint32Array }
type Tint = (x: number, y: number, z: number) => THREE.ColorRepresentation
type V3 = [number, number, number]

const CORNERS: V3[] = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]]
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]

export function meshSdf(sdf: Sdf, min: V3, max: V3, step: number, tint?: Tint, stretch: V3 = [1, 1, 1]): Mesh {
  const [hx, hy, hz] = stretch.map((s) => s * step), [nx, ny, nz] = [hx, hy, hz].map((h, i) => Math.ceil((max[i] - min[i]) / h) + 1)
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  const v = new Float32Array(nx * ny * nz)
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[id(i, j, k)] = sdf(min[0] + i * hx, min[1] + j * hy, min[2] + k * hz)
  const vid = new Int32Array(nx * ny * nz).fill(-1)
  const P: number[] = []
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, sx = 0, sy = 0, sz = 0
    for (const [a, b] of EDGES) {
      const A = CORNERS[a], B = CORNERS[b]
      const va = v[id(i + A[0], j + A[1], k + A[2])], vb = v[id(i + B[0], j + B[1], k + B[2])]
      if (va < 0 === vb < 0) continue
      const m = va / (va - vb)
      c++
      sx += A[0] + (B[0] - A[0]) * m; sy += A[1] + (B[1] - A[1]) * m; sz += A[2] + (B[2] - A[2]) * m
    }
    if (!c) continue
    vid[id(i, j, k)] = P.length / 3
    P.push(min[0] + (i + sx / c) * hx, min[1] + (j + sy / c) * hy, min[2] + (k + sz / c) * hz)
  }
  const I: number[] = []
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => void (flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d))
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = v[id(i, j, k)] < 0
    if (s !== v[id(i + 1, j, k)] < 0) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)], !s)
    if (s !== v[id(i, j + 1, k)] < 0) quad(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)], !s)
    if (s !== v[id(i, j, k + 1)] < 0) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)], !s)
  }
  const N = new Float32Array(P.length), color = tint ? new Float32Array(P.length) : null, e = step * 0.5, cc = new THREE.Color()
  for (let q = 0; q < P.length; q += 3) {
    let x = P[q], y = P[q + 1], z = P[q + 2], gx = 0, gy = 0, gz = 0
    for (let it = 0; it < 3; it++) {
      gx = sdf(x + e, y, z) - sdf(x - e, y, z); gy = sdf(x, y + e, z) - sdf(x, y - e, z); gz = sdf(x, y, z + e) - sdf(x, y, z - e)
      const l = Math.hypot(gx, gy, gz) || 1
      gx /= l; gy /= l; gz /= l
      if (it < 2) { const d = Math.max(-step, Math.min(step, sdf(x, y, z))) * 0.8; x -= gx * d; y -= gy * d; z -= gz * d }
    }
    P[q] = x; P[q + 1] = y; P[q + 2] = z; N[q] = gx; N[q + 1] = gy; N[q + 2] = gz
    if (color && tint) { cc.set(tint(x, y, z)); color[q] = cc.r; color[q + 1] = cc.g; color[q + 2] = cc.b }
  }
  return { position: new Float32Array(P), normal: N, color, index: new Uint32Array(I) }
}

const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25 }
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k)
export const smooth = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u) }

function polySdf(pts: [number, number][]) {
  return (x: number, y: number) => {
    let d = Infinity, s = 1
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay
      const h = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey)))
      d = Math.min(d, (wx - ex * h) ** 2 + (wy - ey * h) ** 2)
      const a = y >= ay, b = y < by, q = ex * wy > ey * wx
      if ((a && b && q) || (!a && !b && !q)) s = -s
    }
    return s * Math.sqrt(d)
  }
}

/** Puffy T-shirt, about 2.5 wide and 2.2 high, front to +z. */
export function shirt(coarse = 1): Mesh {
  const half: [number, number][] = [[0, 1.02], [0.36, 1.04], [0.62, 0.98], [1.3, 0.42], [0.98, 0.04], [0.72, 0.24], [0.7, -0.4], [0.72, -1.08], [0, -1.1]]
  const p2 = polySdf([...half, ...half.slice(1, -1).reverse().map(([x, y]): [number, number] => [-x, y])])
  const T = 0.15, ny = 1.12, nr = 0.36
  const neck = (x: number, y: number) => Math.hypot(x, (y - ny) * 0.95) - nr
  const folds: Sdf = (x, y) => {
    const ax = Math.abs(x)
    // Pulled from the arm holes towards the middle, different left and right, almost flat on the chest.
    return 0.021 * Math.sin((ax * 1.1 + y * 1.7) * 7 + Math.sin(y * 5) * 1.2 + 0.85 * (1 - Math.tanh(x * 3))) * smooth(0.62, 0.05, Math.hypot(ax - 0.72, (y - 0.2) * 0.8))
      + 0.013 * Math.sin(x * 5.5 + y * 2.6 + Math.sin(y * 3 + x) * 1.2) * smooth(0.5, -0.9, y) + 0.006 * Math.sin(y * 23 + x * 4) * Math.sin(x * 11)
  }
  const sdf: Sdf = (x, y, z) => {
    const e = p2(x, y), puff = 0.1 * smooth(0, 0.55, -e)
    let d = e + T < 0 ? Math.abs(z) - T - puff : Math.hypot(Math.max(e + T, 0), z) - T - puff
    d -= folds(x, y, z)
    const seam = Math.abs((Math.abs(x) - 0.78) * 0.94 + (y - 0.45) * -0.32)
    if (y > 0.1) d += 0.022 * Math.exp(-seam * seam * 1600)
    d += 0.014 * Math.exp(-((y + 0.94) ** 2) * 5000)
    d = smax(d, -(z > -0.03 ? neck(x, y) : neck(x, y - 0.24)), 0.05)
    const rib = Math.hypot(neck(x, y) - 0.035, z - 0.115) - 0.058
    return y < 1.1 ? smin(d, rib, 0.03) : d
  }
  return meshSdf(sdf, [-1.5, -1.3, -0.42], [1.5, 1.3, 0.42], 0.032 * coarse, (x, y, z) => {
    const n = neck(x, y), c = new THREE.Color('#f7d3dc')
    if (y < 0.6) return c
    if (z > 0) c.lerp(new THREE.Color('#ef9fae'), 1 - smooth(0.085, 0.12, n))
    return c.lerp(new THREE.Color('#f6ae9f'), 1 - smooth(-0.04, 0, n))
  })
}

/** Folded towel, fold to +z. */
export function towel(w: number, d: number, seed: number, stretch: V3 = [1, 1, 1]): Mesh {
  const r = 0.062, g = 0.085
  return meshSdf((x, y, z) => {
    const s = y + 0.012 * Math.sin(x * 5 + seed) + 0.01 * Math.sin(z * 6 + seed * 2), zc = d / 2 - g - r
    let u = z > zc ? Math.abs(Math.hypot(z - zc, s) - g) : Math.abs(Math.abs(s) - g)
    u = Math.max(u - r, -(z + d / 2 - 0.02 * Math.sin(x * 4 + seed)))
    const ex = Math.abs(x) - w / 2 + r
    return Math.hypot(Math.max(ex, 0), Math.max(u + r, 0)) - r + Math.min(Math.max(ex, u), 0) * 0.2 + 0.003 * Math.sin(x * 40) * Math.sin(z * 40)
  }, [-w / 2 - 0.12, -0.24, -d / 2 - 0.12], [w / 2 + 0.12, 0.24, d / 2 + 0.12], 0.046, undefined, stretch)
}

/** Towel that hangs over the front rim of the basket (H high, D deep). */
export function hangingTowel(H: number, D: number, coarse = 1): Mesh {
  const path = (z: number, y: number) => {
    const zr = D / 2 + 0.05, yr = H + 0.06, r = 0.2
    if (y > yr) return Math.abs(Math.hypot(z - zr, y - yr) - r)
    return Math.hypot(Math.abs(z - zr) - r, Math.max(0, (z > zr ? yr - 0.62 : yr - 0.25) - y))
  }
  return meshSdf((x, y, z) => {
    const u = path(z - 0.03 * Math.sin(x * 9) * smooth(H + 0.1, H - 0.5, y), y) - 0.045, ex = Math.abs(x) - 0.3
    return Math.hypot(Math.max(ex + 0.045, 0), Math.max(u + 0.045, 0)) - 0.045
  }, [-0.45, H - 0.75, D / 2 - 0.3], [0.45, H + 0.45, D / 2 + 0.45], 0.034 * coarse)
}

/** Bunched cloth that tumbles behind the machine door. */
export const bundle = (size: number, i: number, coarse = 1): Mesh =>
  meshSdf((x, y, z) => Math.hypot(x, y * 1.25, z) - size - 0.06 * Math.sin(x * 11 + i) * Math.sin(y * 13) - 0.05 * Math.sin(z * 12 + y * 7 + i * 2), [-0.5, -0.5, -0.5], [0.5, 0.5, 0.5], 0.045 * coarse)

/** Sock, toe to +x, about 1.1 long and 1.3 high. Darker cuff, heel and toe. */
export function sock(coarse = 1): Mesh {
  const capsule = (x: number, y: number, z: number, a: V3, b: V3, r0: number, r1: number) => {
    const ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], pa = [x - a[0], y - a[1], z - a[2]]
    const h = Math.min(1, Math.max(0, (pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2]) / (ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2)))
    return Math.hypot(pa[0] - ba[0] * h, pa[1] - ba[1] * h, (pa[2] - ba[2] * h) * 1.35) - (r0 + (r1 - r0) * h)
  }
  const sdf: Sdf = (x, y, z) => {
    const leg = capsule(x, y, z, [-0.05, 0.62, 0], [0, -0.28, 0], 0.235, 0.215), foot = capsule(x, y, z, [0, -0.34, 0], [0.56, -0.42, 0], 0.225, 0.2)
    let d = smin(leg, foot, 0.16) - 0.012 * Math.sin(y * 16 + x * 9) * smooth(0.3, -0.2, y) - 0.008 * Math.sin(x * 21 + y * 5)
    if (y > 0.42) d -= 0.026 + 0.009 * Math.sin(Math.atan2(z * 1.35, x) * 22)
    return smax(smax(d, y - 0.7, 0.04), -(Math.hypot(x + 0.05, z * 1.35) - 0.17 + Math.max(0, 0.5 - y) * 2), 0.04)
  }
  return meshSdf(sdf, [-0.42, -0.78, -0.32], [0.92, 0.84, 0.32], 0.034 * coarse, (x, y) =>
    y > 0.42 || x > 0.52 || Math.hypot(x + 0.14, y + 0.42) < 0.2 ? '#f6ae9f' : '#ffffff')
}

/** Soft shade painted into the vertices. fn gives 0 (full tint) to 1 (none). */
export function bakeShade(m: Mesh, tint: string, fn: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => number) {
  const t = new THREE.Color(tint), p = m.position, n = m.normal, a = new Float32Array(p.length)
  for (let i = 0; i < p.length; i += 3) {
    const k = Math.min(1, Math.max(0, fn(p[i], p[i + 1], p[i + 2], n[i], n[i + 1], n[i + 2])))
    a[i] = t.r + (1 - t.r) * k; a[i + 1] = t.g + (1 - t.g) * k; a[i + 2] = t.b + (1 - t.b) * k
  }
  m.color = a
}

/** Darkens folds: how far each vertex sits below its neighbours, spread a little. */
export function bakeFolds(m: Mesh, tint: string, gain: number, spread: number) {
  const { position: p, normal: n, index: ix } = m, N = p.length / 3, deg = new Float32Array(N), t = new THREE.Color(tint)
  let a = new Float32Array(N)
  const b = new Float32Array(N)
  const each = (fn: (i: number, j: number) => void) => { for (let i = 0; i < ix.length; i += 3) for (let k = 0; k < 3; k++) fn(ix[i + k], ix[i + ((k + 1) % 3)]) }
  each((i, j) => {
    deg[i]++
    const dx = p[j * 3] - p[i * 3], dy = p[j * 3 + 1] - p[i * 3 + 1], dz = p[j * 3 + 2] - p[i * 3 + 2]
    a[i] += (dx * n[i * 3] + dy * n[i * 3 + 1] + dz * n[i * 3 + 2]) / (Math.hypot(dx, dy, dz) + 1e-6)
  })
  a = a.map((x, i) => x / (deg[i] || 1))
  for (let s = 0; s < spread; s++) {
    b.fill(0)
    each((i, j) => { b[i] += a[j] })
    for (let i = 0; i < N; i++) a[i] = 0.35 * a[i] + (0.65 * b[i]) / (deg[i] || 1)
  }
  const had = m.color, out = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) {
    const k = Math.min(1, Math.max(0, a[i] * gain))
    for (const [c, tc] of [t.r, t.g, t.b].entries()) out[i * 3 + c] = (had ? had[i * 3 + c] : 1) * (1 + (tc - 1) * k)
  }
  m.color = out
}
