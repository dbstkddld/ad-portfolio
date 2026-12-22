// 「장마」 — 모든 소리는 여기서 합성한다. 샘플 파일 없음.
const SR = 44100;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
export function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const mk = (ch, len) => new AudioBuffer({ numberOfChannels: ch, length: Math.ceil(len), sampleRate: SR });
// 화면이 끊기지 않게 짬짬이 쉬되, 사람이 기다리고 있으면 덜 쉰다
let lastYield = 0; export const hurry = { on: false };
const idle = () => { const n = performance.now(); if (n - lastYield < (hurry.on ? 160 : 10)) return null; return new Promise(r => setTimeout(() => { lastYield = performance.now(); r(); }, 0)); };

/* ---------- 악기 샘플 렌더 ---------- */
// 감쇠하는 사인 하나를 배열에 더한다 (회전 벡터 재귀)
function addPartial(out, f, amp, t60, phase = 0, start = 0) {
  if (f > SR * 0.42) return;
  const w = 2 * Math.PI * f / SR, d = Math.pow(0.001, 1 / (t60 * SR));
  const c = Math.cos(w) * d, s = Math.sin(w) * d;
  let x = Math.cos(phase) * amp, y = Math.sin(phase) * amp;
  const n = Math.min(out.length, start + Math.ceil(t60 * SR * 1.1));
  for (let i = start; i < n; i++) { out[i] += y; const nx = x * c - y * s; y = x * s + y * c; x = nx; }
}
function finish(buf, peak = 0.8, attackMs = 2, tail = 0.12) {
  let m = 0;
  for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); }
  const g = peak / (m || 1), a = attackMs * SR / 1000;
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c), T = tail * d.length;
    for (let i = 0; i < d.length; i++) {
      let e = g; if (i < a) { const k = i / a; e *= k * k * (3 - 2 * k); }
      if (i > d.length - T) e *= (d.length - i) / T; d[i] *= e;
    }
  }
  return buf;
}
function feltPiano(m) {
  const f0 = mtof(m), R = rng(m * 7 + 3), dur = Math.max(1.6, 6.2 - (m - 33) * 0.075);
  const b = mk(1, dur * SR), d = b.getChannelData(0), B = 0.00022 * Math.pow(2, (m - 48) / 14);
  const base = 11 * Math.pow(2, -(m - 36) / 20), N = Math.max(4, Math.round(15 - (m - 33) * 0.16));
  for (let n = 1; n <= N; n++) {
    const f = f0 * n * Math.sqrt(1 + B * n * n);
    const a = Math.pow(n, -1.25) * Math.exp(-(n - 1) * 0.3 * (0.7 + (m - 33) / 70)) * (0.35 + Math.abs(Math.sin(Math.PI * n * 0.121)));
    const T = base / (1 + 0.42 * (n - 1)), cents = 0.7 + R() * 0.9, k = Math.pow(2, cents / 1200);
    addPartial(d, f / k, a * 0.55, T * 0.32, R() * 0.6);
    addPartial(d, f * k, a * 0.42, T, R() * 0.6);
  }
  // 펠트 해머와 건반 바닥 소리
  let l1 = 0, l2 = 0; const tn = 0.11 * SR;
  for (let i = 0; i < tn; i++) { const w = (R() * 2 - 1) * Math.exp(-i / (0.018 * SR)); l1 += (w - l1) * 0.07; l2 += (l1 - l2) * 0.12; d[i] += l2 * 2.1; }
  return finish(b, 0.8, 5);
}
function epiano(m) {
  const f = mtof(m), dur = Math.max(1.6, 4.4 - (m - 36) * 0.05), b = mk(1, dur * SR), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, I = 1.15 * Math.exp(-t * 2.6) + 0.22, tine = 0.16 * Math.exp(-t * 9);
    d[i] = Math.sin(2 * Math.PI * f * t + I * Math.sin(2 * Math.PI * f * 1.0012 * t) + tine * Math.sin(2 * Math.PI * f * 13.97 * t)) * Math.exp(-t * (0.9 + (m - 36) * 0.018));
  }
  return finish(b, 0.8, 4);
}
function pluck(m) { // 뜯는 현 (Karplus–Strong, 소수 지연)
  const f = mtof(m), R = rng(m + 91), dur = 3.4, b = mk(1, dur * SR), d = b.getChannelData(0);
  const per = SR / f - 0.5, L = Math.floor(per), fr = per - L, line = new Float32Array(L + 2);
  let lp = 0; for (let i = 0; i < line.length; i++) { lp += ((R() * 2 - 1) - lp) * 0.42; line[i] = lp; }
  const pick = Math.floor(L * 0.17); const src = line.slice(); for (let i = 0; i < line.length; i++) line[i] = src[i] - src[(i + pick) % line.length];
  let p = 0, prev = 0; const fb = Math.pow(0.001, 1 / (f * (3.6 - (m - 43) * 0.045))), n = line.length;
  for (let i = 0; i < d.length; i++) {
    const a = line[p], c = line[(p + 1) % n], v = c * (1 - fr) + a * fr; const o = (v * 0.52 + prev * 0.48) * fb; prev = v;
    d[i] = v; line[p] = o; p = (p + 1) % n;
  }
  addPartial(d, 182, 0.09, 0.16); addPartial(d, 311, 0.05, 0.1);
  return finish(b, 0.8, 1.5);
}
function bell(m) {
  const f = mtof(m), b = mk(1, 2.8 * SR), d = b.getChannelData(0);
  [[1, 1, 2.6], [2.003, 0.16, 1.4], [2.756, 0.2, 0.7], [5.404, 0.08, 0.26], [8.9, 0.03, 0.1]].forEach(([r, a, t], i) => addPartial(d, f * r, a, t, i));
  return finish(b, 0.8, 1.6);
}
function drip(seed) { // 물방울: 공기방울 공명이 살짝 위로 휜다
  const R = rng(seed + 5), b = mk(1, 0.42 * SR), d = b.getChannelData(0); let ph = 0, ph2 = 0; const f = mtof(72), at = 0.012 + R() * 0.012;
  for (let i = 0; i < d.length; i++) {
    const t = i / SR; ph += 2 * Math.PI * f * (1 + 0.05 * (1 - Math.exp(-t * 30))) / SR; ph2 += 2 * Math.PI * f * 2.31 * (1 + 0.2 * t * 10) / SR;
    d[i] = Math.sin(ph) * Math.exp(-t * 19) + (t < at ? 0 : 0.28 * Math.sin(ph2) * Math.exp(-(t - at) * 85)) + (R() * 2 - 1) * 0.12 * Math.exp(-t * 900);
  }
  return finish(b, 0.8, 1);
}
function kickBuf(low = 46, click = 0.12) {
  const R = rng(11), b = mk(1, 0.55 * SR), d = b.getChannelData(0); let ph = 0, l = 0;
  for (let i = 0; i < d.length; i++) { const t = i / SR; ph += 2 * Math.PI * (low + 88 * Math.exp(-t * 34)) / SR; l += ((R() * 2 - 1) * Math.exp(-t * 160) - l) * 0.2; d[i] = Math.sin(ph) * Math.exp(-t * 8.5) + l * click * 4; }
  return finish(b, 0.85, 1.5);
}
function noiseHit(dur, dec, lp, hp, seed, body = 0) {
  const R = rng(seed), b = mk(1, dur * SR), d = b.getChannelData(0); let l = 0, h = 0;
  for (let i = 0; i < d.length; i++) { const t = i / SR, w = R() * 2 - 1; l += (w - l) * lp; h += (l - h) * hp; d[i] = (l - h) * Math.exp(-t * dec) + body * Math.sin(2 * Math.PI * 186 * t) * Math.exp(-t * 26); }
  return finish(b, 0.8, 1.2);
}
// 스펙트럼을 종 모양으로 번지게 칠한 뒤 역 FFT 한 번으로 스테레오 패드를 만든다. 이음매 없이 반복된다.
function ifft(re, im) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = 2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = i; k < i + h; k++) { const q = k + h, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr; re[q] = re[k] - xr; im[q] = im[k] - xi; re[k] += xr; im[k] += xi; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } }
  }
}
function padBuf(m, timbre, seed) {
  const N = 1 << 17, re = new Float64Array(N), im = new Float64Array(N), f0 = mtof(m), R = rng(seed);
  for (let h = 1; h < 48; h++) {
    const f = f0 * h; if (f > 9000) break; const A = timbre(h, f); if (A < 1e-4) continue;
    const bw = (Math.pow(2, (h === 1 ? 16 : 24) / 1200) - 1) * f0 * Math.pow(h, 0.86), c = f * N / SR, s = Math.max(0.8, bw * N / SR);
    for (let k = Math.max(1, Math.floor(c - s * 3)); k < c + s * 3; k++) { const x = (k - c) / s, a = A * Math.exp(-x * x) / Math.sqrt(s), p = R() * 6.2832; re[k] += a * Math.cos(p); im[k] += a * Math.sin(p); }
  }
  ifft(re, im); const b = mk(2, N), L = b.getChannelData(0), Q = b.getChannelData(1);
  for (let i = 0; i < N; i++) { L[i] = re[i]; Q[i] = im[i]; }
  let e = 0; for (let i = 0; i < N; i += 3) e += L[i] * L[i]; const g = 0.16 / Math.sqrt(e / (N / 3)); for (let i = 0; i < N; i++) { L[i] *= g; Q[i] *= g; }
  return b;
}
const formant = (f, list) => list.reduce((s, [c, w, a]) => s + a * Math.exp(-Math.pow((f - c) / w, 2)), 0.05);
const TIMBRE = {
  strings: (h, f) => Math.pow(h, -1.35) * (h % 2 ? 1 : 0.8) * Math.exp(-f / 3600),
  choir: (h, f) => Math.pow(h, -0.7) * formant(f, [[420, 260, 1], [900, 240, 0.5], [2500, 420, 0.11]]),
  glass: (h, f) => ({ 1: 1, 2: 0.32, 3: 0.12, 4: 0.16, 6: 0.05, 8: 0.04 })[h] || 0,
};
// 비: 넓은 소음 + 가까운 방울 알갱이. 앞뒤를 겹쳐 반복 지점을 숨긴다.
function rainBuf({ lp, hp, grains, gf, gd, ga, seed, dur = 7, low = 0 }) {
  const n = Math.floor(dur * SR), X = Math.floor(0.6 * SR), b = mk(2, n);
  for (let c = 0; c < 2; c++) {
    const R = rng(seed + c * 77), t = new Float32Array(n + X); let l = 0, l2 = 0, h = 0, r = 0;
    for (let i = 0; i < t.length; i++) { const w = R() * 2 - 1; l += (w - l) * lp; l2 += (l - l2) * Math.min(1, lp * 1.8); h += (l2 - h) * hp; r += (w - r) * 0.012; t[i] = (l2 - h) * 0.5 + r * low; }
    const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = i < X ? t[i] * Math.sqrt(i / X) + t[n + i] * Math.sqrt(1 - i / X) : t[i];
  }
  const R = rng(seed + 999), L = b.getChannelData(0), Q = b.getChannelData(1);
  for (let g = 0; g < grains; g++) {
    const s = Math.floor(R() * n), f = gf[0] * Math.pow(gf[1] / gf[0], R()), a = ga * Math.pow(R(), 2.6), p = R(), len = Math.floor(gd * (0.5 + R()) * SR); let ph = 0;
    for (let i = 0; i < len; i++) { const k = i / len; ph += 2 * Math.PI * f * (1 + k * 0.4) / SR; const v = (Math.sin(ph) * 0.7 + (R() * 2 - 1) * 0.3 * (1 - k)) * a * Math.exp(-k * 5) * Math.min(1, i / 20), j = (s + i) % n; L[j] += v * (1 - p * 0.8); Q[j] += v * (0.2 + p * 0.8); }
  }
  let e = 0; for (let i = 0; i < n; i += 5) e += L[i] * L[i]; const g = 0.1 / Math.sqrt(e / (n / 5)); for (let i = 0; i < n; i++) { L[i] *= g; Q[i] *= g; }
  return b;
}
function thunderBuf() {
  const b = mk(2, 6.5 * SR); for (let c = 0; c < 2; c++) { const R = rng(41 + c), d = b.getChannelData(c); let l = 0, l2 = 0, am = 0, tg = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; if (i % 5200 === 0) tg = R() * R(); am += (tg - am) * 0.0004; l += ((R() * 2 - 1) - l) * (0.012 + 0.03 * Math.exp(-t * 2.4)); l2 += (l - l2) * 0.04; d[i] = l2 * (Math.exp(-t * 0.75) * (0.35 + am * 1.8)) * Math.min(1, t * 5); } }
  return finish(b, 0.8, 30, 0.35);
}
function birdBuf(seed) {
  const R = rng(seed), b = mk(1, 1.3 * SR), d = b.getChannelData(0); let ph = 0; const k = 3 + Math.floor(R() * 3), f0 = 2500 + R() * 1100;
  for (let i = 0; i < d.length; i++) { const t = i / SR, u = t / 0.16, n = Math.floor(u), q = u - n; if (n >= k) break; const f = f0 * (1 + 0.22 * Math.sin(q * 5 + n * 1.7)) * (1 - n * 0.04); ph += 2 * Math.PI * f / SR; d[i] = Math.sin(ph) * Math.pow(Math.sin(Math.PI * Math.min(1, q * 1.5)), 2) * (q < 0.66 ? 1 : 0); }
  return finish(b, 0.6, 2);
}
function impulse(sec, damp, seed) { // 잔향: 초기 반사 몇 개 + 높은 소리부터 먼저 스러지는 꼬리
  const n = Math.floor(sec * SR), b = mk(2, n);
  for (let c = 0; c < 2; c++) {
    const R = rng(seed + c * 31), d = b.getChannelData(c); let l = 0, h = 0; const pre = 0.018 * SR;
    for (let i = 0; i < n; i++) { const t = i / n, a = 0.62 * Math.pow(1 - t, damp) + 0.03; l += ((R() * 2 - 1) - l) * a; h += (l - h) * 0.012; const on = i < pre ? 0 : Math.min(1, (i - pre) / (0.03 * SR)); d[i] = (l - h) * Math.exp(-6.2 * t) * on * Math.pow(1 - t, 0.5); }
    for (let k = 0; k < 9; k++) d[Math.floor((0.011 + k * 0.0083 + R() * 0.006) * SR)] += (R() > 0.5 ? 1 : -1) * 0.22 * Math.exp(-k * 0.28);
  }
  let e = 0; const L = b.getChannelData(0); for (let i = 0; i < n; i++) e += L[i] * L[i]; const g = 1 / Math.sqrt(e); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] *= g; }
  return b;
}

