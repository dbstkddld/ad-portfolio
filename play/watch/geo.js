// 지오메트리 도구: SDF 윤곽 추출, 기어 이빨, 모따기 압출, 유령처럼 숨 쉬는 스프링
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export const TAU = Math.PI * 2;

/* ---------- SDF ---------- */
export const circle = (x, y, r) => (px, py) => Math.hypot(px - x, py - y) - r;
export const capsule = (ax, ay, bx, by, r, r2 = r) => {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  return (px, py) => {
    const h = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L));
    return Math.hypot(px - ax - dx * h, py - ay - dy * h) - (r + (r2 - r) * h);
  };
};
const smin2 = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smin = (k, ...f) => (x, y) => { let d = f[0](x, y); for (let i = 1; i < f.length; i++) d = smin2(d, f[i](x, y), k); return d; };
export const smax = (k, ...f) => (x, y) => { let d = f[0](x, y); for (let i = 1; i < f.length; i++) d = -smin2(-d, -f[i](x, y), k); return d; };
export const cut = (a, b, k = .001) => (x, y) => -smin2(-a(x, y), b(x, y), k);

// 마칭 스퀘어로 SDF의 0 등고선을 Shape(구멍 포함)으로
export function contour(f, [x0, y0, x1, y1], step = .1, gap = .7) {
  const nx = Math.ceil((x1 - x0) / step) + 1, ny = Math.ceil((y1 - y0) / step) + 1, g = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[j * nx + i] = f(x0 + i * step, y0 + j * step) || 1e-6;
  const next = new Map(), pt = new Map(), H = (i, j) => (j * nx + i) * 2, Ve = (i, j) => (j * nx + i) * 2 + 1;
  const cross = (id, i, j, i2, j2) => {
    if (pt.has(id)) return; const a = g[j * nx + i], b = g[j2 * nx + i2], t = a / (a - b);
    pt.set(id, new THREE.Vector2(x0 + (i + (i2 - i) * t) * step, y0 + (j + (j2 - j) * t) * step));
  };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = c.map(([a, b]) => g[b * nx + a] < 0);
    if (v[0] === v[1] && v[1] === v[2] && v[2] === v[3]) continue;
    const e = [H(i, j), Ve(i + 1, j), H(i, j + 1), Ve(i, j)], ev = [];
    for (let k = 0; k < 4; k++) { const n = (k + 1) & 3; if (v[k] !== v[n]) { cross(e[k], ...c[k], ...c[n]); ev.push([e[k], v[k]]); } }
    for (let k = 0; k < ev.length; k++) if (ev[k][1]) next.set(ev[k][0], ev[(k + ev.length - 1) % ev.length][0]);
  }
  const loops = []; const seen = new Set();
  for (const s of next.keys()) {
    if (seen.has(s)) continue; const L = []; let k = s;
    while (k !== undefined && !seen.has(k)) { seen.add(k); L.push(pt.get(k)); k = next.get(k); }
    const D = [L[0]]; for (const p of L) if (p.distanceTo(D[D.length - 1]) > step * gap) D.push(p);
    if (D.length > 3 && D[0].distanceTo(D[D.length - 1]) < step * gap) D.pop();
    if (D.length > 3) loops.push(D);
  }
  const outer = [], holes = [];
  for (const L of loops) (THREE.ShapeUtils.area(L) > 0 ? outer : holes).push(L);
  return outer.map(o => {
    const s = new THREE.Shape(o);
    for (const h of holes) if (inside(h[0], o)) s.holes.push(new THREE.Path(h));
    return s;
  });
}
function inside(p, L) { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if ((L[i].y > p.y) !== (L[j].y > p.y) && p.x < (L[j].x - L[i].x) * (p.y - L[i].y) / (L[j].y - L[i].y) + L[i].x) c = !c; return c; }

/* ---------- 압출: z0부터 두께 h, 모따기 b ---------- */
export function plate(shapes, h, b = .08, z0 = 0, seg = 1, crease = .55) {
  const g = new THREE.ExtrudeGeometry(shapes, { depth: h - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 48 });
  g.translate(0, 0, z0 + b); g.deleteAttribute('uv');
  return crisp(g, crease);
}
// toCreasedNormals는 0.01 단위로 정점을 묶으므로 미세 부품은 키워서 계산하고 되돌린다
const crisp = (g, c) => { g.scale(40, 40, 40); const r = toCreasedNormals(g, c); r.scale(.025, .025, .025); return r; };
export const lathe = (pts, seg = 96, crease = .5) => { // pts: [r,z] → z축 회전체
  const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); g.rotateX(Math.PI / 2); g.deleteAttribute('uv');
  return crisp(g, crease);
};
export const rounded = (r, z0, z1, b = .05, r0 = 0) => [[r0, z0], [r - b, z0], [r, z0 + b], [r, z1 - b], [r - b, z1], [r0, z1]];

