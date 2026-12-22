import * as THREE from 'three';
import { buildWatch, DIALS, O, U, T, F, E, P, B } from './watch.js';
import { studioEnv, stoneMat } from './mats.js';
import { Post } from './post.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], gsap = window.gsap, html = document.documentElement;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const secs = $$('main>section'); secs.forEach(s => s.style.setProperty('--h', s.dataset.h));

/* ===== 시각 ===== */
const day0 = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); })(), secNow = () => (Date.now() - day0) / 1000;
const nowEl = $('#now'); let lastS = -1;
const tickText = () => { const d = new Date(), s = d.getSeconds(); if (s === lastS) return; lastS = s; const h = d.getHours(), z = n => String(n).padStart(2, '0'); nowEl.textContent = `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시 ${z(d.getMinutes())}분 ${z(s)}초`; };
tickText();

/* ===== 소리: 클릭 뒤에만 ===== */
let ac = null, sound = false;
const tick = (hi, g = .5) => { if (!sound || !ac) return; const t = ac.currentTime; for (const [f, d, v, dt] of [[hi ? 4300 : 3500, .014, .5, 0], [hi ? 7100 : 6100, .008, .3, .006], [1900, .03, .16, .011]]) { const o = ac.createOscillator(), a = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t + dt); o.frequency.exponentialRampToValueAtTime(f * .6, t + dt + d); a.gain.setValueAtTime(v * g * .25, t + dt); a.gain.exponentialRampToValueAtTime(1e-4, t + dt + d * 2.4); o.connect(a).connect(ac.destination); o.start(t + dt); o.stop(t + dt + d * 3); } };
$('.snd').addEventListener('click', e => { try { ac ??= new AudioContext(); ac.resume(); sound = !sound; e.currentTarget.setAttribute('aria-pressed', sound); e.currentTarget.textContent = sound ? '째깍 소리 끄기' : '째깍 소리 켜기'; } catch { } });

/* ===== 3D ===== */
let G3 = null;
try { G3 = boot(); } catch (e) { console.warn('3D를 켤 수 없어 정지 그림으로 보여 드립니다.', e.message); }

function boot() {
  const canvas = $('#gl'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .82; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = true;
  const scene = new THREE.Scene(), env = studioEnv(renderer), envRot = new THREE.Euler(), bg = { value: new THREE.Color(.60, .61, .615) }; scene.background = bg.value;
  const w = buildWatch(env, envRot); w.mats.forEach(m => { if (m.envMapRotation !== envRot) m.envMapRotation = envRot; }); scene.add(w.root);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), stoneMat(bg)); floor.position.z = -4; floor.receiveShadow = true; floor.material.envMap = env; floor.material.envMapIntensity = .55; scene.add(floor);
  const sun = new THREE.DirectionalLight(0xfff6ea, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .035; sun.shadow.radius = 3.2; scene.add(sun, sun.target);
  const cam = new THREE.PerspectiveCamera(28, 1, 1, 500), post = new Post(renderer);
  return { renderer, scene, cam, post, w, sun, envRot, floor, canvas, bg };
}

