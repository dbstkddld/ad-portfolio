import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BG_V, BG_F, POST_F } from './water.js';
import { makeCreatures, FLOOR } from './creatures.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
const MAX = 10935;

/* ───── 바다의 값 ───── */
const table = rows => m => { if (m <= rows[0][0]) return rows[0][1]; for (let i = 1; i < rows.length; i++) if (m <= rows[i][0]) { const [a, p] = rows[i - 1], [b, q] = rows[i], t = (m - a) / (b - a); return Array.isArray(p) ? p.map((v, k) => mix(v, q[k], t)) : mix(p, q, t); } return rows.at(-1)[1]; };
const tempAt = table([[0, 28.6], [60, 28], [120, 25], [200, 18.5], [300, 12], [400, 8.6], [500, 7], [700, 5.4], [1000, 4.2], [1500, 2.9], [2000, 2.2], [3000, 1.65], [4500, 1.46], [6000, 1.6], [8000, 1.95], [10935, 2.48]]);
const atmAt = m => 1 + 1.0055 * m * (1 + 2.3e-6 * m) * .0986923;
//            위쪽 물빛              정면                 아래쪽             햇살  안개
const waterAt = table([
  [0, [.20, .62, .62, .030, .26, .31, .004, .085, .135, 1, .070]], [12, [.16, .56, .58, .022, .235, .30, .003, .070, .125, 1, .066]],
  [60, [.055, .40, .50, .008, .150, .245, .001, .040, .095, .85, .060]], [150, [.012, .22, .37, .002, .075, .165, .0004, .020, .060, .5, .056]],
  [200, [.006, .165, .31, .001, .052, .13, .0002, .013, .045, .3, .055]], [400, [.002, .085, .19, .0004, .024, .072, 0, .0055, .021, .06, .052]],
  [650, [.0006, .036, .095, .0001, .009, .033, 0, .002, .009, 0, .050]], [880, [.0008, .066, .142, .0001, .020, .056, 0, .003, .012, 0, .034]],
  [1000, [0, .008, .026, 0, .002, .008, 0, .0002, .001, 0, .040]], [1250, [0, .0004, .0012, 0, .0002, .0006, 0, 0, 0, 0, .05]], [MAX, [0, .0002, .0006, 0, .0001, .0003, 0, 0, 0, 0, .05]]]);
const lampBy = table([[-300, 0], [-29, 0], [-36, .75], [-42, 1], [-46, .5], [-48.5, .06], [-57, .04], [-60.5, .15], [-61.2, 1.15], [-63.5, 1], [-65.5, .10], [-73, .13], [-75, .55], [-78.5, .8], [-80.2, 0], [-97, 0], [-99, 1.0], [-132, 1.15], [-137.5, .8], [-141, .62]].reverse().map(([a, b]) => [-a, b]).sort((a, b) => a[0] - b[0]));
const pitchBy = table([[-2, 1.5], [0, 2], [.4, 3], [2.2, 24], [4.5, 27], [8, 12], [13, 3], [25, 4], [33, 2], [42, 0], [47, 7], [52, 13], [58, 4], [61, 0], [100, 0], [116, 3], [130, 0], [136, -5], [139.4, -11]]);
const zoneAt = m => m < 200 ? 0 : m < 1000 ? 1 : m < 4000 ? 2 : m < 6000 ? 3 : 4;