let KIT = null, building = null;
export function prepareKit() {
  return building ||= (async () => {
    const k = { piano: {}, ep: {}, pluck: {}, bell: {}, pad: { strings: {}, choir: {}, glass: {} }, drip: [], bird: [], rain: {} };
    for (let m = 33; m <= 93; m += 5) { k.piano[m] = feltPiano(m); await idle(); }
    for (let m = 38; m <= 86; m += 6) { k.ep[m] = epiano(m); await idle(); }
    for (let m = 43; m <= 79; m += 6) k.pluck[m] = pluck(m); await idle();
    for (let m = 64; m <= 96; m += 8) k.bell[m] = bell(m);
    for (let i = 0; i < 4; i++) { k.drip.push(drip(i)); k.bird.push(birdBuf(i + 3)); } await idle();
    let s = 1; for (const t of ['strings', 'choir', 'glass']) for (const m of [43, 55, 67]) { k.pad[t][m] = padBuf(m, TIMBRE[t], s++); await idle(); }
    k.kick = kickBuf(47, 0.1); k.thud = kickBuf(39, 0.35); k.drum = kickBuf(62, 0.5);
    k.brush = noiseHit(0.34, 15, 0.5, 0.09, 21, 0.1); k.hat = noiseHit(0.09, 62, 0.95, 0.55, 22); k.rim = noiseHit(0.06, 90, 0.4, 0.2, 23, 0.55); k.clack = noiseHit(0.16, 34, 0.16, 0.02, 24, 0.3); await idle();
    const rains = {
      shower: { lp: 0.62, hp: 0.05, grains: 2600, gf: [900, 5200], gd: 0.012, ga: 0.5, seed: 301, low: 0.7 },
      drizzle: { lp: 0.34, hp: 0.06, grains: 380, gf: [1800, 6000], gd: 0.01, ga: 0.34, seed: 302 },
      train: { lp: 0.1, hp: 0.004, grains: 620, gf: [1400, 5200], gd: 0.009, ga: 0.22, seed: 303, low: 3.4 },
      eaves: { lp: 0.3, hp: 0.05, grains: 260, gf: [700, 2600], gd: 0.03, ga: 0.55, seed: 304 },
      umbrella: { lp: 0.24, hp: 0.05, grains: 1500, gf: [330, 1250], gd: 0.022, ga: 0.95, seed: 305 },
      dawn: { lp: 0.09, hp: 0.02, grains: 26, gf: [900, 2600], gd: 0.03, ga: 0.5, seed: 306 },
    };
    for (const n in rains) { k.rain[n] = rainBuf(rains[n]); await idle(); }
    k.thunder = thunderBuf(); k.irRoom = impulse(1.7, 1.5, 61); await idle(); k.irHall = impulse(4.2, 1.1, 71);
    return KIT = k;
  })();
}