/* ===== 연출 상태와 타임라인 (1 = 한 섹션) ===== */
const GR = ['crystal', 'bezel', 'hands', 'dial', 'motion', 'bridges', 'bal', 'esc', 'train', 'barrel', 'plate', 'case'];
const S = {}; let tl;
const base = { az: -.42, el: .98, dist: 74, fov: 28, tx: 1, ty: -1, tz: 2, sx: .2, sy: 0, roll: 0, fx: 2, fy: -2, fz: 4.5, amp: 1.5, sh: 34, slow: 1, act: -1, ve: 0, vs: 1, vw: .5, gl: .9, env: 0, ex: 1 };
GR.forEach(k => base['z_' + k] = 0);
let mode = '';
function script() {
  const m = innerWidth <= 560 ? 'phone' : innerWidth / innerHeight < .95 ? 'pane' : 'desk'; if (m === mode) return; mode = m; const D = m === 'desk', ph = m === 'phone', pick = (d, p, q = p) => D ? d : m === 'pane' ? q : p;
  Object.assign(S, base); tl?.kill(); tl = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } });
  const to = (a, b, v, ease) => tl.to(S, { ...v, duration: b - a, ease: ease || 'sine.inOut' }, a), set = (a, v) => tl.set(S, v, a);
  const Z = (a, b, v, ease) => to(a, b, Object.fromEntries(Object.entries(v).map(([k, x]) => ['z_' + k, x])), ease);
  // 0 히어로
  Object.assign(S, pick({ dist: 80, sx: .34, sy: 0, az: -.46, el: .98, tx: 0, ty: -1 }, { dist: 86, sx: .16, sy: .30, az: -.42, el: 1.05, tx: 4, ty: -2, ve: .9, vw: .44 }, { dist: 84, sx: .16, sy: .26, az: -.42, el: 1.0, tx: 3, ty: -2, ve: .8, vw: .42 }));
  to(0, .55, { az: '-=.10', dist: '-=5' }, 'none');
  // 1 다이얼 매크로
  to(.55, 1.08, { az: -.95, el: .60, dist: pick(56, 66, 60), tx: -5, ty: -1, tz: 4.6, sx: pick(.44, .0), sy: pick(.02, .36), fx: -10.4, fy: .4, fz: 5, amp: 3.0, sh: 24, env: -1.7, gl: .12, ve: pick(.55, .8), vw: pick(.52, .5) }, 'power2.inOut');
  to(1.08, 1.56, { az: -1.2, el: .72, fx: -6.6, fy: 1, env: -.9 }, 'sine.inOut');
  // 2 분해
  to(1.6, 2.08, { az: -.62, el: .40, dist: pick(192, 292, 252), tx: 0, ty: 0, tz: 31, ve: 0, gl: 3.2, sx: pick(0, -.33, 0), sy: pick(-.07, -.06, -.05), fx: 0, fy: 0, fz: 34, amp: 1.0, sh: 44, env: 1.25 }, 'power2.inOut');
  const X = { crystal: 66, bezel: 57, hands: 49.5, dial: 42, motion: 36, bridges: 28.5, bal: 21.5, esc: 13.5, train: 14, barrel: 13, plate: 7 };
  GR.slice(0, 11).forEach((k, i) => Z(1.78 + i * .032, 2.06 + i * .034, { [k]: X[k] }, 'power3.inOut'));
  to(2.2, 2.62, { az: .5, el: .46, env: 1.7 }, 'sine.inOut');
  // 3 트레인: 윗부분을 카메라 뒤로 보내고 기어로 내려간다
  Z(2.62, 2.98, { crystal: 190, bezel: 178, hands: 168, dial: 156, motion: 146, bridges: 132, bal: 118 }, 'power2.in'); Z(2.66, 3.02, { plate: 0, train: 0, barrel: 0, esc: 0 }, 'power2.inOut');
  to(2.62, 3.04, { az: .06, el: 1.12, dist: pick(66, 88, 78), tx: 2.6, ty: 2.6, tz: 1, sx: pick(.36, 0), sy: pick(0, .32), fx: U[0], fy: U[1], fz: 1.2, amp: 2.4, sh: 22, act: 0, ve: pick(.72, .85), vw: pick(.5, .46) }, 'power2.inOut');
  const stp = [[O, 60, -.05, 1.1], [T, 46, -.25, .92], [F, 42, -.1, .86], [E, 32, .15, .84]];
  stp.forEach(([p, d, az, el], i) => to(3.13 + i * .15, 3.21 + i * .15, { tx: p[0], ty: p[1], fx: p[0], fy: p[1], fz: [1.9, .9, 1.4, .7][i], dist: d * pick(1, 1.32, 1.16), az, el, act: i + 1, sh: 18, amp: 2.6 + i * .3 }, 'power2.inOut'));
  // 4 이스케이프먼트 슬로모션
  Z(3.74, 3.98, { bal: 80 }, 'power1.out'); to(3.76, 3.86, { act: 9 });
  to(3.78, 4.08, { tx: 5.6, ty: -7.6, tz: 1.2, az: .5, el: .92, dist: pick(23, 34, 29), sx: pick(.34, .04), sy: pick(.06, .36), fx: P[0], fy: P[1], fz: .7, amp: 3.4, ve: .86, vw: pick(.5, .46), sh: 11, slow: 1 / 16 }, 'power2.inOut');
  Z(4.22, 4.4, { bal: 0 }, 'power2.in'); to(4.24, 4.42, { tx: 7.4, ty: -6.4, tz: 2, fx: B[0] + .5, fy: B[1] - 1.6, fz: 2.9, az: -.75, el: .74, dist: pick(30, 41, 35), amp: 5 }, 'power2.inOut'); // 랙 포커스: 밸런스가 내려앉는다
  to(4.42, 4.66, { az: -.45, el: .82 }, 'sine.inOut');
  to(4.62, 4.74, { slow: 1 }); 
  // 5 와인딩
  Z(4.68, 4.98, { bridges: 0 }, 'power3.in');
  to(4.66, 5.06, { tx: 11.5, ty: 3.2, tz: 2.4, az: .74, el: .66, dist: pick(58, 80, 70), sx: pick(.34, .02), sy: pick(.06, .36), fx: 14, fy: 2, fz: 3.4, amp: 1.5, ve: .8, vw: pick(.48, .46), sh: 24, env: 2.1 }, 'power2.inOut');
  // 6 재조립
  const y = ['motion', 'dial', 'hands', 'bezel', 'crystal']; y.forEach((k, i) => { set(5.5, { ['z_' + k]: 40 + i * 14 }); Z(5.6 + i * .065, 5.86 + i * .07, { [k]: 0 }, 'power2.in'); });
  to(5.52, 6.2, { tx: 0, ty: 0, tz: 2, az: 0, el: pick(1.38, 1.38), dist: pick(108, 182, 164), sx: pick(.36, 0), sy: pick(0, .36, .45), fx: 0, fy: 0, fz: 5, amp: 1.4, sh: 34, env: 3.14, ve: pick(0, .92), vw: pick(.5, .54, .56), gl: .8 }, 'power2.inOut');
  to(6.2, 6.6, { el: 1.2, az: -.22, dist: pick(98, 172, 158) }, 'sine.inOut');
  tl.to({}, { duration: .001 }, 7); base0 = { ...S };
}
let base0;