/* ───── 스크롤 → 수심 ───── */
let vh = innerHeight, vw = innerWidth, keys = [], beats = [], veils = [], maxS = 1;
const small = () => vw / vh < .82;
function top(el) { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; }
function measure() {
  vh = innerHeight; vw = innerWidth; maxS = Math.max(1, root.scrollHeight - vh); const f = small() ? .72 : .5; keys = [];
  for (const el of $$('[data-keys]')) { const t = top(el), h = el.offsetHeight - vh; for (const [p, m, y] of JSON.parse(el.dataset.keys)) keys.push([t + h * p, m, y]); }
  for (const el of $$('[data-m]')) keys.push([top(el) + el.offsetHeight / 2 - vh * f, +el.dataset.m, +el.dataset.y]);
  keys.sort((a, b) => a[0] - b[0]);
  // 단조 3차 보간(속도가 끊기지 않게)
  const n = keys.length; for (const c of [1, 2]) { const d = []; for (let i = 0; i < n - 1; i++)d.push((keys[i + 1][c] - keys[i][c]) / Math.max(1, keys[i + 1][0] - keys[i][0])); for (let i = 0; i < n; i++) { const a = d[i - 1], b = d[i]; keys[i][c + 2] = a === undefined ? b : b === undefined ? a : a * b <= 0 ? 0 : 2 * a * b / (a + b); } }
  veils = $$('.zone,.beat').map(el => ({ el, t: top(el), h: el.offsetHeight, on: false })); beats = $$('[data-fx]').map(el => ({ el, fx: el.dataset.fx, t: top(el), h: el.offsetHeight, l: el.getBoundingClientRect().left, w: el.offsetWidth, s: el._s || (el._s = {}) }));
}
function at(s) {
  let i = 0; while (i < keys.length - 2 && s > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], h = Math.max(1, b[0] - a[0]), t = clamp((s - a[0]) / h), t2 = t * t, t3 = t2 * t;
  const f = c => (2 * t3 - 3 * t2 + 1) * a[c] + (t3 - 2 * t2 + t) * h * a[c + 2] + (3 * t2 - 2 * t3) * b[c] + (t3 - t2) * h * b[c + 2]; return { m: clamp(f(1), 0, MAX), y: f(2) };
}

/* ───── 파도 (water.js의 H와 같은 식) ───── */
function wave(x, z, t, n = 9) { let it = .6, fr = .62, sp = 1.05, w = 1, sv = 0, sw = 0; x += 3; z += 11; for (let i = 0; i < n; i++) { const dx = Math.sin(it), dz = Math.cos(it), q = (dx * x + dz * z) * fr + t * sp, e = Math.exp(Math.sin(q) - 1), k = e * Math.cos(q) * w * .30; x -= dx * k; z -= dz * k; sv += e * w; sw += w; w *= .8; fr *= 1.21; sp *= 1.075; it += 2.39996; } return (sv / sw - .47) * .78; }

/* ───── 글자 연출 ───── */
root.classList.add('js');
const split = (el, by) => { const text = el.textContent, out = []; el.setAttribute('aria-label', text); el.textContent = ''; const mk = (w, to) => { const s = document.createElement('span'); s.textContent = w; s.className = 'u'; to.append(s); return s; };
  for (const w of text.split(/(\s+)/)) { if (/^\s+$/.test(w)) { el.append(' '); continue; } const s = mk(by === 'word' ? w : '', el); s.setAttribute('aria-hidden', 'true'); if (by === 'word') out.push(s); else for (const ch of w) out.push(mk(ch, s)); } return out; };