/* ---------- 기어 ---------- */
export function gearOutline(N, m) {
  const rp = m * N / 2, ra = rp + m * .95, rr = rp - m * 1.2, p = TAU / N, P = [];
  const prof = [[-.285, rr], [-.235, rp - m * .3], [-.225, rp], [-.17, rp + m * .5], [-.075, ra], [.075, ra], [.17, rp + m * .5], [.225, rp], [.235, rp - m * .3], [.285, rr]];
  for (let i = 0; i < N; i++) for (const [a, r] of prof) { const t = (i + a) * p; P.push(new THREE.Vector2(Math.cos(t) * r, Math.sin(t) * r)); }
  return P;
}
export function wheelShape(N, m, { spokes = 5, hub = .9, rim = .85, arm = .5 } = {}) {
  const rr = m * N / 2 - m * 1.2, s = new THREE.Shape(gearOutline(N, m)); if (!spokes) return s;
  crossings(s, rr - rim, hub, spokes, arm); return s;
}
export function crossings(s, rOut, rIn, n, arm, taper = .12) { // 살 사이를 둥글게 파낸다
  const f = smax(.35, (x, y) => Math.hypot(x, y) - rOut, (x, y) => rIn - Math.hypot(x, y), (x, y) => {
    const r = Math.hypot(x, y), q = TAU / n; let a = Math.atan2(y, x); a = a - q * Math.round(a / q);
    return arm / 2 + taper * (1 - r / rOut) - Math.abs(Math.sin(a)) * r * (Math.abs(a) < Math.PI / 2 ? 1 : 9);
  });
  const st = Math.max(.05, rOut / 55);
  for (const h of contour(f, [-rOut - .2, -rOut - .2, rOut + .2, rOut + .2], st, .6)) s.holes.push(new THREE.Path(h.getPoints(1)));
}
export const pinion = (N, m, h, z0) => plate(new THREE.Shape(gearOutline(N, m)), h, Math.min(.05, m * .25), z0);

export function escapeShape(R) { // 클럽 투스 15개, 반시계 회전. 각도 0이 멈춤 모서리(토)
  const pts = [], n = 15, prof = [[-15.2, .735], [-10.5, .735], [-6.6, .80], [-4.9, .90], [-4.9, .965], [-4.2, 1], [-.3, .972], [0, .95], [-1.7, .86], [-1.1, .78], [2.6, .735]];
  for (let i = 0; i < n; i++) for (const [a, r] of prof) { const t = (a + i * 24) * Math.PI / 180; pts.push(new THREE.Vector2(Math.cos(t) * r * R, Math.sin(t) * r * R)); }
  const s = new THREE.Shape(pts); crossings(s, R * .6, .42, 4, .2, .1); return s;
}

/* ---------- 스프링 리본(셰이더로 숨 쉰다): aU 0(안)→1(밖) ---------- */
export function ribbon(n, w, h) { // 단면 사각형, position은 (단면오프셋, 0, z)
  const pos = [], nor = [], u = [], idx = []; const F = [[[-w, -h], [-w, h], -1, 0], [[w, h], [w, -h], 1, 0], [[-w, h], [w, h], 0, 1], [[w, -h], [-w, -h], 0, -1]];
  for (const [a, b, nr, nz] of F) {
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) for (const q of [a, b]) { pos.push(q[0] / 2, 0, q[1] / 2); nor.push(nr, 0, nz); u.push(i / n); }
    for (let i = 0; i < n; i++) { const k = base + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(u, 1)); g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9); return g;
}

/* ---------- 스트랩: 곡선(y,z)을 따라 둥근 직사각 단면을 훑는다 ---------- */
export function strap(curve, w0, w1, t0, t1, n = 70) {
  const sec = 28, pos = [], idx = [], uv = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, p = curve.getPoint(s), tg = curve.getTangent(s), nx = -tg.y, ny = tg.x, w = w0 + (w1 - w0) * Math.min(1, s * 1.2), t = t0 + (t1 - t0) * Math.min(1, s * 2.5);
    for (let k = 0; k <= sec; k++) {
      const a = k / sec * TAU, c = Math.cos(a), si = Math.sin(a), X = Math.sign(c) * Math.pow(Math.abs(c), .16) * w / 2, Y = Math.sign(si) * Math.pow(Math.abs(si), .55) * t / 2 * (1 + .12 * (1 - (X / w * 2) ** 2));
      pos.push(X, p.x + nx * Y, p.y + ny * Y); uv.push(X, s * curve.getLength());
      if (i < n && k < sec) { const q = i * (sec + 1) + k; idx.push(q, q + 1, q + sec + 1, q + 1, q + sec + 2, q + sec + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