/* ===== 레이아웃 캐시 ===== */
let W = 1, H = 1, tops = [], hs = [], small = false;
const mapT = y => { let i = 0; while (i < tops.length - 1 && y >= tops[i + 1]) i++; return i + clamp((y - tops[i]) / hs[i], 0, .9999); };
let dprCap = 1;
function layout() {
  W = innerWidth; H = innerHeight; small = W <= 560; tops = secs.map(s => s.offsetTop); hs = secs.map(s => s.offsetHeight);
  if (!G3) return; const lv = G3.canvas.clientHeight || H; const d = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75) * dprCap; G3.renderer.setPixelRatio(d); G3.renderer.setSize(W, lv, false); G3.cam.aspect = W / lv; G3.H = lv; const v = G3.renderer.getDrawingBufferSize(new THREE.Vector2()); G3.post.size(v.x, v.y); script(); dirty = true;
}
let dirty = true;

/* ===== 라벨 선 ===== */
const NS = 'http://www.w3.org/2000/svg', wires = $('.wires'), mkS = (t, c) => { const e = document.createElementNS(NS, t); if (c) e.setAttribute('class', c); wires.append(e); return e; };
const tags = $$('.tags li').map(li => ({ li, g: li.dataset.g, r: +li.dataset.r, z: +li.dataset.z, s: +li.dataset.s, s0: +li.dataset.s, p: mkS('path'), c: mkS('circle') }));
tags.forEach(t => { t.li.classList.add(t.s < 0 ? 'l' : 'r'); t.c.setAttribute('r', 3); });
const anchors = { esc: () => [E[0] - 1.6, E[1] - 1.2, .9], ruby: () => [P[0] - .75, P[1] + .75, .8], hair: g => [B[0] + .4, B[1] + 2.2, 2.9 + g.bal.position.z] };
const tags2 = $$('.tags2 li').map((li, i) => ({ li, k: li.dataset.a, i, p: mkS('path'), c: mkS('circle') })); tags2.forEach(t => t.c.setAttribute('r', 3));
const gl = { p: mkS('path', 'ring'), c: mkS('circle') };
const hide = t => { if (t.on !== 0) { t.on = 0; if (t.li) t.li.style.opacity = 0; t.p.style.display = t.c.style.display = 'none'; } };
const show = (t, k) => { if (!t.on) { t.p.style.display = t.c.style.display = ''; } t.on = 1; if (t.li) t.li.style.opacity = k.toFixed(3); };
const draw = (t, pts, k) => { // 앵커에서 라벨로 자라는 선
  let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l; } let rest = L * k, d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < seg.length && rest > 0; i++) { const f = Math.min(1, rest / seg[i]); d += `L${(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f).toFixed(1)} ${(pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f).toFixed(1)}`; rest -= seg[i]; }
  t.p.setAttribute('d', d); t.c.setAttribute('cx', pts[0][0].toFixed(1)); t.c.setAttribute('cy', pts[0][1].toFixed(1)); };