const press = m => Math.pow(m / MAX, .62);                       // 수압이 글자를 누르는 정도
const FX = {
  // 수심대 이름: 떨어지는 압력에 눌렸다가 되튄다
  zone(b, p, c) {
    const h = b.s.h || (b.s.h = $('h2 b', b.el)), base = +b.el.dataset.sy, tgt = mix(base * 1.55, base, ss(-.75, -.12, p)); if (b.s.v === undefined) { b.s.v = 0; b.s.x = tgt; }
    const dt = Math.min(c.dt, .033); for (let i = 0; i < 2; i++) { b.s.v += ((tgt - b.s.x) * 90 - b.s.v * 8.5 - Math.abs(c.vs) * base * 1.6) * dt / 2; b.s.x += b.s.v * dt / 2; } b.s.x = clamp(b.s.x, base * .55, base * 1.9);
    h.style.transform = `scale(1,${b.s.x.toFixed(4)})`; h.style.fontVariationSettings = `"wght" ${Math.round(mix(+b.el.dataset.w0, +b.el.dataset.w1, ss(-.7, .1, p)))}`;
    b.el.style.setProperty('--p', p.toFixed(3)); if (b.el.classList.contains('lamp')) lampVars(b, c);
  },
  // 물에 떠서 흔들리는 낱말
  drift(b, p, c) { const u = b.s.u || (b.s.u = $$('h3,p', b.el).flatMap(e => split(e, 'word'))); u.forEach((s, i) => { const k = ss(-.62 + i * .006, -.18 + i * .008, p), o = ss(.80, .52, p), a = c.t * .9 + i * .55; s.style.opacity = (k * o).toFixed(3); s.style.transform = `translate(${(Math.sin(a) * 1.6 + (1 - k) * 26 * Math.sin(i * 2.1)).toFixed(2)}px,${(Math.cos(a * .8) * 2.2 + (1 - k) * 34).toFixed(2)}px) rotate(${((1 - k) * 9 * Math.sin(i * 1.7)).toFixed(2)}deg)`; }); },
  // 붉은빛이 먼저 사라진다
  red(b, p, c) { FX.dusk(b, p, c); const r = b.s.r || (b.s.r = $('.red', b.el)), k = clamp((c.m - 70) / 90), f = Math.pow(1 - k, 1.6); r.style.background = `rgb(${mix(22, 214, f) | 0},${mix(24, 48, f) | 0},${mix(28, 40, f) | 0})`; },
  // 위에서부터 빛이 빠져나간다
  dusk(b, p) { b.el.style.setProperty('--d', (ss(-.55, -.05, p) * 130).toFixed(1) + '%'); b.el.style.opacity = ss(.85, .5, p).toFixed(3); },
  // 탐조등이 닿은 만큼만 밝다
  lamp(b, p, c) { b.el.style.opacity = (ss(-.72, -.4, p) * ss(.9, .55, p)).toFixed(3); lampVars(b, c); },
  // 어둠에서 한 글자씩 발광한다
  glow(b, p, c) { const u = b.s.u || (b.s.u = $$('h3,p', b.el).flatMap(e => split(e, e.tagName === 'H3' ? 'char' : 'word'))), o = ss(.85, .5, p); u.forEach((s, i) => { const h = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1, k = clamp((p + .62 - h * .34) * 6), f = k < 1 ? k * (.4 + .6 * Math.abs(Math.sin(k * 22 + h * 9))) : 1; s.style.opacity = (o * f).toFixed(3); s.style.color = k < 1 ? '#7fd8e6' : ''; }); },
  // 눈처럼 내려앉는다
  fall(b, p, c) { const u = b.s.u || (b.s.u = $$('h3,p', b.el).flatMap(e => split(e, 'word'))), o = ss(.9, .55, p); u.forEach((s, i) => { const h = Math.abs(Math.sin(i * 78.233) * 43758.5) % 1, k = ss(-.72 + h * .18, -.34 + h * .18, p); s.style.opacity = (k * o).toFixed(3); s.style.transform = `translate(${(Math.sin((1 - k) * 7 + h * 6) * (1 - k) * 22).toFixed(1)}px,${(-(1 - k) * (90 + 120 * h)).toFixed(1)}px)`; }); },
  // 양옆 벽이 조이듯 좁혀진다
  squeeze(b, p) { const k = ss(-.72, -.16, p); b.el.style.opacity = (k * ss(.9, .55, p)).toFixed(3); b.el.style.transform = `scale(${mix(1.5, 1, k).toFixed(4)},${mix(.55, 1, k).toFixed(4)})`; },
  peak(b, p) { b.el.style.setProperty('--k', ss(-.55, .04, p).toFixed(3)); b.el.style.opacity = ss(.95, .6, p).toFixed(3); },
  end(b, p, c) { const k = c.end; b.el.style.setProperty('--e', k.toFixed(3)); b.el.classList.toggle('on', k > .6); }
};
function lampVars(b, c) { b.el.style.setProperty('--lx', (c.sx - b.l).toFixed(1) + 'px'); b.el.style.setProperty('--ly', (c.sy - (b.t - c.s)).toFixed(1) + 'px'); }