/* ---------- 곡 ---------- */
// 코드 = [베이스, [윗소리…]]
export const TRACKS = [
  { id: 'shower', title: '소나기', bpm: 74, beats: 4, bars: 36, rain: 'shower', rainGain: 0.62, ir: 'irRoom', wet: 0.5, compose: tShower },
  { id: 'drizzle', title: '가랑비', bpm: 84, beats: 3, bars: 48, rain: 'drizzle', rainGain: 0.3, ir: 'irHall', wet: 0.62, compose: tDrizzle },
  { id: 'train', title: '당산철교', bpm: 100, beats: 4, bars: 44, rain: 'train', rainGain: 0.5, ir: 'irRoom', wet: 0.42, compose: tTrain },
  { id: 'eaves', title: '낙숫물', bpm: 56, beats: 4, bars: 26, rain: 'eaves', rainGain: 0.34, ir: 'irHall', wet: 0.6, compose: tEaves },
  { id: 'umbrella', title: '우산 속', bpm: 68, beats: 4, bars: 32, rain: 'umbrella', rainGain: 0.6, ir: 'irRoom', wet: 0.36, compose: tUmbrella },
  { id: 'dawn', title: '갠 새벽', bpm: 52, beats: 4, bars: 24, rain: 'dawn', rainGain: 0.2, ir: 'irHall', wet: 0.75, compose: tDawn },
];
TRACKS.forEach(t => { t.barLen = t.beats * 60 / t.bpm; t.dur = t.barLen * t.bars; });
const pick = (r, a) => a[Math.floor(r() * a.length)];