/* ===== 글자 연출 준비 ===== */
const gears = $$('.gears li').map(li => { const s = $('strong', li), t = s.textContent; s.setAttribute('aria-label', t); s.innerHTML = [...t].map(c => `<em aria-hidden="true">${c}</em>`).join(''); return { li, em: $$('em', s), d: $('div', li) }; });
const lns = $$('.ln i'), beatW = $$('.beat-copy h2 span'), specs = $$('.spec div'), h1s = $$('h1 span'), liftH = $('#lift h2'), trainH = $('#train h2');
let gi = -1; const flip = i => { if (i === gi) return; const dn = i > gi, old = gears[gi], nu = gears[i]; gi = i; if (still) { gears.forEach((g, j) => g.li.style.visibility = j === i ? 'visible' : 'hidden'); return; }
  if (old) { gsap.killTweensOf([...old.em, old.d]); gsap.to(old.em, { yPercent: dn ? -115 : 115, rotation: dn ? -8 : 8, duration: .34, ease: 'power3.in', stagger: .018, onComplete: () => { if (gears[gi] !== old) old.li.style.visibility = 'hidden'; } }); gsap.to(old.d, { opacity: 0, duration: .2 }); }
  if (nu) { nu.li.style.visibility = 'visible'; gsap.killTweensOf([...nu.em, nu.d]); gsap.fromTo(nu.em, { yPercent: dn ? 115 : -115, rotation: dn ? 9 : -9 }, { yPercent: 0, rotation: 0, duration: .75, ease: 'back.out(1.5)', stagger: .035, delay: old ? .22 : 0 }); gsap.fromTo(nu.d, { opacity: 0, x: 26 }, { opacity: 1, x: 0, duration: .55, ease: 'power3.out', delay: old ? .42 : .2 }); } };

/* ===== 포인터: 살짝 돌려 보기 ===== */
const ptr = { x: 0, y: 0, dx: 0, dy: 0, vx: 0, vy: 0, drag: null };
addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || ptr.drag) { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; } if (ptr.drag) { ptr.ox = clamp(ptr.o0x + (e.clientX - ptr.drag[0]) / innerWidth * 2.4, -.75, .75); ptr.oy = clamp(ptr.o0y + (e.clientY - ptr.drag[1]) / innerHeight * .8, -.3, .3); } }, { passive: true });
ptr.ox = ptr.oy = 0;
addEventListener('pointerdown', e => { if (e.target.closest('button,label,a,fieldset')) return; ptr.drag = [e.clientX, e.clientY]; ptr.o0x = ptr.ox; ptr.o0y = ptr.oy; }, { passive: true });
const rel = () => { ptr.drag = null; ptr.ox = ptr.oy = 0; if (matchMedia('(pointer:coarse)').matches) ptr.x = ptr.y = 0; }; addEventListener('pointerup', rel); addEventListener('pointercancel', rel); document.addEventListener('mouseleave', () => { ptr.x = ptr.y = 0; });