/* ───── 계기 ───── */
const hud = { n: $('#dep'), a: $('#atm'), t: $('#tmp'), z: $('#zn'), z2: $('#zn2'), sun: $('#hud') }; const names = ['표층', '중층', '점심층', '심해층', '초심해층']; let lastZone = -1, lastD = -1;
const tape = $('#tape'), tc = tape.getContext('2d'); let tdpr = 1;
function sizeTape() { tdpr = Math.min(2, devicePixelRatio || 1); tape.width = 92 * tdpr; tape.height = vh * tdpr; }
function drawTape(m, above, end) {
  tape.style.opacity = (1 - end * 1.6).toFixed(2); if (!tape.width || small()) return; const W = 92, H0 = vh; tc.setTransform(tdpr, 0, 0, tdpr, 0, 0); tc.clearRect(0, 0, W, H0); const step = m < 260 ? 10 : m < 1200 ? 50 : 100, ppu = 26 / step, y0 = H0 / 2; tc.fillStyle = tc.strokeStyle = above ? '#0b3440' : '#d5e6e6'; tc.font = `500 13px "Roboto Flex",sans-serif`; tc.textAlign = 'right'; tc.textBaseline = 'middle';
  for (let k = Math.max(0, Math.floor((m - y0 / ppu) / step)), e = Math.ceil((m + y0 / ppu) / step); k <= e; k++) { const v = k * step; if (v > MAX) break; const y = y0 + (v - m) * ppu, big = k % 5 === 0, d = Math.abs(y - y0) / y0; tc.globalAlpha = (big ? .85 : .38) * (1 - d * d * .9); tc.fillRect(W - (big ? 22 : 11), y, big ? 22 : 11, 1); if (big && Math.abs(y - y0) > 16) tc.fillText(v.toLocaleString('en-US'), W - 30, y); }
  for (const z of [200, 1000, 4000, 6000, MAX]) { const y = y0 + (z - m) * ppu; if (y > 0 && y < H0) { tc.globalAlpha = .95; tc.fillRect(W - 22, y - 1.5, 22, 3); } } tc.globalAlpha = 1; tc.fillRect(W - 34, y0 - 1.5, 34, 3);
}
function setHud(m, camY) {
  const d = Math.round(m); if (d === lastD) return; lastD = d; const k = press(m), z = zoneAt(m); hud.n.textContent = d.toLocaleString('en-US'); hud.n.style.fontVariationSettings = `"wdth" ${mix(38, small() ? 112 : 151, k).toFixed(1)},"wght" ${mix(300, 860, k) | 0}`; hud.n.style.transform = `scaleY(${mix(1.16, .56, k).toFixed(3)})`;
  hud.a.textContent = atmAt(m).toLocaleString('en-US', { maximumFractionDigits: m < 1000 ? 1 : 0, minimumFractionDigits: m < 1000 ? 1 : 0 }); hud.t.textContent = tempAt(m).toFixed(1);
  if (z !== lastZone) { if (lastZone >= 0 && !reduce) { hud.z.parentElement.dataset.dir = z > lastZone ? 'down' : 'up'; hud.z2.textContent = names[lastZone]; hud.z.parentElement.classList.remove('sw'); void hud.z.offsetWidth; hud.z.parentElement.classList.add('sw'); } hud.z.textContent = names[z]; lastZone = z; root.dataset.zone = z; }
}

/* ───── 3D ───── */
const canvas = $('#gl'); let R, comp, bloom, post, cam, scene, U, crea, bg, scale = 1, locked = false;
function initGL() {
  R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false }); R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace; R.setClearColor(0x000000, 1);
  scene = new T.Scene(); cam = new T.PerspectiveCamera(50, 1, .08, 120); cam.rotation.order = 'YXZ';
  const sun = new T.Vector3(.20, .235, -1).normalize(), sw = new T.Vector3(sun.x / 1.333, 0, sun.z / 1.333); sw.y = Math.sqrt(1 - sw.x * sw.x - sw.z * sw.z);
  const v = (x, y, z) => ({ value: new T.Vector3(x, y, z) }), f = x => ({ value: x });
  U = { uTime: f(0), uSurf: f(1), uLamp: f(0), uSunAmt: f(1), uFogK: f(.06), uTop: v(0, 0, 0), uMid: v(0, 0, 0), uBot: v(0, 0, 0), uLampPos: v(0, 0, 0), uLampDir: v(0, 0, -1), uSunW: { value: sw }, uFwd: v(0, 0, -1), uPx: f(900), uSnow: f(1), uBub: f(0), uBio: f(0), uDust: f(99), uExc: f(0), uPt: { value: new T.Vector2() }, uTr: { value: Array.from({ length: 14 }, () => new T.Vector4(0, 0, -99, 0)) } };
  bg = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { ...U, uInv: { value: new T.Matrix4() }, uSun: { value: sun }, uRays: f(1), uQ: f(coarse ? 18 : 26) }, vertexShader: BG_V, fragmentShader: BG_F, depthTest: false, depthWrite: false })); bg.frustumCulled = false; bg.renderOrder = -10; scene.add(bg);
  crea = makeCreatures(U, { small: vw / vh < .82 || (coarse && vw < 900) }); scene.add(crea.root);
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: coarse ? 0 : 4 }); comp = new EffectComposer(R, rt); comp.addPass(new RenderPass(scene, cam)); bloom = new UnrealBloomPass(new T.Vector2(4, 4), .4, .75, .9); comp.addPass(bloom);
  post = new ShaderPass(new T.ShaderMaterial({ uniforms: { tDiffuse: f(null), uRes: { value: new T.Vector2() }, uTime: U.uTime, uVel: f(0), uWet: f(0), uDeep: f(0), uExp: f(1), uDark: f(0) }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: POST_F })); comp.addPass(post);
}
let shift = 0;
function sizeGL() { if (!R) return; const pr = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 1.75) * scale; R.setPixelRatio(pr); R.setSize(vw, vh, false); comp.setPixelRatio(pr); comp.setSize(vw, vh); bloom.setSize(vw * pr * .5, vh * pr * .5); cam.aspect = vw / vh; cam.fov = small() ? 60 : 50; const w = Math.round(vw * pr), h = Math.round(vh * pr); U.uPx.value = h * .5; post.uniforms.uRes.value.set(w, h); }

