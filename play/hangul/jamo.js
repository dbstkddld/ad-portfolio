/* 자모 도형: 한 획 = 중심선 + 굵기. 관절이 있는 뼈대라서 접히고 늘어나도 굵기는 그대로다. */
(() => {
const PI = Math.PI, TAU = PI * 2, N = 73;
const turn = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
const L = (...p) => ({ p });
const ring = (cx, cy, r, w, ex = 0, ey = 0) => {
  const p = []; for (let i = 0; i < N; i++) { const a = -PI / 2 + i / (N - 1) * TAU; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return { p, closed: true, w, ex, ey };
};
const legs = (y0, w, h, W, o) => {
  const f = w / 2 - W * .57, y1 = h / 2, k = .5 * (o.a + o.b || 0);
  return [
    { p: [[k * .5, y0], [-f + (o.a || 0), y1 - (o.c || 0)]], c0: 1, c1: 1 },
    { p: [[k * .5, y0], [f + (o.b || 0), y1 - (o.d || 0)]], c0: 1, c1: 1 }];
};
/* 좌표계: 상자 중심이 0,0. o 는 연기용 관절값 */
const RIG = {
  'ㄱ'(w, h, W, o) { const q = W / 2, x = w / 2 - q, y = -h / 2 + q, e = turn(0, h - q, o.a || 0), f = turn(-(w - q), 0, o.b || 0); return [L([x + f[0], y + f[1]], [x, y], [x + e[0], y + e[1]])]; },
  'ㄴ'(w, h, W, o) { const q = W / 2, x = -w / 2 + q, y = h / 2 - q, e = turn(w - q, 0, -(o.a || 0)), f = turn(0, -(h - q), -(o.b || 0)); return [L([x + f[0], y + f[1]], [x, y], [x + e[0], y + e[1]])]; },
  'ㄷ'(w, h, W, o) { const q = W / 2, e = turn(w, 0, -(o.a || 0)); return [...RIG['ㄴ'](w, h, W, { a: -(o.a || 0) * .35 }), L([-w / 2, -h / 2 + q], [-w / 2 + e[0], -h / 2 + q + e[1]])]; },
  'ㅌ'(w, h, W, o) { const e = turn(w - W / 2, 0, -(o.c || 0)); return [...RIG['ㄷ'](w, h, W, o), L([-w / 2 + W / 2, 0], [-w / 2 + W / 2 + e[0], e[1]])]; },
  'ㄹ'(w, h, W, o) {
    const q = W / 2, H = Math.max(W * 3.1, h * (1 - (o.a || 0))), x = w / 2, b = h / 2, t = b - H, m = (t + b) / 2, z = o.b || 0;
    return [L([-x, t + q + z], [x - q, t + q - z], [x - q, m - z], [-x + q, m + z], [-x + q, b - q + z * .4], [x, b - q])];
  },
  'ㅁ'(w, h, W, o) { const q = W / 2, x = w / 2, y = h / 2, e = turn(w, 0, -(o.a || 0)); return [L([-x + q, -y], [-x + q, y - q], [x - q, y - q], [x - q, -y]), L([-x, -y + q], [-x + e[0], -y + q + e[1]])]; },
  'ㅂ'(w, h, W, o) { const q = W / 2, x = w / 2, y = h / 2, m = -y + h * .4 + q * .2 - (o.a || 0), z = o.b || 0; return [L([-x + q, -y], [-x + q, y - q], [x - q, y - q], [x - q, -y]), L([-x + q, m - z], [x - q, m + z])]; },
  'ㅂ+'(w, h, W, o) { const r = RIG['ㅂ'](w, h, W, o), q = W / 2, x = w / 2, y = h / 2, m = -y + h * .4 + q * .2 - q; return [...r, L([-x + q, -y], [-x + q, m]), L([x - q, -y], [x - q, m])]; },
  'ㅍ'(w, h, W, o) { const q = W / 2, x = w / 2, y = h / 2, i = w * .5 - W * 1.05, a = o.a || 0; return [L([-x, -y + q], [x, -y + q]), L([-x, y - q], [x, y - q]), L([-i + a, -y + q], [-i - a, y - q]), L([i + a, -y + q], [i - a, y - q])]; },
  'ㅍ+'(w, h, W, o) { const q = W / 2, x = w / 2, y = h / 2, i = w * .5 - W * 1.05 + q; return [...RIG['ㅍ'](w, h, W, o), L([-x, -y + q], [-i, -y + q]), L([i, -y + q], [x, -y + q]), L([-x, y - q], [-i, y - q]), L([i, y - q], [x, y - q])]; },
  'ㅅ'(w, h, W, o) { return legs(-h / 2, w, h, W, o); },
  'ㅈ'(w, h, W, o) { const q = W / 2, y = -h / 2 + q - (o.h || 0), e = turn(w * .47, 0, o.t || 0); return [...legs(-h / 2 + q, w, h, W, o), L([-e[0], y - e[1]], [e[0], y + e[1]])]; },
  'ㅊ'(w, h, W, o) {
    const q = W / 2, nb = Math.min(W * 1.05, Math.max(W * .55, h * .16)), y = -h / 2 + nb + q, l = o.h || 0, t = o.t || 0, e = turn(w * .47, 0, t), a = turn(0, -q, t), b = turn(0, -q - nb, t);
    return [...legs(y, w, h, W, o), L([-e[0], y - l - e[1]], [e[0], y - l + e[1]]), { p: [[a[0], y - l + a[1] + 2], [b[0], y - l + b[1]]], k: 1.15 }];
  },
  'ㅋ'(w, h, W, o) { const q = W / 2, m = -h / 2 + q + Math.max(W * 1.35, h * .4), e = turn(-(w - q), 0, o.c || 0); return [...RIG['ㄱ'](w, h, W, o), L([w / 2 - q, m], [w / 2 - q + e[0], m + e[1]])]; },
  'ㅇ'(w, h, W, o) { const r = Math.min(w, h) / 2 - W / 2; return [ring(0, 0, r, W, (o.ex || 0) * W, (o.ey || 0) * W)]; },
  'ㆆ'(w, h, W, o) { return RIG['ㅎ'](w, h, W, { ...o, nn: 1 }); },
  'ㅎ'(w, h, W, o) {
    const q = W / 2, d0 = Math.min(w, h - W * (o.nn ? 1.3 : 1.95)), free = Math.max(0, h - W * (o.nn ? 1.3 : 1.95) - d0);
    const nb = o.nn ? 0 : W * .65 + Math.min(W * .5, free * .4), g = W * .3 + Math.min(W * .3, free * .25), tot = nb + W + g + d0, T = -tot / 2;
    const y = T + nb + q, l = o.h || 0, t = o.t || 0, s = o.s || 0, hw = Math.min(w / 2, d0 * .62), e = turn(hw, 0, t), a = turn(0, -q, t), b = turn(0, -q - nb, t);
    const r = [ring(0, tot / 2 - d0 / 2, d0 / 2 - q, W, (o.ex || 0) * W, (o.ey || 0) * W), L([s - e[0], y - l - e[1]], [s + e[0], y - l + e[1]])];
    if (!o.nn) r.push({ p: [[s + a[0], y - l + a[1] + 2], [s + b[0], y - l + b[1]]], k: 1.25 });
    return r;
  },
  'ㅏ'(w, h, W, o) { const q = W / 2, x = -w / 2 + q, e = turn(w - q, 0, -(o.a || 0)); return [L([x + (o.l || 0), -h / 2], [x, h / 2]), L([x, 0], [x + e[0], e[1]])]; },
  'ㅓ'(w, h, W, o) { const q = W / 2, x = w / 2 - q, e = turn(-(w - q), 0, o.a || 0); return [L([x + (o.l || 0), -h / 2], [x, h / 2]), L([x, 0], [x + e[0], e[1]])]; },
  'ㅑ'(w, h, W, o) { const q = W / 2, x = -w / 2 + q, y = Math.max(W * .8, h * .17), e = turn(w - q, 0, -(o.a || 0)), f = turn(w - q, 0, -(o.b ?? o.a ?? 0)); return [L([x, -h / 2], [x, h / 2]), L([x, -y], [x + e[0], -y + e[1]]), L([x, y], [x + f[0], y + f[1]])]; },
  'ㅕ'(w, h, W, o) { const q = W / 2, x = w / 2 - q, y = Math.max(W * .8, h * .17), e = turn(-(w - q), 0, o.a || 0), f = turn(-(w - q), 0, o.b ?? o.a ?? 0); return [L([x, -h / 2], [x, h / 2]), L([x, -y], [x + e[0], -y + e[1]]), L([x, y], [x + f[0], y + f[1]])]; },
  'ㅐ'(w, h, W, o) { const q = W / 2, x = w / 2 - q, z = o.a || 0; return [L([-x, -h / 2], [-x, h / 2]), L([x, -h / 2], [x, h / 2]), L([-x, z], [x, -z])]; },
  'ㅒ'(w, h, W, o) { const q = W / 2, x = w / 2 - q, y = Math.max(W * .8, h * .17), z = o.a || 0; return [L([-x, -h / 2], [-x, h / 2]), L([x, -h / 2], [x, h / 2]), L([-x, -y + z], [x, -y - z]), L([-x, y - z], [x, y + z])]; },
  'ㅔ'(w, h, W, o) { const q = W / 2, x = w / 2 - q, m = x - W * 1.35, e = turn(-(m + w / 2), 0, o.a || 0); return [L([m, -h / 2], [m, h / 2]), L([x, -h / 2], [x, h / 2]), L([m, 0], [m + e[0], e[1]])]; },
  'ㅖ'(w, h, W, o) { const q = W / 2, x = w / 2 - q, m = x - W * 1.35, y = Math.max(W * .8, h * .17), e = turn(-(m + w / 2), 0, o.a || 0); return [L([m, -h / 2], [m, h / 2]), L([x, -h / 2], [x, h / 2]), L([m, -y], [m + e[0], -y + e[1]]), L([m, y], [m + e[0], y - e[1]])]; },
  'ㅣ'(w, h, W, o) { const l = o.l || 0; if (!l) return [L([0, -h / 2], [0, h / 2])]; const p = []; for (let i = 0; i <= 10; i++) { const u = i / 10; p.push([l * (1 - u) * (1 - u), -h / 2 + h * u]); } return [{ p }]; },
  'ㅡ'(w, h, W, o) { const a = o.a || 0; if (!a) return [L([-w / 2, 0], [w / 2, 0])]; const p = []; for (let i = 0; i <= 24; i++) { const u = i / 24; p.push([-w / 2 + w * u, a * Math.sin(u * TAU * 1.15 + (o.f || 0))]); } return [{ p }]; },
  'ㅗ'(w, h, W, o) { const q = W / 2, y = h / 2 - q, e = turn(0, -(h - q) * (1 + (o.a || 0)), o.b || 0); return [L([-w / 2, y], [w / 2, y]), L([0, y], [e[0], y + e[1]])]; },
  'ㅜ'(w, h, W, o) { const q = W / 2, y = -h / 2 + q, e = turn(0, (h - q) * (1 + (o.a || 0)), o.b || 0); return [L([-w / 2, y], [w / 2, y]), L([0, y], [e[0], y + e[1]])]; },
  'ㅛ'(w, h, W, o) { const q = W / 2, y = h / 2 - q, x = Math.max(W * .85, w * .17), l = h - q; return [L([-w / 2, y], [w / 2, y]), L([-x, y], [-x, y - l * (1 + (o.a || 0))]), L([x, y], [x, y - l * (1 + (o.b || 0))])]; },
  'ㅠ'(w, h, W, o) { const q = W / 2, y = -h / 2 + q, x = Math.max(W * .85, w * .17), e = turn(0, h - q, o.a || 0), f = turn(0, h - q, o.b || 0); return [L([-w / 2, y], [w / 2, y]), L([-x, y], [-x + e[0], y + e[1]]), L([x, y], [x + f[0], y + f[1]])]; },
  'ㆍ'(w, h) { const d = Math.min(w, h); return [ring(0, 0, d / 4, d / 2 + .5)]; },
};

/* ---- 획 → 외곽선 ---- */
const resample = (P, n = N) => {
  if (P.length === n) return P;
  const m = P.length - 1, len = [], out = []; let tot = 0;
  for (let i = 0; i < m; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) + 1e-4; len.push(l); tot += l; }
  const cnt = len.map(l => Math.max(1, Math.round(l / tot * (n - 1)))); let s = cnt.reduce((a, b) => a + b, 0), g = 0;
  while (s !== n - 1 && g++ < 200) { const i = cnt.indexOf(Math.max(...cnt)); if (s > n - 1) { cnt[i]--; s--; } else { cnt[i]++; s++; } }
  for (let i = 0; i < m; i++) for (let k = 0; k < cnt[i]; k++) { const u = k / cnt[i]; out.push([P[i][0] + (P[i + 1][0] - P[i][0]) * u, P[i][1] + (P[i + 1][1] - P[i][1]) * u]); }
  out.push(P[m]); return out;
};
const mk = () => ({ L: [], R: [] });
function outline(s, W) {
  const P = s.p, n = P.length, q = (s.w ?? W) * (s.k ?? 1) / 2, o = mk(), cl = o.cl = s.closed || (n > 20 && Math.hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < 1.5);
  for (let i = 0; i < n; i++) {
    const a = P[i]; let pi = i - 1, ni = i + 1;
    if (cl) { if (i === 0) pi = n - 2; if (i === n - 1) ni = 1; }
    let d0 = null, d1 = null;
    if (pi >= 0) { const x = a[0] - P[pi][0], y = a[1] - P[pi][1], l = Math.hypot(x, y); if (l > 1e-3) d0 = [x / l, y / l]; }
    if (ni < n) { const x = P[ni][0] - a[0], y = P[ni][1] - a[1], l = Math.hypot(x, y); if (l > 1e-3) d1 = [x / l, y / l]; }
    d0 ??= d1 || [1, 0]; d1 ??= d0;
    const n0x = -d0[1], n0y = d0[0]; let mx = n0x - d1[1], my = n0y + d1[0], ml = Math.hypot(mx, my), len = q;
    if (ml < .15) { mx = n0x; my = n0y; } else { mx /= ml; my /= ml; len = Math.min(q * 1.75, q / Math.max(.2, mx * n0x + my * n0y)); }
    const cut = i === 0 ? s.c0 : i === n - 1 ? s.c1 : 0;
    if (cut) { const sg = mx >= 0 ? 1 : -1; let cx = mx + (sg - mx) * cut, cy = my * (1 - cut); const l = Math.hypot(cx, cy); cx /= l; cy /= l; len = Math.min(q * 2, q / Math.max(.3, cx * mx + cy * my)); mx = cx; my = cy; }
    else { const cr = d0[0] * d1[1] - d0[1] * d1[0], dt = d0[0] * d1[0] + d0[1] * d1[1];
      if (dt < -.02 && Math.abs(cr) > .02) { /* 90도보다 더 접히면 바깥은 네모난 경첩, 안쪽은 끝까지 접힌다 */
        const sg = cr > 0 ? -1 : 1, li = Math.min(q * 3.2, q / Math.max(.05, mx * n0x + my * n0y)), out = sg > 0 ? o.L : o.R, inn = sg > 0 ? o.R : o.L;
        out.push([a[0] + sg * n0x * q + d0[0] * q, a[1] + sg * n0y * q + d0[1] * q], [a[0] - sg * d1[1] * q - d1[0] * q, a[1] + sg * d1[0] * q - d1[1] * q]); inn.push([a[0] - sg * mx * li, a[1] - sg * my * li]); continue; } }
    o.L.push([a[0] + mx * len + (cl ? (s.ex || 0) : 0), a[1] + my * len + (cl ? (s.ey || 0) : 0)]); o.R.push([a[0] - mx * len, a[1] - my * len]);
  }
  return o;
}
function tracePath(path, s, W, fn) {
  const o = outline(s, W), n = o.L.length, m = o.R.length; let v;
  for (let i = 0; i < n; i++) { v = fn(o.L[i][0], o.L[i][1]); i ? path.lineTo(v[0], v[1]) : path.moveTo(v[0], v[1]); }
  if (o.cl) { path.closePath(); v = fn(o.R[m - 1][0], o.R[m - 1][1]); path.moveTo(v[0], v[1]); }
  for (let i = m - 1; i >= 0; i--) { v = fn(o.R[i][0], o.R[i][1]); path.lineTo(v[0], v[1]); }
  path.closePath();
}
/* ---- 한글 음절 ---- */
const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
const SPLIT = { 'ㄲ': 'ㄱㄱ', 'ㄸ': 'ㄷㄷ', 'ㅃ': 'ㅂㅂ', 'ㅆ': 'ㅅㅅ', 'ㅉ': 'ㅈㅈ', 'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ', 'ㄾ': 'ㄹㅌ', 'ㄿ': 'ㄹㅍ', 'ㅀ': 'ㄹㅎ', 'ㅄ': 'ㅂㅅ', 'ㅘ': 'ㅗㅏ', 'ㅙ': 'ㅗㅐ', 'ㅚ': 'ㅗㅣ', 'ㅝ': 'ㅜㅓ', 'ㅞ': 'ㅜㅔ', 'ㅟ': 'ㅜㅣ', 'ㅢ': 'ㅡㅣ' };
const split = j => j ? [...(SPLIT[j] || j)] : [];
const decompose = ch => { const c = ch.codePointAt(0) - 0xAC00; if (c < 0 || c > 11171) return null; return [CHO[c / 588 | 0], JUNG[(c % 588) / 28 | 0], JONG[c % 28]]; };
/* 획 굵기를 1로 봤을 때 자모가 필요로 하는 가로·세로 칸수 */
const U = { 'ㄱ': [2.3, 2.1], 'ㄴ': [2.3, 2.1], 'ㄷ': [2.3, 2.6], 'ㄹ': [2.5, 4], 'ㅁ': [2.8, 2.7], 'ㅂ': [2.8, 3.1], 'ㅅ': [2.9, 2.2], 'ㅇ': [2.7, 2.7], 'ㅈ': [2.9, 2.8], 'ㅊ': [2.9, 3.5], 'ㅋ': [2.3, 3], 'ㅌ': [2.3, 4], 'ㅍ': [3.3, 2.7], 'ㅎ': [2.8, 4.35] };
const VW = { 'ㅏ': 1.9, 'ㅓ': 1.9, 'ㅑ': 1.9, 'ㅕ': 1.9, 'ㅣ': 1, 'ㅐ': 2.7, 'ㅒ': 2.7, 'ㅔ': 3.15, 'ㅖ': 3.15 }, HH = { 'ㅡ': 1, 'ㅗ': 1.85, 'ㅜ': 1.85, 'ㅛ': 1.85, 'ㅠ': 1.85 };
const G = .38;
const uw = a => a.reduce((s, j) => s + U[j][0], 0) + (a.length - 1) * .25, uh = a => Math.max(...a.map(j => U[j][1]));
function syl(ch, ew, eh, W, wts) {           // W 없이 부르면 가능한 최대 굵기를 돌려준다
  const d = decompose(ch), out = [];
  if (!d) { const a = split(ch).filter(j => RIG[j]); if (!a.length) return W ? out : 1e9;
    if (!W) return Math.min(ew / 3.2, eh / 4.4);
    a.forEach((j, i) => { const n = a.length, w = ew / n - (n > 1 ? W * .2 : 0); out.push({ j, x: ew * (i + .5) / n, y: eh / 2, w: VW[j] ? VW[j] * W : w, h: HH[j] ? HH[j] * W : eh }); }); return out; }
  const c = split(d[0]), v = split(d[1]), f = split(d[2]), hv = v.find(j => HH[j]), vv = v.find(j => VW[j]);
  const rows = [uh(c)]; if (hv) rows.push(HH[hv]); if (f.length) rows.push(uh(f));
  if (!hv && f.length) rows[0] = Math.max(rows[0], 2.6);
  const uy = rows.reduce((a, b) => a + b, 0) + (rows.length - 1) * G, ux = Math.max(uw(c) + (vv ? VW[vv] + G : 0), f.length ? uw(f) : 0);
  if (!W) return Math.min(ew / ux, eh / uy, Math.min(ew, eh) * .2);
  const g = W * G, free = eh - uy * W, vw = vv ? VW[vv] * W : 0, lw = ew - (vv ? vw + g : 0);
  const wt = wts || [1, ...(hv ? [hv === 'ㅡ' ? 0 : .3] : []), ...(f.length ? [.72] : [])], ws = wt.reduce((a, b) => a + b, 0), hs = rows.map((r, i) => r * W + free * wt[i] / ws);
  const row = (a, x, y, w, h, role) => { const t = a.reduce((s, j) => s + U[j][0], 0), gg = (a.length - 1) * W * .25; let cx = x; a.forEach(j => { const ww = (w - gg) * U[j][0] / t; out.push({ j, role, x: cx + ww / 2, y: y + h / 2, w: ww, h }); cx += ww + W * .25; }); };
  const tall = !hv && !f.length, top = hv ? hs[0] + g + hs[1] : hs[0], pad = hv && !vv ? lw * .05 : 0;
  row(c, pad, tall ? eh * .09 : 0, lw - pad * 2, tall ? eh * .82 : hs[0], 'cho');
  if (hv) out.push({ j: hv, role: 'jung', x: lw / 2, y: hs[0] + g + hs[1] / 2, w: lw, h: hs[1] });
  if (vv) out.push({ j: vv, role: 'jung', x: ew - vw / 2, y: top / 2, w: vw, h: top });
  if (f.length) row(f, vv ? ew * .05 : pad, eh - hs.at(-1), ew - (vv ? ew * .05 : pad * 2), hs.at(-1), 'jong');
  return out;
}
/* 낱말 배치: 화면 좌표의 자모 목록 */
function word(text, o) {
  const cs = [...text], n = cs.length, cols = o.cols || n, rows = Math.ceil(n / cols), gx = o.gx ?? o.w * .035, gy = o.gy ?? gx;
  const ew = (o.w - gx * (cols - 1)) / cols, eh = (o.h - gy * (rows - 1)) / rows;
  const W = Math.min(...cs.map(c => c === ' ' ? 1e9 : syl(c, ew, eh))) * (o.k || 1), out = [];
  cs.forEach((c, i) => { if (c === ' ') return; const cc = i % cols, r = i / cols | 0, inRow = Math.min(cols, n - r * cols), x0 = o.cx - (inRow * ew + (inRow - 1) * gx) / 2 + cc * (ew + gx), y0 = o.cy - o.h / 2 + r * (eh + gy);
    const w = o.vary ? Math.min(W * o.vary, syl(c, ew, eh) * .96) : W; syl(c, ew, eh, w, o.wt).forEach((p, k) => out.push({ ...p, x: x0 + p.x, y: y0 + p.y, W: w, g: i, gi: k, gx: x0 + ew / 2, gy: y0 + eh / 2, gw: ew, gh: eh })); });
  return out;
}
/* 영문 자판으로 친 글자를 두벌식으로 읽기 */
const KEY = {}; [...'qwertyuiopasdfghjklzxcvbnm'].forEach((k, i) => { const j = [...'ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔㅁㄴㅇㄹㅎㅗㅓㅏㅣㅋㅌㅊㅍㅠㅜㅡ'][i]; KEY[k] = j; KEY[k.toUpperCase()] = { 'ㅂ': 'ㅃ', 'ㅈ': 'ㅉ', 'ㄷ': 'ㄸ', 'ㄱ': 'ㄲ', 'ㅅ': 'ㅆ', 'ㅐ': 'ㅒ', 'ㅔ': 'ㅖ' }[j] || j; });
const JOIN = Object.fromEntries(Object.entries(SPLIT).map(([a, b]) => [b, a]));
const fromKeys = s => s.replace(/[a-zA-Z]+/g, m => {
  const t = [...m].map(k => KEY[k]), isV = j => JUNG.includes(j); let o = '', i = 0;
  while (i < t.length) {
    if (!isV(t[i]) && isV(t[i + 1])) {
      const c = t[i]; let v = t[i + 1]; i += 2; if (isV(t[i]) && JUNG.includes(JOIN[v + t[i]])) v = JOIN[v + t[i++]];
      let f = ''; if (t[i] && !isV(t[i]) && !isV(t[i + 1]) && JONG.includes(t[i])) { f = t[i++]; if (t[i] && !isV(t[i]) && !isV(t[i + 1]) && JONG.includes(JOIN[f + t[i]])) f = JOIN[f + t[i++]]; }
      o += String.fromCharCode(0xAC00 + CHO.indexOf(c) * 588 + JUNG.indexOf(v) * 28 + JONG.indexOf(f));
    } else o += t[i++];
  } return o;
});
window.JAMO = { RIG, N, turn, ring, resample, tracePath, word, decompose, fromKeys, TAU };
})();
