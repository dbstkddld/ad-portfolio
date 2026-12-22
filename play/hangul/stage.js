/* 무대 엔진: 배우(자모) 이동·변신, 색면 레이어, 물리 */
(() => {
const { RIG, N, resample, tracePath, TAU } = JAMO;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
const E = {
  lin: t => t, in2: t => t * t, in3: t => t * t * t, in5: t => t ** 5, out2: t => 1 - (1 - t) ** 2, out3: t => 1 - (1 - t) ** 3, out5: t => 1 - (1 - t) ** 5,
  io2: t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, io3: t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, io5: t => t < .5 ? 16 * t ** 5 : 1 - (2 - 2 * t) ** 5 / 2,
  back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, bigBack: t => 1 + 4.2 * (t - 1) ** 3 + 3.2 * (t - 1) ** 2, inBack: t => 2.7 * t ** 3 - 1.7 * t * t,
  spring: t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(t * 15), hold: t => t < 1 ? 0 : 1,
  bounce: t => { const n = 7.5625; return t < 1 / 2.75 ? n * t * t : t < 2 / 2.75 ? n * (t -= 1.5 / 2.75) * t + .75 : t < 2.5 / 2.75 ? n * (t -= 2.25 / 2.75) * t + .9375 : n * (t -= 2.625 / 2.75) * t + .984375; }
};
/* 키프레임: [시각, 값, 여기까지 오는 이징] */
const K = (t, f) => { if (t <= f[0][0]) return f[0][1]; for (let i = 1; i < f.length; i++) if (t < f[i][0]) { const a = f[i - 1], b = f[i]; return mix(a[1], b[1], (E[b[2]] || E.io2)((t - a[0]) / (b[0] - a[0]))); } return f.at(-1)[1]; };
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mod = (a, n) => ((a % n) + n) % n, wrap = a => mod(a + Math.PI, TAU) - Math.PI;

const cv = document.getElementById('stage'), ctx = cv.getContext('2d', { alpha: false });
const S = window.STAGE = { W: 0, H: 0, por: false, now: 0, dt: .016, wind: 0, ptr: { x: -9e3, y: -9e3, vx: 0, vy: 0, seen: 0 }, actors: [], layers: [], cam: { x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 }, rm: matchMedia('(prefers-reduced-motion: reduce)').matches, sound: () => {}, cur: -1, steps: [] };
let uid = 0;

S.resize = () => {
  const w = innerWidth, h = innerHeight; S.W = w; S.H = h; S.por = w / h < 1; S.dpr = Math.min(devicePixelRatio || 1, w < 700 ? 1.5 : 1.75);
  cv.width = Math.round(w * S.dpr); cv.height = Math.round(h * S.dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px';
};
S.kick = (x, y, r = 0) => { if (S.rm) return; S.cam.vx += x; S.cam.vy += y; S.cam.vr += r; };

/* ---------- 배우 ---------- */
const strokesOf = (it, o) => RIG[it.j](it.w, it.h, it.W, o || {});
const freeze = D => ({ X: D.X, Y: D.Y, r: wrap(D.r), sx: D.sx, sy: D.sy, s: D.strokes.map(s => ({ p: resample(s.p).map(p => [p[0], p[1]]), w: (s.w ?? D.W) * (s.k ?? 1), c0: s.c0 || 0, c1: s.c1 || 0, ex: s.ex || 0, ey: s.ey || 0, tag: s.tag, cl: s.closed })) });
/* 획 짝짓기: 가까운 것끼리, 방향까지 맞춘다. 모자라면 같은 획을 겹쳐 쓴다 */
function pair(from, to) {
  const F = from.map(s => s.p), T = to.map(s => resample(s.p)), cost = (a, b, rev) => { let c = 0; for (let i = 0; i < N; i += 9) { const q = b[rev ? N - 1 - i : i]; c += Math.hypot(a[i][0] - q[0], a[i][1] - q[1]); } return c; };
  const all = []; F.forEach((a, i) => T.forEach((b, k) => { const c0 = cost(a, b, 0), c1 = cost(a, b, 1); all.push({ i, k, rev: c1 < c0, c: Math.min(c0, c1) }); }));
  all.sort((a, b) => a.c - b.c); const uf = new Set, ut = new Set, out = [];
  for (const p of all) if (!uf.has(p.i) && !ut.has(p.k)) { out.push(p); uf.add(p.i); ut.add(p.k); }
  for (const p of all) if ((!uf.has(p.i) && ut.size === T.length) || (!ut.has(p.k) && uf.size === F.length)) { out.push(p); uf.add(p.i); ut.add(p.k); }
  return out.sort((a, b) => a.k - b.k);
}
const NEU = () => ({ X: 0, Y: 0, r: 0, sx: 1, sy: 1, strokes: [], W: 1 });
function mkActor(it) { return { id: uid++, it, seed: rnd(uid) * 9, col: {}, hi: {}, sq: 0, sqv: 0, ox: 0, oy: 0, ovx: 0, ovy: 0, or: 0, orv: 0, D: NEU(), t0: 0, delay: 0, dur: 0, from: null, poke: -9, sa: 0, ss: 0 }; }

S.setCast = (items, L, opt = {}) => {
  const now = S.now, old = S.actors.filter(a => !a.gone), left = new Set(old), pairs = [];
  const take = (it, a) => { left.delete(a); pairs.push([it, a]); };
  const rest = [];
  for (const it of items) { const a = it.key != null && [...left].find(a => a.it.key === it.key); a ? take(it, a) : rest.push(it); }
  const near = (it, f) => { let b = null, bd = 1e9; for (const a of left) if (f(a)) { const d = Math.hypot(a.D.X - it.x, a.D.Y - it.y); if (d < bd) { bd = d; b = a; } } return b; };
  const rest2 = []; for (const it of rest) { const a = !opt.fresh && near(it, a => a.it.j === it.j && a.it.key == null); a ? take(it, a) : rest2.push(it); }
  const rest3 = []; for (const it of rest2) { const a = !opt.fresh && !it.spawn && opt.reuse !== false && near(it, a => a.it.key == null || it.key == null); a ? take(it, a) : rest3.push(it); }
  const order = new Map(items.map((it, i) => [it, i])), next = [];
  const start = (a, it, isNew) => {
    const i = order.get(it); a.next = null; if (it.col && !isNew && a.col[L.id] && a.col[L.id] !== it.col && !S.rm) a.next = it.col; else if (it.col) a.col[L.id] = it.col; else a.col[L.id] ??= Object.values(a.col).at(-1) || 'black';
    a.hi[L.id] = it.hi || null; a.i = i; a.L = L;
    if (a.body) { S.phys.drop(a); }
    const kind = S.rm ? 'cut' : (isNew ? it.enter || opt.enter || 'drop' : it.move || opt.move || 'hop');
    a.from = isNew || kind === 'cut' ? null : freeze(a.D); a.oldMotion = null; a.it = it; a.kind = kind; a.landed = kind === 'cut';
    a.t0 = now; a.delay = kind === 'cut' ? 0 : (it.delay ?? (opt.base || 0) + i * (opt.stagger ?? .05)); a.dur = kind === 'cut' ? .001 : it.dur ?? opt.dur ?? .8; a.spin = it.spin ?? opt.spin ?? 0; a.isNew = isNew;
    if (isNew && it.spawn && kind !== 'cut') { a.from = it.spawn.s ? { X: it.spawn.x, Y: it.spawn.y, r: it.spawn.r || 0, sx: 1, sy: 1, s: it.spawn.s.map(s => ({ p: resample(s.p), w: s.w, c0: s.c0 || 0, c1: s.c1 || 0, ex: 0, ey: 0, tag: s.tag, cl: s.closed })) } : { X: it.spawn.x, Y: it.spawn.y, r: it.spawn.r || 0, sx: it.spawn.k ?? .15, sy: it.spawn.k ?? .15, s: strokesOf(it).map(s => ({ p: resample(s.p), w: (s.w ?? it.W) * (s.k ?? 1), c0: s.c0 || 0, c1: s.c1 || 0, ex: 0, ey: 0, cl: s.closed })) }; a.kind = it.enter || 'hop'; }
    a.map = a.from ? pair(a.from.s, strokesOf(it)) : null;
    const d = a.from ? Math.hypot(a.from.X - it.x, a.from.Y - it.y) : 0; a.arc = it.arc ?? opt.arc ?? Math.min(S.H * .3, d * .22 + S.H * .05);
    next.push(a);
  };
  pairs.forEach(([it, a]) => start(a, it, false)); rest3.forEach(it => start(mkActor(it), it, true));
  for (const a of left) if (!S.rm && !opt.vanish) { if (a.body) S.phys.drop(a); a.gone = now; a.D.vx = (rnd(a.id) - .5) * S.W * .5; a.D.vy = -S.H * (.5 + rnd(a.id + 3) * .5); a.D.vr = (rnd(a.id + 7) - .5) * 9; a.f = freeze(a.D); next.push(a); }
  S.actors.filter(a => a.gone && !left.has(a)).forEach(a => next.push(a));
  next.sort((a, b) => (a.gone ? -1 : a.i) - (b.gone ? -1 : b.i)); S.actors = next;
  S.phys.idle();
};

function upd(a, now, dt) {
  const D = a.D;
  if (a.gone) { D.vy += S.H * 3.4 * dt; D.X += D.vx * dt; D.Y += D.vy * dt; D.r += D.vr * dt; return D.Y < S.H * 1.5; }
  const it = a.it, L = a.L, st = L.step, age = now - a.t0, tt = age - a.delay;
  let k = clamp((tt - a.dur * .75) / .5); k = k * k * (3 - 2 * k); if (S.rm) k = 0;
  if (a.next && tt > a.dur * .5) { a.col[L.id] = a.next; a.next = null; }
  /* 성격 연기 */
  let o = {}, dx = 0, dy = 0, r = 0, sx = 1, sy = 1, Wk = 1;
  const pk = now - a.poke, poked = pk < 1.7, A = S.act[it.j];
  if (A && !S.rm) {
    const amp = poked ? 1 : k * (it.amp ?? st.amp ?? .5);
    if (amp > .002) { const q = A(poked ? pk * 1.25 : now + a.seed, it, poked); for (const n in q.o) o[n] = q.o[n] * amp; dx = (q.dx || 0) * amp; dy = (q.dy || 0) * amp; r = (q.r || 0) * amp; sx = 1 + (q.sx || 0) * amp; sy = 1 + (q.sy || 0) * amp; }
  }
  let X = it.x + dx, Y = it.y + dy, stretch = 1;
  if (st.motion) {
    const m = st.motion(a, it, S.rm ? st.still ?? 0 : now - L.t0, S, k);
    if (m) {
      const kk = m.hard ? 1 : S.rm ? 0 : k, mr = (m.r || 0) * kk, msx = 1 + (m.sx || 0) * kk, msy = 1 + (m.sy || 0) * kk;
      if (m.px != null) { const vx = (X - m.px) * msx, vy = (Y - m.py) * msy, c = Math.cos(mr), s = Math.sin(mr); X = m.px + vx * c - vy * s; Y = m.py + vx * s + vy * c; }
      X += (m.dx || 0) * kk; Y += (m.dy || 0) * kk; r += mr; sx *= msx; sy *= msy; if (m.o) for (const n in m.o) o[n] = (m.hard || m.oh ? 1 : k) * m.o[n]; if (m.Wk) Wk = 1 + (m.Wk - 1) * kk; if (m.flat) stretch = 0;
    }
  }
  if (it.r) r += it.r;
  /* 포인터에 기대거나 물러선다 */
  if (!S.rm && it.j !== 'ㆍ') {
    const px = S.ptr.x - D.X, py = S.ptr.y - D.Y, d = Math.hypot(px, py), R = Math.max(it.w, it.h) * .5 + 90, f = clamp(1 - d / R) * (now - S.ptr.seen < 2.5 ? 1 : 0);
    a.near = mix(a.near || 0, f, 1 - Math.exp(-dt * 9)); if (a.near > .003) { r += clamp(px / R, -1, 1) * -.16 * a.near; sy *= 1 - .07 * a.near; sx *= 1 + .05 * a.near; }
    if ((it.j === 'ㅇ' || it.j === 'ㅎ') && o.ex == null) { const g = now - S.ptr.seen < 4 ? .24 : 0; a.gx = mix(a.gx || 0, clamp(px / 300, -1, 1) * g, 1 - Math.exp(-dt * 7)); a.gy = mix(a.gy || 0, clamp(py / 300, -1, 1) * g, 1 - Math.exp(-dt * 7)); o.ex = a.gx; o.ey = a.gy; }
    r += clamp(S.wind * (it.wk ?? 1), -.3, .3) * .35 * k;
  }
  const W = it.W * Wk; let strokes = RIG[it.j](it.w, it.h, W, o), ww = W;
  /* 이동·변신 */
  if (a.body) { const b = a.body, c = Math.cos(b.angle), s = Math.sin(b.angle); X = b.position.x + a.off.x * c - a.off.y * s; Y = b.position.y + a.off.x * s + a.off.y * c; r = b.angle; sx = sy = 1; stretch = 0; }
  else if (tt < a.dur || a.from) {
    const p = clamp(tt / a.dur), kd = a.kind;
    if (kd === 'flip' && a.from) {   /* 낱말을 통째로 반 바퀴 */
      const f = a.from, e = S.flipE(p) * Math.PI, c = Math.cos(e), s = Math.sin(e), ox = S.W * S.cx, oy = S.H * S.cy; X = ox + (f.X - ox) * c - (f.Y - oy) * s; Y = oy + (f.X - ox) * s + (f.Y - oy) * c; r = f.r + e; sx = f.sx; sy = f.sy; stretch = 0;
      strokes = f.s; if (p >= 1) { a.from = null; land(a, 2.4); if (!a.i) S.kick(0, 240); }
    } else if (a.from) {
      const f = a.from, pa = kd === 'hop' ? .2 : .08, q = clamp((p - pa) / (1 - pa)), ep = kd === 'snap' ? E.back(q) : kd === 'glide' ? E.io3(q) : mix(q, E.io2(q), .75), es0 = kd === 'glide' ? E.io3(q) : clamp(q * 1.12) < 1 ? E.bigBack(clamp(q * 1.12)) : 1;
      const cr = p < pa ? Math.sin(p / pa * Math.PI) : 0;
      if (q <= 0) { X = f.X; Y = f.Y; r = f.r; sx = f.sx * (1 + cr * .16); sy = f.sy * (1 - cr * .22); }
      else { X = mix(f.X, X, ep); Y = mix(f.Y, Y, ep) - (kd === 'hop' ? a.arc * 4 * q * (1 - q) : 0); r = f.r + (r - f.r) * ep + (a.spin ? a.spin * TAU * E.io2(q) : 0); sx = mix(f.sx, sx, ep); sy = mix(f.sy, sy, ep); }
      strokes = a.map.map(m => { const A0 = f.s[m.i], lt = A0.tag === 'late', es = lt ? E.in3(clamp((q - .62) / .38)) : es0, B = strokes[m.k], bp = resample(B.p), bw = (B.w ?? W) * (B.k ?? 1), P = new Array(N); for (let i = 0; i < N; i++) { const j = m.rev ? N - 1 - i : i, u = A0.p[j], v = bp[i]; P[i] = [mix(u[0], v[0], es), mix(u[1], v[1], es)]; }
        return { p: P, w: mix(A0.w, bw, clamp(es)), c0: mix(m.rev ? A0.c1 : A0.c0, B.c0 || 0, clamp(es)), c1: mix(m.rev ? A0.c0 : A0.c1, B.c1 || 0, clamp(es)), closed: B.closed && (A0.cl || q > .97), ex: B.ex, ey: B.ey, ki: m.k }; });
      if (p >= 1) { a.from = null; }
    } else if (kd === 'drop') { const q = clamp(p / .55), top = Y; Y = q < 1 ? mix(-it.h - S.H * .1, top, E.in2(q)) : top; r += (1 - q) * (rnd(a.id) - .5) * .9; if (q >= 1 && !a.landed) land(a, 5); }
    else if (kd === 'pop') { const e = tt <= 0 ? 0 : E.spring(p); sx *= e; sy *= e; r += (1 - clamp(p * 2)) * (rnd(a.id) - .5) * 1.2; }
    else if (kd === 'rise') { const e = tt <= 0 ? 0 : E.bigBack(p); Y = mix(S.H + it.h, Y, e); }
    else if (kd === 'wait') { if (tt < 0) sx = sy = 0; }
    if (p >= 1 && !a.landed) land(a, kd === 'hop' ? 4.2 : 1.6);
  }
  /* 후속동작 스프링 */
  if (!S.rm) {
    a.sqv += (-300 * a.sq - 12 * a.sqv) * dt; a.sq = clamp(a.sq + a.sqv * dt, -.4, .42);
    const tx = a.drag ? S.ptr.x - a.drag.x : 0, ty = a.drag ? S.ptr.y - a.drag.y : 0, ks = a.drag ? 420 : 190, cs = a.drag ? 26 : 9;
    a.ovx += ((tx - a.ox) * ks - a.ovx * cs) * dt; a.ovy += ((ty - a.oy) * ks - a.ovy * cs) * dt; a.ox += a.ovx * dt; a.oy += a.ovy * dt;
    a.orv += (-170 * a.or - 9 * a.orv + a.ovx * .035) * dt; a.or = clamp(a.or + a.orv * dt, -.9, .9);
    X += a.ox; Y += a.oy; r += a.or; sx *= 1 + a.sq; sy *= 1 - a.sq;
  }
  /* 속도 방향으로 늘어남 */
  const vx = (X - (D.X || X)) / dt, vy = (Y - (D.Y || Y)) / dt, sp = Math.hypot(vx, vy), want = stretch && !S.rm && !a.fresh ? Math.min(.3, sp / (S.H * 9)) : 0;
  a.ss = mix(a.ss, want, 1 - Math.exp(-dt * 18)); if (sp > 60) a.sa = Math.atan2(vy, vx);
  a.fresh = false; a.vx = vx; a.vy = vy;
  D.X = X; D.Y = Y; D.r = r; D.sx = sx; D.sy = sy; D.strokes = strokes; D.W = ww;
  return true;
}
function land(a, f) { a.landed = true; if (S.rm) return; a.sqv += f; S.sound('tok', a.i || 0); a.L.step.onLand?.(a, S); }

/* 월드 좌표 외곽선을 한 번 만들어 여러 색 레이어에서 재사용 */
function shape(a, warp) {
  const D = a.D, ay = (a.it.h || 0) / 2, c = Math.cos(D.r), s = Math.sin(D.r), k = a.ss || 0, ca = Math.cos(a.sa), sa = Math.sin(a.sa), m = 1 / (1 + k) - 1, body = !!a.body;
  const fn = (x, y) => {
    x *= D.sx; y = body ? y : (y - ay) * D.sy + ay; let X = x * c - y * s, Y = x * s + y * c;
    if (k > .004) { const u = X * ca + Y * sa, v = -X * sa + Y * ca; X += u * k * ca - v * m * sa; Y += u * k * sa + v * m * ca; }
    X += D.X; Y += D.Y; return warp ? warp(X, Y) : [X, Y];
  };
  const main = new Path2D, hi = new Path2D, H = a.it.hi; a.path = main; a.hpath = H ? hi : null;
  D.strokes.forEach((q, i) => { const id = q.ki ?? i, t = warp && q.p.length < 70 ? { ...q, p: resample(q.p, q.p.length > 4 ? 150 : 74) } : q; tracePath(H && H.k.includes(id) ? hi : main, t, D.W, fn); });
}
const PAL = S.PAL = { blue: '#1F45E8', red: '#F0341B', yellow: '#FFC60A', white: '#F6F7F2', black: '#14130F', green: '#009A5E', sky: '#8ACBFF', pink: '#FF9DBE' };

/* 배우 말고 소품으로 자모를 그릴 때 */
S.prop = (c, j, x, y, w, h, W, col, o = {}, r = 0) => { const p = new Path2D, cs = Math.cos(r), sn = Math.sin(r); RIG[j](w, h, W, o).forEach(s => tracePath(p, s, W, (a, b) => [x + a * cs - b * sn, y + a * sn + b * cs])); c.fillStyle = PAL[col] || col; c.fill(p); };
S.paintActors = (c, L, over) => { for (const a of L.frozen || S.actors) { const col = L.frozen ? a.c : a.col[L.id]; if (!col || !a.path) continue; c.fillStyle = PAL[over || col]; c.fill(a.path); const h = L.frozen ? a.h : a.hi[L.id]; if (a.hpath) { c.fillStyle = PAL[over || (h ? h.c : col)]; c.fill(a.hpath); } } };

/* ---------- 장면 레이어 ---------- */
let lid = 0;
const layer = (i, p) => ({ id: ++lid, i, step: S.steps[i], t0: S.now, p0: p, p1: p, p, a0: S.now, dur: .001 });
S.hole = () => { for (const j of ['ㅇ', 'ㅎ']) { const a = S.actors.find(a => !a.gone && a.it.j === j && a.D.strokes[0]?.closed); if (a) { const D = a.D, s = D.strokes[0], P = s.p; let cx = 0, cy = 0; for (let i = 0; i < N - 1; i++) { cx += P[i][0]; cy += P[i][1]; } cx = cx / (N - 1) + (s.ex || 0); cy = cy / (N - 1) + (s.ey || 0); const r = Math.hypot(P[0][0] - P[(N - 1) / 2][0], P[0][1] - P[(N - 1) / 2][1]) / 2 - (s.w ?? D.W) / 2; const y = (cy - a.it.h / 2) * D.sy + a.it.h / 2, x = cx * D.sx; return { x: D.X + x * Math.cos(D.r) - y * Math.sin(D.r), y: D.Y + x * Math.sin(D.r) + y * Math.cos(D.r), r: Math.max(6, r * .96) }; } } return { x: S.W / 2, y: S.H * .45, r: 20 }; };
const snap = L => S.actors.filter(a => !a.gone && a.path).map(a => ({ path: a.path, hpath: a.hpath, c: a.col[L.id], h: a.hi[L.id] })).filter(a => a.c);
S.go = i => {
  if (i === S.cur) return; const prev = S.cur, fwd = i > prev; S.cur = i; S.prevId = S.steps[prev]?.id; const step = S.steps[i], top = S.layers.at(-1);
  const wipeStep = fwd ? step : S.steps[prev], zoom = prev >= 0 && wipeStep?.wipe === 'zoom' && !S.rm;
  const L = layer(i, 1); let opt = { ...(step.enterOpt || {}) };
  if (!top || S.rm) { S.layers = [L]; if (prev < 0) opt = { ...opt, ...(step.first || {}) }; }
  else if (fwd) { L.p = L.p0 = 0; L.p1 = 1; L.dur = step.wdur || 1; if (zoom) { const h = S.hole(); L.hole = h; } if (zoom) { top.frozen = snap(top); S.layers = [top]; } S.layers.push(L); }
  else { top.p0 = top.p; top.p1 = 0; top.a0 = S.now; top.dur = (top.step.wdur || 1) * .85; if (zoom) { top.frozen = snap(top); top.hole = null; top.want = L; } S.layers = [L, top]; }
  if (zoom) { S.actors.forEach(a => a.body && S.phys.drop(a)); S.actors = []; opt = { ...opt, enter: 'cut', reuse: false }; }
  L.beat = 0; L.bt = S.now; L.dir = fwd ? 1 : -1;
  S.setCast(step.cast(S, 0, L), L, opt); step.onEnter?.(S, L); S.live = L; S.onStep?.(i, prev);
  if (S.rm) S.dirty = true;
};
S.refresh = () => { const L = S.live; if (!L) return; S.layers = [L]; L.p = L.p0 = L.p1 = 1; S.setCast(L.step.cast(S, L.beat, L), L, { enter: 'cut', move: 'cut', vanish: 1 }); S.actors.forEach(a => { a.fresh = true; a.D.X = a.it.x; a.D.Y = a.it.y; }); };
S.recast = (opt = {}) => { const L = S.live; S.setCast(L.step.cast(S, L.beat, L), L, opt); };

S.frame = (now, dt) => {
  S.now = now; S.dt = dt; const c = S.cam;
  for (const [p, v, k, d] of [['x', 'vx', 420, 15], ['y', 'vy', 420, 15], ['r', 'vr', 380, 14]]) { c[v] += (-k * c[p] - d * c[v]) * dt; c[p] += c[v] * dt; }
  S.wind *= Math.exp(-dt * 5);
  const L = S.live, st = L.step;
  if (st.beats && !S.rm) { if (now - L.bt > st.beats[L.beat]) { L.bt = now; L.beat = L.beat + 1 < st.beats.length ? L.beat + 1 : st.loop ?? 0; S.setCast(st.cast(S, L.beat, L), L, { ...(st.beatOpt || {}), ...(st.beatOpts?.[L.beat] || {}) }); } }
  st.tick?.(S, L, now - L.t0, dt); S.phys.step(dt);
  const warp0 = st.warp && !S.rm ? st.warp(S, now) : null; let wk = clamp((now - L.t0 - (st.wdur || 1) * .8) / .7); wk = wk * wk * (3 - 2 * wk);
  const warp = warp0 && wk > .001 ? (x, y) => { const v = warp0(x, y); return [x + v[0] * wk, y + v[1] * wk]; } : null; S.warp = warp;
  S.actors = S.actors.filter(a => upd(a, now, dt)); S.actors.forEach(a => shape(a, a.gone ? null : warp));
  /* 레이어 진행 */
  for (const l of S.layers) l.p = l.p1 === l.p0 ? l.p1 : mix(l.p0, l.p1, clamp((now - l.a0) / l.dur));
  for (let i = S.layers.length - 1; i > 0; i--) if (S.layers[i].p >= 1 && S.layers[i].p1 === 1) { S.layers.splice(0, i); break; }
  S.layers = S.layers.filter(l => !(l.p1 === 0 && l.p <= 0));
  draw(now);
};
function zoomCam(l) { const h = l.p1 === 0 ? S.hole() : l.hole || (l.hole = S.hole()), p = E.io3(l.p), R = Math.hypot(S.W, S.H) * .56, s = Math.exp(mix(0, Math.log(R / h.r), p)); return { s, r: h.r * s, cx: mix(h.x, S.W / 2, E.io2(clamp(l.p * 1.4))), cy: mix(h.y, S.H / 2, E.io2(clamp(l.p * 1.4))), h, p }; }
function draw(now) {
  const { W, H, layers: Ls, cam } = S; ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  Ls.forEach((l, i) => {
    const st = l.step, up = Ls[i + 1]; ctx.save();
    let z = null;
    if (i > 0) { const reg = new Path2D; if (st.wipe === 'zoom') { z = zoomCam(l); reg.arc(z.cx, z.cy, z.r, 0, TAU); } else S.wipes[st.wipe || 'bars'](reg, l.p, W, H, now, S); ctx.clip(reg); }
    const bg = typeof st.bg === 'function' ? st.bg(S, l) : st.bg; ctx.fillStyle = PAL[bg] || bg; ctx.fillRect(0, 0, W, H);
    if (up && up.step.wipe === 'zoom' && up.p > 0) { const q = zoomCam(up); ctx.translate(q.cx, q.cy); ctx.scale(q.s, q.s); ctx.translate(-q.h.x, -q.h.y); }
    else if (z) { const s = mix(.42, 1, E.out3(l.p)); ctx.translate(z.cx, z.cy); ctx.scale(s, s); ctx.translate(-W / 2, -H / 2); }
    else if (cam.x || cam.y || cam.r) { ctx.translate(W / 2 + cam.x, H / 2 + cam.y); ctx.rotate(cam.r); ctx.translate(-W / 2, -H / 2); }
    const t = S.rm ? st.still ?? 1.2 : now - l.t0;
    st.back?.(ctx, t, S, l); S.paintActors(ctx, l); st.front?.(ctx, t, S, l); ctx.restore();
  });
}

/* ---------- matter.js ---------- */
S.phys = (() => {
  const M = window.Matter, P = { on: false, items: new Set, walls: [] };
  let eng = null, drag = null;
  const rects = (it) => { const W = it.W, out = []; for (const s of RIG[it.j](it.w, it.h, W, {})) { const w = (s.w ?? W) * (s.k ?? 1);
    if (s.closed) { const r = Math.hypot(s.p[0][0] - s.p[36][0], s.p[0][1] - s.p[36][1]) / 2; out.push(M.Bodies.circle((s.p[0][0] + s.p[36][0]) / 2, (s.p[0][1] + s.p[36][1]) / 2, r + w / 2)); continue; }
    for (let i = 0; i < s.p.length - 1; i++) { const a = s.p[i], b = s.p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, e0 = i > 0 ? w / 2 : 0, e1 = i < s.p.length - 2 ? w / 2 : 0; const x0 = a[0] - ux * e0, y0 = a[1] - uy * e0, x1 = b[0] + ux * e1, y1 = b[1] + uy * e1; out.push(M.Bodies.rectangle((x0 + x1) / 2, (y0 + y1) / 2, l + e0 + e1, w, { angle: Math.atan2(uy, ux) })); } } return out; };
  P.ok = !!M;
  P.start = (floor, pad = 0) => { if (!M) return false; if (!eng) { eng = M.Engine.create({ positionIterations: 8, velocityIterations: 6 }); eng.gravity.y = 1.5; M.Events.on(eng, 'collisionStart', e => { let v = 0; for (const p of e.pairs) v = Math.max(v, Math.abs(p.bodyA.parent.speed - p.bodyB.parent.speed)); if (v > 5) S.sound('tok', v | 0); }); }
    M.Composite.remove(eng.world, P.walls); const o = { isStatic: true, friction: .7, restitution: .1 }, W = S.W, H = S.H; P.walls = [M.Bodies.rectangle(W / 2, floor + 200, W * 3, 400, o), M.Bodies.rectangle(-150 + pad, H / 2 - H, 300, H * 5, o), M.Bodies.rectangle(W + 150 - pad, H / 2 - H, 300, H * 5, o)]; M.Composite.add(eng.world, P.walls); P.on = true; return true; };
  P.add = (a, v) => { if (!P.on || a.body) return; const D = a.D, b = M.Body.create({ parts: rects(a.it), friction: .55, frictionAir: .008, restitution: .28, density: .001 }); a.off = { x: -b.position.x, y: -b.position.y }; const c = Math.cos(D.r), s = Math.sin(D.r); M.Body.setAngle(b, D.r); M.Body.setPosition(b, { x: D.X - (a.off.x * c - a.off.y * s), y: D.Y - (a.off.x * s + a.off.y * c) }); if (v) { M.Body.setVelocity(b, { x: v.x, y: v.y }); M.Body.setAngularVelocity(b, v.r || 0); } M.Composite.add(eng.world, b); a.body = b; a.from = null; a.landed = true; P.items.add(a); };
  P.drop = a => { if (!a.body) return; M.Composite.remove(eng.world, a.body); a.body = null; P.items.delete(a); };
  P.idle = () => { if (!P.items.size) P.on = false; };
  P.grab = (a, x, y) => { P.release(); const b = a.body, dx = x - b.position.x, dy = y - b.position.y, c = Math.cos(-b.angle), s = Math.sin(-b.angle); drag = M.Constraint.create({ pointA: { x, y }, bodyB: b, pointB: { x: dx, y: dy }, length: 0, stiffness: .16, damping: .12 }); M.Composite.add(eng.world, drag); };
  P.move = (x, y) => { if (drag) { drag.pointA.x = x; drag.pointA.y = y; } };
  P.release = () => { if (drag) { M.Composite.remove(eng.world, drag); drag = null; } };
  P.step = dt => { if (P.on && eng) { const n = 2, h = Math.min(33, dt * 1000) / n; for (let i = 0; i < n; i++) M.Engine.update(eng, h); for (const a of P.items) if (a.body && a.body.position.y > S.H * 3) M.Body.setPosition(a.body, { x: S.W / 2, y: -100 }); } };
  P.shake = f => { for (const a of P.items) M.Body.setVelocity(a.body, { x: (Math.random() - .5) * f, y: -Math.random() * f }); };
  return P;
})();
S.hit = (x, y) => { for (let i = S.actors.length - 1; i >= 0; i--) { const a = S.actors[i]; if (a.gone || !a.path) continue; const D = a.D, c = Math.cos(-D.r), s = Math.sin(-D.r), dx = x - D.X, dy = y - D.Y, u = dx * c - dy * s, v = dx * s + dy * c, pad = 10; if (Math.abs(u) < Math.max(a.it.w, a.it.W) / 2 + pad && Math.abs(v) < Math.max(a.it.h, a.it.W) / 2 + pad) return a; } return null; };
Object.assign(window, { clamp, mix, E, K, rnd, mod });
})();