/* ===== 다이얼 색 ===== */
$$('.dyes input').forEach(i => i.addEventListener('change', () => { html.style.setProperty('--dial', DIALS[i.value][1]); if (G3) { G3.w.setDial(i.value); gsap.to(G3.w.dialU.uW, { value: 1, duration: still ? .01 : 1.25, ease: 'power2.inOut', onUpdate: () => dirty = true }); } }));

/* ===== 용두 감기 ===== */
const crown = $('.crown'), bar = $('.bar i'), pw = $('#pw'); let wind = { v: 0, y: 0, on: false, teeth: 0 };
const setPw = () => { const p = G3.w.st.power; bar.style.transform = `scaleX(${(p / 45).toFixed(4)})`; const h = Math.floor(p), m = Math.floor((p - h) * 6) * 10; pw.textContent = p >= 44.99 ? '45시간' : `${h}시간${m ? ` ${m}분` : ''}`; };
const turn = a => { if (!G3) return; const st = G3.w.st; if (a > 0) { if (st.power >= 45) a *= .04; st.crown += a; const dr = a * 14 / 48; if (st.power < 45) { st.ratchet += dr; st.power = Math.min(45, st.power + dr / (Math.PI * 2) * 7); } } else st.crown += a; const k = Math.floor(st.ratchet * 48 / (Math.PI * 2)); if (k !== wind.teeth) { wind.teeth = k; tick(k & 1, .9); } setPw(); crown.classList.add('used'); dirty = true; };
crown.addEventListener('pointerdown', e => { crown.setPointerCapture(e.pointerId); wind.on = true; wind.y = e.clientY; wind.v = 0; e.preventDefault(); });
crown.addEventListener('pointermove', e => { if (!wind.on) return; const d = (wind.y - e.clientY) * .06; wind.y = e.clientY; wind.v = d * .6 + wind.v * .4; turn(d); });
const wrel = () => wind.on = false; crown.addEventListener('pointerup', wrel); crown.addEventListener('pointercancel', wrel);
crown.addEventListener('keydown', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); wind.v = e.key === 'ArrowUp' ? .32 : -.32; } });

/* ===== 매 프레임 ===== */
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), cr = new THREE.Vector3(), look = new THREE.Vector3(), Lp = {}; GR.forEach(k => Lp[k] = { z: 0, v: 0 });
const KS = { crystal: [70, .62], bezel: [80, .6], hands: [150, .42], dial: [90, .52], motion: [130, .5], bridges: [95, .55], bal: [110, .48], esc: [150, .5], train: [120, .55], barrel: [80, .6], plate: [60, .7], case: [60, 1] };
const proj = (x, y, z) => { V.set(x, y, z).project(G3.cam); return [(V.x * .5 + .5) * W, (-V.y * .5 + .5) * G3.H, V.z]; };
let last = 0, prog = null, lag = 0, slowV = 1, lastBeat = 0, intro = 0, scrollYc = scrollY, visible = true, slowF = 0, tsec = 0;
addEventListener('scroll', () => { scrollYc = scrollY; }, { passive: true });