/* ───── 상태 ───── */
const ptr = { x: .25, y: .1, last: -99, tx: .25, ty: .1 }; let lampUser = null, lampZone = '', smoothS = 0, camY = .2, T0 = performance.now(), prev = T0, lampV = 0, wet = 0, breach = -99, landed = false, dustT = -99, trI = 0, trLast = 0, lx = 0, ly = 0, lamp2 = { x: .2, y: 0, vx: 0, vy: 0 }, velS = 0, rising = false, riseS = null, idleT = 0;
const onP = e => { ptr.tx = e.clientX / vw * 2 - 1; ptr.ty = 1 - e.clientY / vh * 2; ptr.last = performance.now(); };
addEventListener('pointermove', onP, { passive: true }); addEventListener('pointerdown', onP, { passive: true }); addEventListener('touchmove', e => { const q = e.touches[0]; if (q) onP(q); }, { passive: true });

const btnLamp = $('#lampBtn'); btnLamp.addEventListener('click', () => { lampUser = !(lampUser ?? lampBy(-camY) > .3); syncLamp(); if (reduce) frame(performance.now(), true); });
function syncLamp() { const on = lampUser ?? lampBy(-camY) > .3; btnLamp.setAttribute('aria-pressed', on); const t = on ? '탐조등 끄기' : '탐조등 켜기'; if (btnLamp.textContent !== t) btnLamp.textContent = t; }