// 두 마디짜리 동기를 한 번 만들고, 되풀이할 때마다 화음에 맞춰 조금씩 바꾼다
function motif(seed, n, slots) { const r = rng(seed), out = []; let c = 2; const at = slots.slice().sort(() => r() - 0.5).slice(0, n).sort((a, b) => a - b); for (const s of at) { c += pick(r, [-2, -1, -1, 1, 1, 2]); c = Math.max(0, Math.min(6, c)); out.push([s, c, 0.55 + r() * 0.35]); } return out; }
const near = (m, scale) => { let best = 60, d = 99; for (let k = m - 6; k <= m + 6; k++) if (scale.includes(((k % 12) + 12) % 12) && Math.abs(k - m) < d) { d = Math.abs(k - m); best = k; } return best; };

function tShower(s, i, r) {
  const ch = [[38, [53, 57, 60, 64]], [34, [50, 53, 57, 60]], [31, [53, 58, 62, 69]], [33, i % 8 === 7 ? [49, 55, 58, 64] : [50, 55, 57, 64]]][i % 4], sc = [2, 4, 5, 7, 9, 10, 0];
  const full = i >= 4 && i < 32 && !(i >= 20 && i < 24), dense = (i >= 12 && i < 20) || (i >= 24 && i < 32), sw = b => b + ((b * 4) % 2 ? 0.035 : 0);
  if (i % 2 === 0) s.pad('strings', [ch[0] + 12, ...ch[1].slice(0, 3)], 0, 4.2, 0.5, 1100); else s.pad('strings', [ch[0] + 12, ...ch[1].slice(0, 3)], 0, 4.2, 0.42, 1400);
  s.bass(ch[0] < 34 ? ch[0] + 12 : ch[0], 0, 1.6, 0.8); if (full) { s.bass((ch[0] < 34 ? ch[0] + 12 : ch[0]) + (r() < 0.3 ? 7 : 0), 2.5, 1.2, 0.55); }
  ch[1].forEach((m, k) => s.piano(m, 0.02 + k * 0.035, 0.42 - k * 0.03 + r() * 0.06)); if (r() < 0.7) s.piano(pick(r, ch[1]), sw(2.75), 0.28);
  if (full) {
    s.kick(0, 0.9); s.kick(sw(1.75), 0.45); s.kick(2.5, 0.75); if (i % 4 === 3) s.kick(sw(3.75), 0.4);
    s.brush(1, 0.5); s.brush(3, 0.56); if (r() < 0.35) s.brush(sw(3.75), 0.16);
    for (let b = 0; b < 4; b += 0.5) s.hat(sw(b), (b % 1 ? 0.2 : 0.11) + r() * 0.06); if (dense) for (let b = 0.25; b < 4; b += 0.5) if (r() < 0.4) s.hat(sw(b), 0.06);
  }
  motif(17 + (Math.floor(i / 2) % 4 === 3 ? 5 : 0), 6, [0.5, 1, 1.5, 2.25, 3, 3.5, 4.5, 5, 6, 6.5, 7]).forEach(([b, c, v]) => { const bar = i % 2; if (b >= bar * 4 && b < bar * 4 + 4 && (i > 1)) s.piano(near(69 + c * 2.4, sc), sw(b - bar * 4), v * 0.72); });
  if (dense && i % 2 === 1) { let m = 93; const n = 7 + Math.floor(r() * 5), st = 4 - n / 6; for (let k = 0; k < n; k++) { s.piano(near(m, [2, 5, 7, 9, 0]), st + k / 6, 0.2 + 0.3 * k / n); m -= 2 + r() * 2; } } // 쏟아지는 하행
  if (i % 12 === 3) s.thunder(3, 0.7);
}
function tDrizzle(s, i, r) {
  const ch = [[41, [57, 60, 64, 67]], [40, [55, 60, 64]], [38, [53, 57, 60, 64]], [45, [55, 60, 64]], [34, [53, 57, 62]], [33, [53, 60, 65]], [43, [53, 58, 62, 69]], [36, i % 16 === 15 ? [52, 58, 62, 67] : [53, 58, 62, 67]]][i % 8], sc = [5, 7, 9, 10, 0, 2, 4];
  const inn = i < 8, late = i >= 40;
  if (i % 2 === 0) s.pad('glass', [ch[1][0], ch[1][ch[1].length - 1]], 0, 6.3, inn ? 0.42 : 0.5, 2400);
  if (i % 8 >= 4 && !inn) s.pad('choir', [ch[1][1]], 0, 3.2, 0.26, 1300);
  s.piano(ch[0], 0, 0.5); if (!late || r() < 0.5) { ch[1].slice(0, 2).forEach((m, k) => s.piano(m, 1 + k * 0.03 + r() * 0.02, 0.3)); s.piano(ch[1][ch[1].length - 1], 2 + r() * 0.03, 0.27); }
  const ph = Math.floor(i / 4) % 4; if (i >= 4) motif([5, 5, 23, 5][ph], 5, [0, 1.5, 2, 3, 4.5, 5, 6, 7.5, 8, 9]).forEach(([b, c, v]) => { const bar = i % 4; if (b >= bar * 3 && b < bar * 3 + 3) s.piano(near(74 + c * 2.1 - (ph === 2 ? 5 : 0), sc), b - bar * 3, v * 0.7, 0.3); });
  if (i > 12 && r() < 0.45) s.bell(near(86 + r() * 8, [5, 7, 9, 0, 2]), pick(r, [0.5, 1.5, 2.5]), 0.16 + r() * 0.1);
  if (r() < 0.6) s.drip(near(76 + r() * 14, [5, 7, 9, 0, 2]), r() * 3, 0.16 + r() * 0.14, Math.floor(r() * 9));
}
function tTrain(s, i, r) {
  const c4 = Math.floor(i / 2) % 4, ch = [[40, [55, 59, 62, 66, 71]], [36, [55, 59, 64, 67, 71]], [43, [57, 59, 62, 67, 74]], [38, [57, 62, 64, 67, 69]]][c4], open = Math.min(1, i / 18) * (i > 38 ? Math.max(0.25, (44 - i) / 6) : 1);
  if (i === 0) [71, 74, 79, 78].forEach((m, k) => s.bell(m + 0, 0.5 + k * 0.5, 0.34));
  for (const b of [0, 2]) { s.kick(b, b ? 0.6 : 0.78, 'thud'); s.clack(b, 0.4); s.kick(b + 0.27, 0.42, 'thud'); s.clack(b + 0.27, 0.3); }
  if (i % 2 === 0) s.pad('strings', [ch[0] + 12, ch[1][0], ch[1][2], ch[1][3]], 0, 8.3, 0.44 + open * 0.14, 700 + open * 1700);
  if (i >= 4) for (let b = 0; b < 4; b += 0.5) s.bass(ch[0], b, 0.4, (b % 2 ? 0.34 : 0.5));
  const pat = [0, 2, 4, 1, 3, 2, 4, 3]; if (i >= 2) for (let k = 0; k < 16; k++) { const acc = [1, 0, 0, 1, 0, 0, 1, 0][k % 8]; if (!acc && r() > 0.42 + open * 0.55) continue; s.ep(ch[1][pat[(k + (i % 2) * 3) % 8]] + (k % 8 === 6 && open > 0.6 ? 12 : 0), k / 4, 0.17 + acc * 0.2 + open * 0.06, ((k % 4) - 1.5) * 0.36); }
  if (i >= 12 && i < 40) motif(31 + (Math.floor(i / 4) % 2) * 9, 6, [0, 1.5, 3, 4, 6, 7.5, 8, 10, 11.5, 13]).forEach(([b, c, v]) => { const bar = i % 4; if (b >= bar * 4 && b < bar * 4 + 4) s.piano(near(71 + c * 2.3, [4, 6, 7, 9, 11, 2]), b - bar * 4, v * 0.8, 0.2); });
  if (open > 0.5) for (let b = 0.5; b < 4; b++) s.hat(b, 0.12 + r() * 0.05);
}
function tEaves(s, i, r) {
  const sc = [7, 9, 0, 2, 4], root = [43, 43, 48, 43, 45, 43, 38, 43][i % 8];
  if (i % 2 === 0) s.pad('choir', [root + 12, root + 19], 0, 8.6, 0.36, 900); if (i % 4 === 2) s.pad('glass', [67, 74], 0, 8.4, 0.24, 2600);
  if (i % 2 === 0) s.kick(0, 0.55, 'drum'); if (i % 4 === 3) { s.kick(2.5, 0.34, 'drum'); s.kick(3.25, 0.24, 'drum'); }
  s.bass(root, 0, 3.2, 0.42);
  // 처마 끝 물길마다 떨어지는 박이 다르다: 5·7·8·11 (16분음표)
  [[5, 79, 1], [7, 74, 3], [8, 84, 5], [11, 69, 7]].forEach(([p, m, x], k) => { if (i < k * 2) return; for (let q = 0; q < 16; q++) if ((i * 16 + q) % p === 0) s.drip(m + (r() < 0.12 ? [5, 3, 5, 7][k] - (k === 1 ? 0 : 0) : 0), q / 4, 0.26 + r() * 0.14, x); });
  if (i >= 1) { const ph = Math.floor(i / 2) % 4, bar = i % 2; motif([44, 44, 58, 71][ph], 6, [0, 0.75, 1.5, 2, 3, 4, 4.5, 5.5, 6, 7]).forEach(([b, c, v]) => { if (b < bar * 4 || b >= bar * 4 + 4) return; const m = near(60 + c * 2.6, sc); s.pluck(m, b - bar * 4, v * 0.75, r() < 0.4 ? -2 : 0); if (r() < 0.2) s.pluck(near(m - 9, sc), b - bar * 4 + 0.06, v * 0.35, 0); }); }
}
function tUmbrella(s, i, r) {
  const ch = [[39, [54, 58, 61, 65]], [32, [54, 58, 60, 65]], [37, [53, 56, 60, 63]], [34, i % 8 === 7 ? [50, 56, 60, 61] : [53, 56, 60, 61]]][i % 4], sc = [1, 3, 5, 8, 10], full = i >= 4 && i < 28, sw = b => b + ((b * 4) % 2 ? 0.05 : 0);
  ch[1].forEach((m, k) => s.ep(m, k * 0.022, 0.36 + r() * 0.04, (k - 1.5) * 0.2)); if (r() < 0.8) ch[1].slice(1).forEach((m, k) => s.ep(m, sw(2.75) + k * 0.015, 0.2, (k - 1) * 0.2));
  s.pad('choir', [ch[1][0], ch[1][2]], 0, 4.3, 0.2, 800);
  const b0 = ch[0] < 34 ? ch[0] + 12 : ch[0]; s.bass(b0, 0, 1.7, 0.85); s.bass(b0 + (r() < 0.5 ? 0 : 7), sw(2.75), 0.9, 0.5);
  if (full) { s.kick(0, 0.82); s.kick(sw(2.25), 0.6); if (r() < 0.4) s.kick(sw(3.75), 0.35); s.rim(1, 0.34); s.rim(3, 0.38); s.brush(3, 0.16); }
  for (let b = 0; b < 4; b += 0.25) if (r() < (b % 1 === 0.5 ? 0.85 : 0.32)) s.tap(sw(b), 0.1 + r() * 0.13);
  if (i >= 2) { const ph = Math.floor(i / 2) % 4; motif([8, 8, 29, 12][ph], 5, [0.5, 1, 1.75, 2.5, 3.25, 4.5, 5.25, 6, 6.75]).forEach(([b, c, v]) => { const bar = i % 2; if (b >= bar * 4 && b < bar * 4 + 4) s.piano(near(70 + c * 2.5, sc), sw(b - bar * 4), v * 0.66, 0.25); }); }
}
function tDawn(s, i, r) {
  const ch = [[45, [61, 64, 68, 71]], [44, [59, 64, 66, 71]], [42, [57, 61, 64, 71]], [38, [57, 61, 64, 68]]][Math.floor(i / 1) % 4], sc = [9, 11, 1, 4, 6], up = Math.min(1, i / 10);
  s.pad('strings', [ch[0], ch[1][0], ch[1][2]], 0, 4.7, 0.3 + up * 0.16, 700 + up * 1500); s.pad('choir', [ch[1][1], ch[1][3]], 0.4, 4.4, 0.26 + up * 0.12, 1700);
  s.bass(ch[0] > 43 ? ch[0] - 12 : ch[0], 0, 3.6, 0.5); s.piano(ch[0], 0, 0.44); s.piano(ch[0] + 7 > 50 ? ch[0] + 7 : ch[0] + 12, 0.5, 0.28);
  ch[1].forEach((m, k) => s.piano(m, 1 + k * 0.5 + r() * 0.03, 0.3 - k * 0.02));
  if (i >= 2) motif([3, 3, 19][Math.floor(i / 2) % 3], 5, [0, 1, 2, 2.5, 3.5, 4, 5, 6, 7]).forEach(([b, c, v]) => { const bar = i % 2; if (b >= bar * 4 && b < bar * 4 + 4) { const m = near(76 + c * 2.4, sc); s.bell(m, b - bar * 4, v * 0.42); if (i > 8) s.piano(m - 12, b - bar * 4 + 0.02, v * 0.42, 0.3); } });
  if (i > 0 && r() < 0.6) s.bird(r() * 3.4, 0.05 + r() * 0.05); if (r() < 0.5) s.drip(near(80 + r() * 9, sc), r() * 4, 0.16, Math.floor(r() * 9));
}