function texts(t) {
  const L = i => t - i;
  pins.forEach((p, i) => { const q = 1 - H / hs[i], o = i === 6 ? 1 : 1 - sm(q + .02, q + (1 - q) * .55, L(i)); if (p.o !== o) { p.o = o; p.style.opacity = o; } });
  { const k = L(0); h1s.forEach((e, i) => { const q = sm(.5 + i * .06, .8 + i * .06, k); e.style.clipPath = q > .001 ? `circle(${(1 - q) * 78}% at ${50 - q * 60}% ${52 + q * 10}%)` : ''; }); }
  { const k = L(1); lns.forEach((e, i) => { const q = 1 - sm(-.32 + i * .1, -.02 + i * .1, k); e.style.transform = `translateX(${(q * 104).toFixed(2)}%)`; }); }
  { const k = L(2); liftH.style.opacity = sm(-.15, .02, k) * (1 - sm(.12, .19, k)); }
  { const k = L(3); trainH.style.opacity = sm(-.05, .03, k); flip(k > -.1 && k < .98 ? clamp(Math.floor((k + .02) / .15), 0, 4) : -1); }
  { const k = L(6); specs.forEach((e, i) => { const q = sm(.18 + i * .035, .34 + i * .035, k); e.style.setProperty('--k', q.toFixed(3)); e.style.opacity = sm(.24 + i * .035, .36 + i * .035, k); }); $('.end-copy').style.opacity = sm(-.08, .1, k); }
}
const pins = $$('.pin');
let beatN = 0;
function beatWords(t, bumped) { const k = t - 4; if (k < -.12 || k > .95) { if (beatN && !still) { beatN = 0; beatW.forEach(e => e.style.opacity = 0); } return; } if (bumped && beatN < beatW.length) { const e = beatW[beatN++]; e.style.opacity = 1; gsap.fromTo(e, { rotation: -7, y: -14 }, { rotation: 0, y: 0, duration: .5, ease: 'elastic.out(1.2,.35)' }); } }

function overlay(t) {
  const g = G3.w.G, k2 = t - 2; cr.setFromMatrixColumn(G3.cam.matrixWorld, 0); const al = Math.hypot(cr.x, cr.y) || 1; const rx = cr.x / al, ry = cr.y / al;
  const xl = small ? 112 : W * (W < 860 ? .25 : .26), xr = W - xl; const colY = { '-1': -99, 1: -99 };
  tags.forEach((t0, i) => { const q = t0; q.s = small ? 1 : q.s0; const a = sm(.14 + i * .016, .22 + i * .016, k2) * (1 - sm(.60, .66, k2)); if (a <= 0) return hide(q); show(q, sm(.55, 1, a));
    const p = q.g === 'hands' ? proj(rx * 3, ry * 3, q.z + g.hands.position.z) : q.g === 'bal' ? proj(B[0] + rx * 4.4, B[1] + ry * 4.4, q.z + g.bal.position.z) : proj(rx * q.r * q.s, ry * q.r * q.s, q.z + g[q.g].position.z);
    const x = q.s < 0 ? xl : xr; let y = p[1] - (small ? 0 : 0); const mn = small ? 30 : 66; y = Math.max(y, colY[q.s] + mn); colY[q.s] = y; const b = x - q.s * -12; const lx = q.s < 0 ? x + 10 : x - 10;
    draw(q, [p, [lx + (p[0] - lx) * .35, y], [lx, y]], a); q.li.style.transform = `translate3d(${q.s < 0 ? x - (small ? 96 : W < 860 ? 172 : 230) : x}px,${(y - 12).toFixed(1)}px,0)`; });
  // 트레인: 숫자에서 바퀴로
  const k3 = t - 3; if (k3 > .0 && k3 < .76 && gi >= 0) { const p = [U, O, T, F, E][gi], z = [1.6, 2, 1, 1.5, .8][gi], r = [7.3, 5.3, 4.6, 4.5, 2.3][gi]; const a = sm(0, .05, k3) * (1 - sm(.72, .76, k3)); show(gl); gl.c.style.display = 'none'; gl.p.style.opacity = a; let d = ''; for (let i = 0; i <= 80; i++) { const f = i / 80 * Math.PI * 2, q = proj(p[0] + Math.cos(f) * (r + .5), p[1] + Math.sin(f) * (r + .5), z); d += (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); } gl.p.setAttribute('d', d); } else hide(gl);
  // 이스케이프먼트 이름표
  const k4 = t - 4; tags2.forEach(q => { const a = q.k === 'hair' ? sm(.40, .47, k4) * (1 - sm(.62, .67, k4)) : sm(.04 + q.i * .04, .12 + q.i * .04, k4) * (1 - sm(.20, .25, k4)); if (a <= 0) return hide(q); show(q, sm(.6, 1, a)); const p = proj(...anchors[q.k](g)), dx = small ? [26, -40, 40][q.i] : [70, -90, 110][q.i], dy = small ? [60, -64, -70][q.i] : [110, -130, -90][q.i]; const e = [p[0] + dx, p[1] + dy]; draw(q, [p, e], a); q.li.style.transform = `translate3d(${e[0].toFixed(1)}px,${(e[1] + (dy < 0 ? -28 : 4)).toFixed(1)}px,0) translateX(-50%)`; });
  // 용두 손잡이
  const k5 = t - 5; if (k5 > -.06 && k5 < .62) { const p = proj(22.1, 0, 4.6); crown.style.visibility = 'visible'; crown.style.opacity = sm(-.06, .02, k5) * (1 - sm(.55, .62, k5)); crown.style.transform = `translate3d(${clamp(p[0], 40, W - 40).toFixed(1)}px,${p[1].toFixed(1)}px,0)`; } else crown.style.visibility = 'hidden';
}