const waterEls = [$('#tA'), $('#tB')], ray = new T.Vector3(), v3 = new T.Vector3(), fw = new T.Vector3(), rt = new T.Vector3(), up = new T.Vector3(), lookO = { x: 0, y: 0 }; let heroBox = null, lineOn = true;
function measureHero() { const h = $('.hero h1'); heroBox = { l: h.offsetLeft, t: h.offsetTop, w: h.offsetWidth, h: h.offsetHeight }; }
// 수면선으로 제목을 둘로 가른다. 물속 쪽은 굴절돼 어긋난다
function cutTitle(s, t) {
  const top0 = Math.max(0, s - (heroEnd - vh)), hb = heroBox; if (!hb || s > heroEnd) return; const P = cam.projectionMatrix.elements, N = 26, pts = [];
  for (let i = 0; i <= N; i++) { const lxp = hb.l - 40 + (hb.w + 80) * i / N, nx = lxp / vw * 2 - 1; let ty = 0; const tx = nx / P[0]; for (let k = 0; k < 4; k++) { const px = cam.position.x + fw.x + rt.x * tx + up.x * ty, pz = cam.position.z + fw.z + rt.z * tx + up.z * ty, h = wave(px, pz, t); ty = clamp((h - cam.position.y - fw.y - rt.y * tx) / up.y, -9, 9); } const ny = ty * P[5] - P[9]; pts.push([lxp - hb.l, (1 - ny) / 2 * vh - (hb.t - top0)]); }
  const ps = pts.map(p => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`), L = -60, Rr = hb.w + 60; waterEls[0].style.clipPath = `polygon(${L}px -400px,${ps.join(',')},${Rr}px -400px)`; waterEls[1].style.clipPath = `polygon(${L}px ${vh + 900}px,${ps.join(',')},${Rr}px ${vh + 900}px)`;
  const mid = pts[N >> 1][1]; root.classList.toggle('sub', mid + hb.t < vh * .10); return mid;
}
let heroEnd = 1;

const ctx = { cam: null, ray, look: lookO, t: 0, dt: 0, reduce, prog: (a, b) => clamp((camY - a) / (b - a)) };
let avg = 16, cnt = 0, lastS = -1, running = true, first = true;
function frame(now, once) {
  const dt = clamp((now - prev) / 1000, .001, 1), sdt = Math.min(dt, .1); prev = now; const t = reduce ? 7.3 : (now - T0) / 1000 + 4;
  const s0 = riseS ?? scrollY; let s = s0; if (reduce) { let best = 0, bd = 1e9; for (const k of keys) if (Math.abs(k[0] - s0) < bd) { bd = Math.abs(k[0] - s0); best = k[0]; } s = best; } smoothS = reduce ? s : smoothS + (s - smoothS) * (1 - Math.exp(-dt * 11)); if (Math.abs(s - smoothS) < .3) smoothS = s;
  const o = at(smoothS), m = o.m, y1 = o.y; const vs = clamp((y1 - (ctx.py ?? y1)) / dt / 40, -1, 1); ctx.py = y1; velS += (vs - velS) * Math.min(1, dt * 8);
  // 떠오른 직후의 너울
  let by = 0; if (breach > -90) { const q = t - breach; if (q < 6) by = 1.15 * Math.exp(-q * 1.1) * Math.sin(q * 3.1); }
  camY = y1 + by; setHud(m, camY);
  // 포인터(없으면 탐조등이 스스로 훑는다)
  const idle = now - ptr.last > 4200 || reduce, fxs = focus(camY); idleT += ((idle ? 1 : 0) - idleT) * Math.min(1, dt * 2);
  const gx = idle ? fxs[0] * (small() ? .35 : 1) + .22 * Math.sin(t * .37) + .05 * Math.sin(t * 1.1) : ptr.tx, gy = idle ? fxs[1] + (small() ? .30 * ss(1, 9, -camY) : 0) + .16 * Math.sin(t * .29 + 1) : ptr.ty; ptr.x += (gx - ptr.x) * (1 - Math.exp(-dt * (idle ? 1.6 : 14))); ptr.y += (gy - ptr.y) * (1 - Math.exp(-dt * (idle ? 1.6 : 14)));
  // 탐조등은 무게가 있어 늦게 따라오고 조금 지나친다
  if (reduce) { lamp2.x = gx; lamp2.y = gy; } else for (let i = 0; i < 4; i++) { const h = sdt / 4; lamp2.vx += ((ptr.x - lamp2.x) * 60 - lamp2.vx * 10) * h; lamp2.vy += ((ptr.y - lamp2.y) * 60 - lamp2.vy * 10) * h; lamp2.x += lamp2.vx * h; lamp2.y += lamp2.vy * h; }
  lookO.x += (ptr.x - lookO.x) * (1 - Math.exp(-dt * 2.2)); lookO.y += (ptr.y - lookO.y) * (1 - Math.exp(-dt * 2.2));
  const end = clamp((smoothS - (maxS - vh * .9)) / (vh * .75)); Object.assign(ctx, { t, dt, m, s: smoothS, vs: velS, end, sx: (lamp2.x + 1) / 2 * vw, sy: (1 - lamp2.y) / 2 * vh });
  if (R) {
    const d = -camY, w = waterAt(m), amb = t; cam.position.set(Math.sin(amb * .17) * .10, camY + (d > 2 ? .05 * Math.sin(amb * .5) : 0), 0);
    cam.rotation.set((pitchBy(d) + lookO.y * (d < 1 ? .8 : 2.4)) * Math.PI / 180, -lookO.x * 2.6 * Math.PI / 180, Math.sin(amb * .31) * (d < 2 ? .012 : .008) - lookO.x * .006);
    shift = small() ? mix(.06, -.30, ss(1, 9, d)) : 0; cam.updateProjectionMatrix(); cam.projectionMatrix.elements[9] = shift; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(true);
    const e = cam.matrixWorld.elements; rt.set(e[0], e[1], e[2]); up.set(e[4], e[5], e[6]); fw.set(-e[8], -e[9], -e[10]);
    U.uTime.value = t; U.uFwd.value.copy(fw); U.uTop.value.fromArray(w, 0); U.uMid.value.fromArray(w, 3); U.uBot.value.fromArray(w, 6); U.uSunAmt.value = w[9]; U.uFogK.value = w[10]; U.uSurf.value = Math.abs(camY) < 2.1 ? 1 : 0;
    bg.material.uniforms.uInv.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse); bg.material.uniforms.uRays.value = ss(320, 90, m) * .85;
    let L = lampBy(d); if (d > 58) { const k = L > .3 ? 'a' : 'b'; if (k !== lampZone) { if (lampZone) lampUser = null; lampZone = k; } if (lampUser !== null) L = lampUser ? Math.max(L, 1) : 0; } if (d > 60.4 && d < 61.6 && !reduce) L *= Math.sin(t * 47) * Math.sin(t * 31) > -.25 ? 1 : .12; lampV = reduce ? L : lampV + (L - lampV) * (1 - Math.exp(-dt * 9)); U.uLamp.value = lampV;
    v3.set(lamp2.x, lamp2.y, .5).unproject(cam).sub(cam.position).normalize(); ray.copy(v3); const lp = U.uLampPos.value.copy(cam.position).addScaledVector(rt, small() ? -.5 : -1.25).addScaledVector(up, mix(-1.0, .55, ss(135.5, 138.5, d))).addScaledVector(fw, -.3); U.uLampDir.value.copy(cam.position).addScaledVector(v3, 7).sub(lp).normalize(); ctx.cam = cam;
    U.uSnow.value = 1; U.uBio.value = ss(66, 80, d) * ss(102, 97, d) + .25 * ss(98, 102, d) * ss(110, 104, d); U.uBub.value = reduce ? 0 : Math.max(rising ? .85 : 0, .8 * ss(.1, .9, d) * ss(5.5, 2, d), Math.min(.5, Math.abs(velS) * 1.4) * ss(60, 20, d));
    // 발광 흔적
    U.uPt.value.set(ptr.x, ptr.y); U.uExc.value += ((idle ? .35 : 1) - U.uExc.value) * Math.min(1, dt * 3); if (t - trLast > .10 && d > 60) { const q = U.uTr.value[trI], pq = U.uTr.value[(trI + 13) % 14], mv = Math.hypot(ptr.x - pq.x, ptr.y - pq.y); if (mv > .02 || t - pq.z > .6) { q.set(ptr.x, ptr.y, t, clamp(.25 + mv * 5, 0, 1)); trI = (trI + 1) % 14; } trLast = t; }
    if (m > MAX - 60 && !landed) { landed = true; dustT = t; } if (m < MAX - 500) landed = false; U.uDust.value = reduce ? 3 : t - dustT;
    for (const c of crea.list) { const on = camY > c.y0 && camY < c.y1; c.o.visible = on; if (on && c.up) c.up(ctx); }
    wet = Math.max(0, wet - dt * .16); const pu = post.uniforms; pu.uWet.value = wet; pu.uVel.value = reduce ? 0 : clamp(velS * .10, -.07, .07); pu.uDeep.value = ss(300, 1400, m); pu.uDark.value = ss(400, 1100, m); pu.uExp.value = mix(1.0, 1.25, ss(150, 900, m)); bloom.strength = mix(.20, .62, ss(500, 1500, m)); bloom.threshold = mix(1.0, .55, ss(500, 1500, m)); bloom.radius = .7;
    if (smoothS < heroEnd) cutTitle(smoothS, t); else root.classList.add('sub');
    comp.render();
    if (first) { first = false; root.classList.add('ready'); }
    if (!once && !locked && !document.hidden) { avg += (Math.min(dt, .3) * 1000 - avg) * .08; if (++cnt > 24) { if (avg > 25 && scale > .5) { scale = Math.max(.5, scale * (avg > 60 ? .6 : .85)); sizeGL(); cnt = 0; } else if (avg < 13 && scale < 1) { scale = Math.min(1, scale * 1.12); sizeGL(); cnt = -60; } } }
  } else root.classList.toggle('sub', camY < 0);
  if (!reduce) for (const b of beats) { const p = (smoothS + vh / 2 - (b.t + b.h / 2)) / Math.max(vh, b.h * .8); if (p > -1.25 && p < 1.25) FX[b.fx](b, p, ctx); }
  else if (reduce) for (const b of beats) { if (b.fx === 'zone') { const h = $('h2 b', b.el); h.style.transform = `scale(1,${b.el.dataset.sy})`; h.style.fontVariationSettings = `"wght" ${b.el.dataset.w1}`; } if (b.fx === 'end') { b.el.style.setProperty('--e', 1); b.el.classList.add('on'); } }
  // 글은 계기 뒤로 겹치지 않고 그 위 물속에서 스며 나온다
  if (!reduce) { const cut = vh - 118; for (const v of veils) { const y = cut - (v.t - smoothS), on = y > -40 && y < v.h + 90; if (on) v.el.style.setProperty('--v', y.toFixed(0) + 'px'); if (on !== v.on) { v.on = on; v.el.classList.toggle('veil', on); } } }
  drawTape(m, !root.classList.contains('sub'), end); syncLamp(); btnLamp.classList.toggle('show', camY < -58 && end < .3);
}
// 구간마다 탐조등이 스스로 바라볼 곳 [가로, 세로]
const FOC = [[0, .4, .05], [12, .45, .0], [33, -.35, .1], [42, .36, .05], [52, .1, .3], [61, 0, .1], [72, -.4, .0], [82, .3, 0], [91, .2, .05], [100, 0, .05], [108, .3, .1], [116, -.55, 0], [125, -.32, .05], [132, .5, 0], [139, -.12, -.12]];
function focus(y) { const d = -y; let i = 0; while (i < FOC.length - 2 && d > FOC[i + 1][0]) i++; const a = FOC[i], b = FOC[i + 1], t = ss(.3, .7, clamp((d - a[0]) / (b[0] - a[0]))); return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; }

function resize() { measure(); measureHero(); heroEnd = top($('.hero')) + $('.hero').offsetHeight; sizeTape(); sizeGL(); lastD = -1; if (reduce) frame(performance.now(), true); }
function loop(n) { if (!running) return; lenis?.raf(n); frame(n); requestAnimationFrame(loop); }

let lenis = null;
try { initGL(); } catch (e) { R = null; root.classList.add('nogl'); }
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); R = null; root.classList.add('nogl'); });
if (!reduce && window.Lenis) { lenis = new window.Lenis({ lerp: .085, wheelMultiplier: .9 }); }
resize(); smoothS = scrollY; document.fonts?.ready.then(resize); let rw = innerWidth; addEventListener('resize', () => { if (coarse && innerWidth === rw && Math.abs(innerHeight - vh) < 130) return; rw = innerWidth; resize(); });
if (reduce) { frame(performance.now(), true); let q = 0; addEventListener('scroll', () => { cancelAnimationFrame(q); q = requestAnimationFrame(n => frame(n, true)); }, { passive: true }); }
else { requestAnimationFrame(loop); document.addEventListener('visibilitychange', () => { const r = !document.hidden; if (r && !running) { running = true; prev = performance.now(); requestAnimationFrame(loop); } running = r; }); }

/* ───── 부상 ───── */
const SURGE = 8.5; let riseId = 0;
function rise() {
  if (rising) return; if (reduce) { scrollTo(0, 0); return; } rising = true; root.classList.add('rising'); lenis?.stop(); const s0 = scrollY, t0 = performance.now();
  const ease = x => { const a = .10; if (x < a) return -.0009 * Math.sin(x / a * Math.PI); x = (x - a) / (1 - a); return x < .5 ? 4 * x * x * x * .92 + x * x * .32 : 1 - (4 * (1 - x) ** 3 * .92 + (1 - x) ** 2 * .32); };   // 밸러스트를 버리기 전 살짝 가라앉는다
  const stop = () => { if (rising) fin(false); }; const fin = done => { if (riseS !== null) { scrollTo({ top: riseS, behavior: 'instant' }); riseS = null; } rising = false; if (lenis) lenis.targetScroll = lenis.animatedScroll = scrollY; root.classList.remove('rising'); cancelAnimationFrame(riseId); removeEventListener('wheel', stop); removeEventListener('touchstart', stop); lenis?.start(); if (done) { wet = 1; breach = (performance.now() - T0) / 1000 + 4; $('#surface h1').focus?.({ preventScroll: true }); } };
  addEventListener('wheel', stop, { passive: true }); addEventListener('touchstart', stop, { passive: true });
  const step = n => { const x = clamp((n - t0) / 1000 / SURGE); const s = clamp(s0 * (1 - ease(x)), 0, maxS + 40);
    // 긴 구간은 카메라만 떠오르고, 제목이 있는 수면 가까이에서 문서 위치를 맞춘다
    if (s < vh * 1.3) { riseS = null; scrollTo({ top: s, behavior: 'instant' }); root.classList.remove('rising'); } else riseS = s; if (x < 1) riseId = requestAnimationFrame(step); else fin(true); }; riseId = requestAnimationFrame(step);
}
$('#rise').addEventListener('click', rise);
window.deep = { lock(s) { locked = true; scale = s; sizeGL(); }, info: () => ({ camY, m: lastD, scale, avg, keys }) };