/* ---------- 엔진 ---------- */
export const kitReady = () => !!KIT;
export class Player {
  constructor(ctx, onEvent) {
    this.ctx = ctx; this.onEvent = onEvent || (() => { }); this.vol = 0.8; this.wetness = 0.55; this.track = null; this.queue = [];
    const g = v => { const n = ctx.createGain(); n.gain.value = v; return n; };
    this.master = g(0.8); this.mix = g(0.9); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 32;
    const eq = (type, f, db) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.gain.value = db; n.Q.value = 0.6; return n; }, lo = eq('lowshelf', 170, -3.5), md = eq('peaking', 1500, 2.5), hi = eq('highshelf', 3800, 2);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -13; comp.knee.value = 10; comp.ratio.value = 8; comp.attack.value = 0.004; comp.release.value = 0.22;
    const clip = ctx.createWaveShaper(), cv = new Float32Array(4097); for (let i = 0; i < cv.length; i++) { const x = (i / 2048 - 1) * 1.2, a = Math.abs(x); cv[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.32 * Math.tanh((a - 0.6) / 0.32)); } clip.curve = cv;
    const trim = g(1 / 1.2); this.an = ctx.createAnalyser(); this.an.fftSize = 512;
    this.mix.connect(hp).connect(lo).connect(md).connect(hi).connect(comp).connect(trim).connect(clip).connect(this.master).connect(ctx.destination); clip.connect(this.an);
    this.rainBus = g(0); this.rainBus.connect(this.mix);
  }
  setVolume(v) { this.vol = v; this.master.gain.setTargetAtTime(v * v * 1.1, this.ctx.currentTime, 0.04); }
  setRain(v) { this.wetness = v; if (this.cur) this.rainBus.gain.setTargetAtTime(this.rainLevel(), this.ctx.currentTime, 0.25); }
  rainLevel() { return this.cur.t.rainGain * (0.06 + Math.pow(this.wetness, 1.4) * 2.1); }
  start(idx, bar = 0, when = this.ctx.currentTime + 0.06, fade = 0.9) {
    this.stop(fade); const c = this.ctx, t = TRACKS[idx], bus = c.createGain(); bus.gain.setValueAtTime(0.0001, when); bus.gain.linearRampToValueAtTime(1, when + 0.05); bus.connect(this.mix);
    const conv = c.createConvolver(); conv.normalize = false; conv.buffer = KIT[t.ir]; const wet = c.createGain(); wet.gain.value = t.wet * 0.5; conv.connect(wet).connect(bus);
    const del = c.createDelay(2), fb = c.createGain(), dl = c.createBiquadFilter(), dp = c.createStereoPanner(); del.delayTime.value = 60 / t.bpm * 0.75; fb.gain.value = 0.36; dl.type = 'lowpass'; dl.frequency.value = 1900; dp.pan.value = 0.35; del.connect(dl).connect(fb).connect(del); dl.connect(dp).connect(bus); dl.connect(conv);
    const wow = c.createOscillator(), wg = c.createGain(); wow.frequency.value = 0.41; wg.gain.value = 5; wow.connect(wg); wow.start(when);
    const rs = c.createBufferSource(); rs.buffer = KIT.rain[t.rain]; rs.loop = true; const rg = c.createGain(); rg.gain.setValueAtTime(0, when); rg.gain.linearRampToValueAtTime(1, when + 1.1); rs.connect(rg).connect(this.rainBus); rs.start(when, 1.3);
    this.cur = { idx, t, bar, t0: when - bar * t.barLen, bus, conv, del, wg, wow, rs, rg }; this.track = idx;
    this.rainBus.gain.setTargetAtTime(this.rainLevel(), when, 0.3);
  }
  stop(fade = 0.9) {
    const o = this.cur; if (!o) return; const n = this.ctx.currentTime; o.bus.gain.cancelScheduledValues(n); o.bus.gain.setTargetAtTime(0, n, fade / 4); o.rg.gain.cancelScheduledValues(n); o.rg.gain.setTargetAtTime(0, n, fade / 3);
    o.rs.stop(n + fade * 2); o.wow.stop(n + fade * 2); this.queue.length = 0; this.cur = null; setTimeout(() => { try { o.bus.disconnect(); o.rg.disconnect(); } catch { } }, fade * 2000 + 200);
  }
  get position() { const c = this.cur; return c ? Math.max(0, this.ctx.currentTime - c.t0) : 0; }
  // ahead 초 앞까지 마디 단위로 예약
  pump(ahead = 0.7) {
    const c = this.cur; if (!c) return; const now = this.ctx.currentTime;
    while (this.cur === c && c.bar < c.t.bars && c.t0 + c.bar * c.t.barLen < now + ahead) { this.scheduleBar(c, c.bar); c.bar++; }
    while (this.queue.length && this.queue[0].t <= now + 0.01) { const e = this.queue.shift(); if (now - e.t < 0.25) this.onEvent(e); }
    if (c.bar >= c.t.bars && now > c.t0 + c.t.dur + 1.2) this.onEvent({ type: 'end' });
  }
  scheduleBar(c, i) {
    const ctx = this.ctx, bt = 60 / c.t.bpm, T = c.t0 + i * c.t.barLen, r = rng(c.idx * 1000 + i * 13 + 7), q = this.queue, ev = (type, t, o) => q.push({ type, t, ...o });
    const at = b => Math.max(ctx.currentTime, T + b * bt), hum = () => (r() - 0.5) * 0.012;
    const nearest = (set, m) => { let b = null; for (const k in set) if (b === null || Math.abs(k - m) < Math.abs(b - m)) b = +k; return b; };
    const shot = (buf, t, { rate = 1, g = 1, pan = 0, lp = 0, rev = 0.4, del = 0, dur = 0, wow = 0, bend = 0 }) => {
      const s = ctx.createBufferSource(), a = ctx.createGain(); s.buffer = buf; s.playbackRate.setValueAtTime(rate * (bend ? Math.pow(2, bend / 12) : 1), t); if (bend) s.playbackRate.exponentialRampToValueAtTime(rate, t + 0.09); a.gain.setValueAtTime(g, t);
      if (wow) c.wg.connect(s.detune); let n = s; if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.3; n = n.connect(f); } n = n.connect(a); if (pan) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); n = n.connect(p); }
      n.connect(c.bus); if (rev) { const v = ctx.createGain(); v.gain.value = rev; n.connect(v).connect(c.conv); } if (del) { const v = ctx.createGain(); v.gain.value = del; n.connect(v).connect(c.del); }
      if (dur) { a.gain.setValueAtTime(g, t + dur); a.gain.setTargetAtTime(0, t + dur, 0.09); s.stop(t + dur + 0.6); } s.start(t);
    };
    const tone = (set, m) => { const b = nearest(set, m); return [set[b], Math.pow(2, (m - b) / 12)]; };
    const spread = m => (m - 64) / 44;
    c.t.compose({
      piano: (m, b, v, del = 0.12) => { const [bf, k] = tone(KIT.piano, m), t = at(b) + hum() + 0.006; shot(bf, t, { rate: k, g: Math.pow(v, 1.3) * 0.76, pan: spread(m), lp: 680 + v * 4800 + (m - 40) * 22, rev: 0.5, del, wow: 1 }); ev('note', t, { m, v }); },
      ep: (m, b, v, pan = 0) => { const [bf, k] = tone(KIT.ep, m), t = at(b) + hum() + 0.006; shot(bf, t, { rate: k, g: v * 0.64, pan, lp: 1100 + v * 5000, rev: 0.34, del: 0.1, wow: 1 }); ev('note', t, { m, v: v * 0.8 }); },
      pluck: (m, b, v, bend) => { const [bf, k] = tone(KIT.pluck, m), t = at(b) + hum() + 0.006; shot(bf, t, { rate: k, g: Math.pow(v, 1.2) * 0.62, pan: spread(m) * 0.8, lp: 1200 + v * 5200, rev: 0.55, del: 0.1, bend }); ev('note', t, { m, v }); },
      bell: (m, b, v) => { const [bf, k] = tone(KIT.bell, m), t = at(b) + hum() + 0.006; shot(bf, t, { rate: k, g: v * 0.42, pan: spread(m) * 0.7, rev: 0.8, del: 0.3 }); ev('note', t, { m, v }); },
      drip: (m, b, v, x) => { const t = at(b) + hum() + 0.006; shot(KIT.drip[x % 4], t, { rate: Math.pow(2, (m - 72) / 12), g: v * 0.55, pan: (x / 8 - 0.5) * 1.4, rev: 0.8, del: 0.16 }); ev('drip', t, { m, v, x }); },
      bird: (b, v) => shot(pick(r, KIT.bird), at(b), { g: v * 0.6, pan: r() * 1.6 - 0.8, rev: 1.1, rate: 0.9 + r() * 0.3 }),
      kick: (b, v, kind = 'kick') => { const t = at(b); shot(KIT[kind], t, { g: v * 0.66, rev: kind === 'drum' ? 0.5 : 0.05 }); ev('kick', t, { v }); },
      brush: (b, v) => { const t = at(b) + 0.008; shot(KIT.brush, t, { g: v * 0.34, pan: 0.1, rev: 0.4, lp: 5200 }); ev('snare', t, { v }); },
      rim: (b, v) => { const t = at(b) + 0.01; shot(KIT.rim, t, { g: v * 0.4, pan: -0.2, rev: 0.5 }); ev('snare', t, { v }); },
      hat: (b, v) => shot(KIT.hat, at(b) + hum(), { g: v * 0.4, pan: 0.28, rev: 0.1, lp: 8200 }),
      tap: (b, v) => { const t = at(b) + hum() + 0.006; shot(KIT.rain.umbrella ? KIT.clack : KIT.hat, t, { g: v * 0.7, rate: 1.5 + r(), pan: r() * 1.4 - 0.7, rev: 0.2 }); ev('tap', t, { v }); },
      clack: (b, v) => shot(KIT.clack, at(b), { g: v * 0.42, pan: b > 1 ? 0.3 : -0.3, rev: 0.3 }),
      thunder: (b, v) => { const t = at(b); shot(KIT.thunder, t + 0.45, { g: v * 0.6, rev: 0.4 }); ev('thunder', t, { v }); },
      bass: (m, b, len, v) => { const t = at(b), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain(); o.frequency.value = mtof(m); o2.type = 'triangle'; o2.frequency.value = mtof(m) * 2; g2.gain.value = 0.13; o.connect(g); o2.connect(g2).connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.2, t + 0.03); g.gain.setTargetAtTime(v * 0.135, t + 0.04, 0.3); g.gain.setTargetAtTime(0, t + len * bt, 0.12); g.connect(c.bus); for (const x of [o, o2]) { x.start(t); x.stop(t + len * bt + 1); } },
      pad: (kind, notes, b, len, v, cut) => { // 길게 겹치는 화음
        const t = at(b), D = len * bt, f = ctx.createBiquadFilter(), g = ctx.createGain(), rv = ctx.createGain(); f.type = 'lowpass'; f.Q.value = 0.4; f.frequency.setValueAtTime(cut * 0.55, t); f.frequency.linearRampToValueAtTime(cut, t + D * 0.45); f.frequency.linearRampToValueAtTime(cut * 0.6, t + D);
        const A = Math.min(1.5, D * 0.35), lv = v * 0.62 / Math.sqrt(notes.length); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + A); g.gain.setValueAtTime(lv, t + D - 0.5); g.gain.setTargetAtTime(0, t + D - 0.5, 0.45); f.connect(g).connect(c.bus); rv.gain.value = 0.55; g.connect(rv).connect(c.conv);
        notes.forEach(m => { const [bf, k] = tone(KIT.pad[kind], m), s = ctx.createBufferSource(); s.buffer = bf; s.loop = true; s.playbackRate.value = k; c.wg.connect(s.detune); s.connect(f); s.start(t, r() * 2.5); s.stop(t + D + 2); }); ev('chord', t, { v, m: notes[0] });
      },
    }, i, r);
    q.sort((a, b) => a.t - b.t);
  }
}
// 검증용: 실시간과 같은 경로를 오프라인으로 렌더해 숫자를 낸다
export async function renderTest(idx, fromBar = 0, sec = 10, wetness = 0.55) {
  await prepareKit(); const ctx = new OfflineAudioContext(2, SR * sec, SR), p = new Player(ctx); p.master.gain.value = 1; p.wetness = wetness;
  p.start(idx, fromBar, 0); const c = p.cur; for (let i = fromBar; i < c.t.bars && (i - fromBar) * c.t.barLen < sec; i++) p.scheduleBar(c, i);
  const b = await ctx.startRendering(), L = b.getChannelData(0), R = b.getChannelData(1); let pk = 0, e = 0, d1 = 0, z = 0, nan = 0, cor = 0, er = 0; const seg = []; let se = 0;
  for (let i = 0; i < L.length; i++) { const x = L[i]; if (x !== x) nan++; pk = Math.max(pk, Math.abs(x), Math.abs(R[i])); e += x * x; er += R[i] * R[i]; cor += x * R[i]; if (i) { const d = x - L[i - 1]; d1 += d * d; } se += x * x; if (i % SR === SR - 1) { seg.push(+(10 * Math.log10(se / SR)).toFixed(0)); se = 0; } }
  return { t: TRACKS[idx].title, bar: fromBar, peak: +pk.toFixed(3), rmsDb: +(10 * Math.log10(e / L.length)).toFixed(1), brightHz: Math.round(Math.sqrt(d1 / e) * SR / 6.2832), corr: +(cor / Math.sqrt(e * er)).toFixed(2), nan, perSecDb: seg.join(' ') };
}