function frame(now) {
  if (!still) requestAnimationFrame(frame); if (!visible || document.hidden) { last = now; return; }
  const raw = Math.min(1, (now - last) / 1000 || .016); last = now; const dt = Math.min(raw, .6); tsec += dt;
  tickText(); const { w, cam, sun } = G3;
  const goal = still ? stillT(mapT(scrollYc)) : mapT(scrollYc); if (prog === null) prog = goal; prog += (goal - prog) * (still ? 1 : 1 - Math.exp(-dt * 7.5)); if (Math.abs(goal - prog) < 1e-5) prog = goal;
  tl.time(prog);
  // 시계의 시간: 슬로모션이 끝나면 밀린 만큼 따라잡는다
  slowV = S.slow; lag += dt * (1 - slowV); if (slowV > .98 && lag > 0) lag = Math.max(0, lag - (lag * 2.4 + .4) * dt); const mt = secNow() - lag;
  if (Math.abs(wind.v) > .002 && !wind.on) { turn(wind.v * Math.min(1, dt * 40)); wind.v *= Math.exp(-dt * 7); }
  const am = (118 + 112 * w.st.power / 45) * Math.PI / 180; w.drive(mt, am);
  const bump = w.st.beat !== lastBeat && w.st.w > -.35; if (bump) { lastBeat = w.st.beat; tick(lastBeat & 1, slowV < .5 ? .8 : .45); }
  // 부품: 무게가 다른 스프링으로 따라간다
  intro = still ? 1 : Math.min(1, intro + dt / 1.5); const iq = 1 - gsap.parseEase('power3.out')(intro);
  GR.forEach((k, i) => { const s = Lp[k], [ks, z] = KS[k]; let g = S['z_' + k]; if (iq > 0 && prog < 1) g += iq * (12 - i) * 1.5; if (still) { s.z = g; } else { let n = Math.ceil(dt / .008); const h = dt / n; while (n--) { s.v += ((g - s.z) * ks - s.v * 2 * z * Math.sqrt(ks)) * h; s.z += s.v * h; } } if (S['z_' + k] === 0 && s.z < 0) { s.z = 0; s.v = Math.abs(s.v) * .22; } w.G[k].position.z = s.z; w.G[k].visible = s.z < 125; });
  w.mGl.envMapIntensity = S.gl; w.mGe.opacity = .16 + .22 * S.gl;
  // 바퀴 강조
  w.wheels.forEach(([, m], i) => { const on = S.act < -.5 || S.act > 5 ? 1 : clamp(1.45 - Math.abs(S.act - i) * .9, .5, 1.4); m.envMapIntensity += (on - m.envMapIntensity) * (1 - Math.exp(-dt * 9)); });
  // 카메라
  const kx = still ? 0 : ptr.x * .10 + ptr.ox, ky = still ? 0 : ptr.y * .06 + ptr.oy, sp = 1 - Math.exp(-dt * 5); ptr.dx += (kx - ptr.dx) * sp; ptr.dy += (ky - ptr.dy) * sp;
  const br = still ? 0 : 1, az = S.az - ptr.dx + Math.sin(tsec * .23) * .022 * br, el = clamp(S.el + ptr.dy + Math.sin(tsec * .31 + 1) * .012 * br, .12, 1.56), ds = S.dist * (1 + iq * .16);
  const ce = Math.cos(el), se = Math.sin(el), sa = Math.sin(az), ca = Math.cos(az); cam.up.set(-se * sa, se * ca, ce); look.set(S.tx, S.ty, S.tz); cam.position.set(look.x + ds * ce * sa, look.y - ds * ce * ca, look.z + ds * se); cam.lookAt(look);
  cam.fov = S.fov; cam.near = Math.max(1, ds * .06); cam.far = ds * 4 + 260; cam.updateProjectionMatrix(); cam.projectionMatrix.elements[8] = -S.sx; cam.projectionMatrix.elements[9] = -S.sy; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
  V2.set(S.fx, S.fy, S.fz).applyMatrix4(cam.matrixWorldInverse); const focus = Math.max(2, -V2.z);
  G3.envRot.set(0, 0, S.env * .55 + Math.sin(tsec * .27) * .10 * br - ptr.dx * .8 + iq * -1.1);
  const sh = S.sh, sc = sun.shadow.camera; sun.target.position.set(S.tx, S.ty, S.tz); sun.position.set(S.tx - 42, S.ty + 46, S.tz + 92); sun.target.updateMatrixWorld(); if (sc.right !== sh) { sc.left = sc.bottom = -sh; sc.right = sc.top = sh; sc.near = 10; sc.far = 260; sc.updateProjectionMatrix(); } sun.shadow.normalBias = .012 + sh * .0009; sun.shadow.radius = clamp(90 / sh, 2, 6);
  G3.post.render(G3.scene, cam, { focus, amp: S.amp * (small ? .85 : 1), time: tsec, veil: [S.ve, S.vs, mode === 'desk' ? 0 : 1, S.vw] });
  overlay(prog); if (!still) { texts(prog); beatWords(prog, bump); }
  // 느리면 해상도를 한 단계씩 낮춘다
  if (!still && raw < .5) { slowF = raw > .026 ? slowF + 1 : Math.max(0, slowF - 2); if (slowF > 70 && dprCap > .6) { slowF = 0; dprCap *= .82; layout(); } }
}
const stillT = t => { const i = Math.floor(t), q = t - i; const rest = [0, 1.3, 2.35, 3 + clamp(Math.floor(q / .15) * .15 + .08, .08, .7), 4.15, 5.2, 6.5]; return rest[i]; };

layout(); new ResizeObserver(() => layout()).observe(document.body); addEventListener('resize', layout);
if (G3) {
  try {
    if (still) { html.classList.add('gl'); let q = 0; const go = () => { cancelAnimationFrame(q); q = requestAnimationFrame(n => { frame(n); flip(prog >= 2.9 && prog < 3.95 ? clamp(Math.floor((prog - 3 + .02) / .15), 0, 4) : -1); }); }; addEventListener('scroll', go, { passive: true }); addEventListener('resize', go); $$('.dyes input').forEach(i => i.addEventListener('change', () => setTimeout(go, 60))); setInterval(go, 20000); go(); document.fonts.ready.then(() => { G3.w.print(); go(); }); }
    else { beatW.forEach(e => e.style.opacity = 0); requestAnimationFrame(n => { last = n; frame(n); html.classList.add('gl'); }); document.fonts.load('500 40px Hahmlet', '느루그믐').then(() => G3.w.print()).catch(() => { }); }
    G3.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); visible = false; html.classList.remove('gl'); }); G3.canvas.addEventListener('webglcontextrestored', () => { visible = true; html.classList.add('gl'); });
    setPw();
  } catch (e) { console.warn(e); G3 = null; }
}
if (!G3) { html.classList.remove('js', 'gl'); const hands = () => { tickText(); const s = secNow(); $('#sh').setAttribute('transform', `rotate(${(s / 120) % 360})`); $('#sm').setAttribute('transform', `rotate(${(s / 10) % 360})`); }; hands(); setInterval(hands, 1000); html.classList.add('plain'); }
