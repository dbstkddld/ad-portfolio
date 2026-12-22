import { Player, prepareKit, TRACKS, renderTest, hurry, kitReady } from './audio.js';
import { Glass, WEATHER } from './glass.js';
import { paintDisc, buildTape, buildScore, buildRings } from './package.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, gsap = window.gsap, phone = () => innerWidth <= 640, touch = matchMedia('(pointer:coarse)').matches;
if (calm) root.classList.add('calm'); const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
gsap?.registerPlugin(ScrollTrigger, CustomEase); gsap?.ticker.lagSmoothing(0);
if (gsap) { CustomEase.create('drop', 'M0,0 C0.4,0 0.62,0.6 0.72,1 0.8,0.9 0.86,0.94 0.9,1 0.94,0.985 0.97,0.99 1,1'); CustomEase.create('settle', 'M0,0 C0.14,0 0.24,0.72 0.36,1.04 0.5,1.12 0.66,0.985 1,1'); }

/* ---------- 유리 ---------- */
let glass = null; const SIGN = '노래연습장칼국수물끄럼전당포우산리다방여인숙기원만화가게약밤쌀장마분식골목슈퍼백조세탁늦은해소나전파사속셈영어당구주차금지배달택시수음반6번비내동↔ ';
const state = { cur: 0, zone: 'hero', playing: false, jumping: false };
async function bootGlass() {
  await Promise.race([Promise.all(['Black Han Sans', 'Do Hyeon', 'Jua'].map(f => document.fonts.load(`40px "${f}"`, SIGN))), new Promise(r => setTimeout(r, 3500))]).catch(() => { });
  glass = new Glass($('#glass'), { dprMax: touch ? 1.5 : 1.75, still: calm }); root.classList.add('gl');
}
const titleBox = el => { const p = el.closest('.pin').getBoundingClientRect(), r = el.getBoundingClientRect(); return [r.left - p.left, r.top - p.top, r.width, r.height]; };
function writeTitle(el, delay = 0) { const t = el.dataset.write, dense = [...t].length > 2; glass.writeOn(t, titleBox(el), { delay, weight: dense ? .074 : .088, vertical: el.closest('.hero') && innerHeight > innerWidth * 1.2 }); }
function captureCover() { // 표지: 지금 창의 한가운데를 정사각형으로 오려 낸다
  const c = $('#cover'), g = $('#glass'), x = c.getContext('2d'), k = g.width / innerWidth, b = glass.bre, s = Math.min(g.width, g.height * .92, Math.max(b[2], b[3]) * 2.15 * glass.cssH * k), cx = b[0] * glass.cssH * k, cy = (1 - b[1]) * glass.cssH * k;
  x.drawImage(g, Math.max(0, Math.min(g.width - s, cx - s / 2)), Math.max(0, Math.min(g.height - s, cy - s / 2)), s, s, 0, 0, 800, 800);
}
const paper = () => { const x = $('#cover').getContext('2d'); x.fillStyle = '#12393b'; x.fillRect(0, 0, 800, 800); x.fillStyle = '#e8452c'; x.beginPath(); x.arc(400, 400, 150, 0, 7); x.fill(); };

/* ---------- 장면과 구역 ---------- */
let sceneT = 0, scenePending = -1;
function setScene(i, now) { if (!glass || i === glass.scene) return after(i); clearTimeout(sceneT); scenePending = i; sceneT = setTimeout(() => { scenePending = -1; glass.go(i, calm); after(i); if (calm) redraw(); }, now ? 0 : 130); }
function after(i) { // 구역에 맞는 글씨
  if (!glass) return; const z = state.zone, lag = glass.tr < 1 ? glass.trDur * .62 : .15; glass.release();
  if (z === 'hero') writeTitle($('.hero .ink'), lag); else if (typeof z === 'number' && z === i) writeTitle($(`#ch${z + 1} .ink`), lag);
  if (calm) redraw();
}
function enter(z) {
  if (state.zone === z && state.ready) return; const old = state.zone; state.zone = z; state.ready = true; if (state.jumping && z !== state.target) return;
  const text = z === 'album' || z === 'package' || z === 'credits'; if (glass) { glass.veilT = z === 'album' ? .92 : z === 'package' ? .7 : 0; glass.darkT = z === 'album' ? .42 : z === 'package' ? .36 : z === 'credits' && calm ? .42 : z === 3 ? .16 : z === 1 ? .1 : 0; glass.focusT = z === 'hero' ? 1 : text ? 1.3 : .85; }
  if (typeof z === 'number') { select(z); if (state.playing && player.track !== z) cue(z); setScene(z, old !== 'hero' && !state.jumping ? false : true); }
  else if (z === 'credits') setScene(1); else setScene(state.cur);
  $$('.ch').forEach((s, k) => lines[k]?.(k === z)); if (state.jumping && z === state.target) state.jumping = false;
}
function select(i) { state.cur = i; $('[data-now]').textContent = TRACKS[i].title; $$('.list li').forEach((l, k) => l.classList.toggle('on', k === i && state.playing)); tick(0); }

/* ---------- 재생 ---------- */
let ctx = null, player = null, pumpId = 0, kit = null;
const kitSoon = () => kit ||= prepareKit();
const cue = i => { if (kitReady()) { player.start(i); player.pump(); } }; // 악기가 아직이면 play()가 준비를 마친 뒤 지금 곡부터 튼다
async function play(i = state.cur, bar = 0) {
  if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); player = new Player(ctx, onSound); player.setVolume($('#vol').value / 100); player.wetness = $('#rain').value / 100; }
  ctx.resume(); state.playing = true; ui(); $$('[data-play-label]').forEach(e => e.textContent = '악기를 꺼내는 중'); hurry.on = true; await kitSoon(); if (!state.playing) return ui(); if (!bar) i = state.cur; clearTimeout(play.t); player.setVolume($('#vol').value / 100);
  if (!player.cur || player.track !== i || bar) player.start(i, bar); select(i); if (glass) glass.aliveT = 1; clearInterval(pumpId); pumpId = setInterval(() => player.pump(document.hidden ? 2.4 : .7), document.hidden ? 200 : 60); player.pump(); ui();
}
function pause() { state.playing = false; if (glass) glass.aliveT = 0; if (player) { player.master.gain.setTargetAtTime(0, ctx.currentTime, .08); clearTimeout(play.t); play.t = setTimeout(() => { if (!state.playing) ctx.suspend(); }, 420); } ui(); }
const toggle = () => state.playing ? pause() : play(typeof state.zone === 'number' ? state.zone : state.cur);
function ui() { root.classList.toggle('playing', state.playing); $('.player [data-play]').setAttribute('aria-label', state.playing ? '일시 정지' : '재생'); $$('[data-play-label]').forEach(e => e.textContent = state.playing ? '빗소리 끄기' : '빗소리 켜기'); $$('.list li').forEach((l, k) => l.classList.toggle('on', k === state.cur && state.playing)); }
function change(i, scroll) {
  i = (i + 6) % 6; select(i); if (state.playing) cue(i); const inCh = typeof state.zone === 'number';
  if (scroll || inCh) { state.jumping = true; state.target = i; clearTimeout(change.t); change.t = setTimeout(() => { if (state.jumping) { state.jumping = false; } }, 900); jump(`#ch${i + 1}`, 24, () => enter(i)); } else if (state.zone !== 'credits') setScene(i, true);
}
let beat = 0;
function onSound(e) {
  if (e.type === 'end') { const n = (state.cur + 1) % 6; if (typeof state.zone === 'number') change(n); else { select(n); player.start(n); if (state.zone !== 'credits') setScene(n, true); } return; }
  if (!glass || calm || document.hidden) return; if (e.type === 'note') glass.note(e.m, e.v); else if (e.type === 'drip') glass.drip(e.x, e.v); else if (e.type === 'kick') { glass.kick(e.v); beat = Math.max(beat, e.v); } else if (e.type === 'thunder') glass.thunder(e.v); else if (e.type === 'tap') { glass.hit((.2 + Math.random() * .6) * glass.asp, .3 + Math.random() * .55, .5 + e.v); glass.spawn(); } else if (e.type === 'snare') for (let i = 0; i < 5; i++) glass.spawn();
}
function tick() { const t = TRACKS[state.cur], p = player?.cur && player.track === state.cur ? Math.min(t.dur, player.position) : 0; $('[data-time]').textContent = `${mmss(p)} / ${mmss(Math.round(t.dur))}`; $('.seek i').style.transform = `scaleX(${p / t.dur})`; return p / t.dur; }
$$('[data-play]').forEach(b => b.addEventListener('click', toggle)); $('[data-prev]').onclick = () => change(state.cur - 1); $('[data-next]').onclick = () => change(state.cur + 1);
$$('[data-track]').forEach(b => b.onclick = () => { const i = +b.dataset.track; select(i); play(i); change(i, true); });
$('.seek').onclick = e => { const f = e.clientX / innerWidth; if (e.detail === 0) return; play(state.cur, Math.floor(f * TRACKS[state.cur].bars) || 0); };
$('.hero').addEventListener('click', e => { if (!state.playing && !ctx && !e.target.closest('button,a')) play(); }); // 첫 클릭은 유리 어디든
const knob = (el, f) => { const s = () => { el.style.setProperty('--v', el.value + '%'); el.style.setProperty('--k', el.value / 100); f(el.value / 100); }; el.addEventListener('input', s); s(); };
knob($('#rain'), v => { if (glass) glass.intensity = v; player?.setRain(v); }); knob($('#vol'), v => { if (state.playing) player?.setVolume(v); });
$('.more').onclick = e => { const o = $('.knobs').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); };

/* ---------- 스크롤 ---------- */
let lenis = null; if (window.Lenis && !calm) { lenis = new Lenis({ lerp: .11, anchors: false }); lenis.on('scroll', () => window.ScrollTrigger?.update()); }
function jump(sel, off = 0, done) { const el = $(sel), y = el.getBoundingClientRect().top + scrollY + (off / 100) * innerHeight; if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo({ top: y, behavior: 'instant' }); requestAnimationFrame(() => { window.ScrollTrigger?.update(); done?.(); }); }
$$('.top a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); a.dataset.ch ? change(0, true) : jump(a.getAttribute('href'), a.hash === '#package' ? 40 : 0); }));

// 곡마다 다른 방식으로 들어오는 노랫말
const lines = [];
function setupLines() {
  const L = i => $$(`#ch${i + 1} .lyric span`), M = i => $(`#ch${i + 1} .memo`), D = i => WEATHER[i].enter && glass ? .55 : .1;
  const reg = (i, make) => { const tl = gsap.timeline({ paused: true }); make(tl, L(i), M(i)); lines[i] = on => { if (on) tl.delay(0).restart(true); else if (tl.progress() > 0) gsap.to(tl, { time: 0, duration: .35, ease: 'power2.in', overwrite: true }); }; };
  const memo = (tl, m, at) => tl.fromTo(m, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'power2.out' }, at);
  reg(0, (tl, s, m) => { s.forEach((e, k) => tl.fromTo(e, { autoAlpha: 0, yPercent: -260, scaleY: 1.9, transformOrigin: '50% 100%' }, { autoAlpha: 1, yPercent: 0, scaleY: 1, duration: .85, ease: 'drop' }, D(0) + .9 + (3 - k) * .17)); memo(tl, m, 2.4); });
  reg(1, (tl, s, m) => { s.forEach((e, k) => { split(e); tl.fromTo(e.children, { autoAlpha: 0, x: () => gsap.utils.random(-14, 14), y: () => gsap.utils.random(-22, -6) }, { autoAlpha: 1, x: 0, y: 0, duration: 1.7, ease: 'sine.out', stagger: { each: .055, from: 'random' } }, 1.2 + k * .85); }); memo(tl, m, 3.4); });
  lines[2] = on => gsap.to('#ch3 .memo', { autoAlpha: on ? 1 : 0, x: on ? 0 : 60, duration: on ? 1 : .3, delay: on ? 1.7 : 0, ease: 'power3.out', overwrite: true });
  const run = $('#ch3 .lyric'); gsap.fromTo(run, { x: () => innerWidth * .92 }, { x: () => -(run.scrollWidth - innerWidth * .3), ease: 'none', scrollTrigger: { trigger: '#ch3', start: 'top 60%', end: 'bottom 70%', scrub: .5, invalidateOnRefresh: true } });
  reg(3, (tl, s, m) => { let n = 0; s.forEach((e) => { split(e); [...e.children].forEach(c => { tl.fromTo(c, { autoAlpha: 0, y: '-2.6em' }, { autoAlpha: 1, y: 0, duration: .75, ease: 'drop' }, 1.3 + n * .13); n++; }); n += 2.5; }); memo(tl, m, 3); });
  reg(4, (tl, s, m) => { tl.fromTo('#ch5 .arc text', { autoAlpha: 0, rotation: k => k ? 24 : -24, svgOrigin: '500 500' }, { autoAlpha: 1, rotation: 0, duration: 1.7, ease: 'settle', stagger: -.35 }, 1.5); tl.fromTo(s, { autoAlpha: 0 }, { autoAlpha: 1, duration: .8, stagger: .35 }, 1.6); memo(tl, m, 2.6); });
  reg(5, (tl, s, m) => { tl.fromTo(s, { autoAlpha: 0 }, { autoAlpha: 1, duration: 2.6, ease: 'sine.inOut', stagger: 1 }, 2.2); memo(tl, m, 5.4); });
}
function split(e) { if (e.dataset.split) return; e.dataset.split = 1; const t = e.textContent; e.setAttribute('aria-label', t); e.textContent = ''; for (const c of t) { const s = document.createElement('i'); s.style.cssText = 'display:inline-block;font-style:normal;white-space:pre'; s.setAttribute('aria-hidden', 'true'); s.textContent = c; e.append(s); } }

const spin = { a: 0, v: 40 }; let turnTape = () => { };
function setupPackage() {
  paintDisc($('#disc')); turnTape = buildTape($('#tape')); buildScore($('.score')); const rings = buildRings($('.rings')), folds = $$('.score svg'); turnTape(0, 0);
  const shut = k => { const f = 1 - k; folds.forEach((s, i) => { const a = (i % 2 ? 1 : -1) * (86 * f + 17 * k); s.style.transform = `perspective(900px) rotateY(${a}deg)`; const w = s.clientWidth || s.getBoundingClientRect().width; s.style.marginRight = `${-(1 - Math.cos(a * Math.PI / 180)) * shut.w}px`; s.querySelector('.sh').setAttribute('opacity', (i % 2 ? .34 : .05) * (.55 + f * .45)); }); };
  const size = () => { shut.w = $('.score').clientHeight * 150 / 260; }; size(); addEventListener('resize', size);
  const u = () => Math.min(innerWidth * (innerWidth <= 640 ? .021 : innerWidth <= 900 ? .0162 : .01), innerHeight * (innerWidth <= 640 ? .0102 : innerWidth <= 900 ? .0112 : .0155)), sm = innerWidth <= 900;
  const P = sm ? { sl: -4, disc: [6, 5], tape: 9.5, score: -23 } : { sl: 1, disc: [15, 7], tape: 34, score: -25 };
  const end = () => ({ sleeve: { x: P.sl * u(), rotation: -2.2 }, tape: { x: P.tape * u(), y: 0, rotation: 0 }, }); const Y = () => { const s = $('.sleeve'); return (s.offsetTop + s.offsetHeight / 2) - ($('.disc').offsetTop + $('.disc').offsetHeight / 2); };
  if (calm || !gsap) { shut(1); if (gsap) { gsap.set('.sleeve', end().sleeve); gsap.set('.disc', { x: (P.sl + 17) * u(), y: Y() }); gsap.set('.tape', end().tape); gsap.set('.score', { x: P.score * u() }); } gsap?.set(rings, { opacity: 0 }); return; }
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#package', start: 'top 45%', end: 'bottom bottom', scrub: .6, invalidateOnRefresh: true } }), cap = (n, a, b) => { tl.fromTo(`.cap${n}`, { autoAlpha: 0, clipPath: 'inset(-60px -90px 260px -90px)', y: 26 }, { autoAlpha: 1, clipPath: 'inset(-60px -90px -60px -90px)', y: 0, duration: .06, ease: 'power2.out' }, a); if (b) tl.to(`.cap${n}`, { autoAlpha: 0, y: -30, duration: .04, ease: 'power2.in' }, b); };
  // 물결이 번지다가 소릿골이 된다
  gsap.set('.sleeve', { yPercent: 128, rotation: 5 }); gsap.set('.tape', { y: () => -innerHeight * 1.05, rotation: -24 }); gsap.set('.score', { autoAlpha: 0 }); const f = { k: 0 }; shut(0);
  rings.forEach((c, i) => { const r = +c.getAttribute('r'); tl.fromTo(c, { attr: { r: 0 }, opacity: 0 }, { attr: { r: r * 2.35 }, opacity: .85, duration: .13, ease: 'power2.out' }, (12 - i) * .006); tl.to(c, { attr: { r }, opacity: .5, duration: .09, ease: 'power3.inOut' }, .13 + i * .002); tl.to(c, { opacity: 0, duration: .03 }, .225); });
  tl.fromTo('.disc', { clipPath: 'circle(0% at 50% 50%)', scale: 1.16 }, { clipPath: 'circle(51% at 50% 50%)', scale: 1, duration: .1, ease: 'power2.inOut' }, .14); tl.set('.disc', { clipPath: 'none' }, .245); tl.fromTo('.sill-top', { yPercent: 105 }, { yPercent: 0, duration: .1, ease: 'power3.out' }, .2);
  tl.to('.disc', { x: () => (sm ? 7 : 25) * u(), y: Y, duration: .13, ease: 'power2.inOut' }, .27); tl.to('.sleeve', { yPercent: 0, x: () => (sm ? -8 : 6) * u(), rotation: -2.2, duration: .14, ease: 'back.out(1.25)' }, .3); cap(1, .36, .55);
  tl.to('.disc', { x: () => (P.sl + (sm ? 9 : 9)) * u(), duration: .12, ease: 'power2.inOut' }, .54); tl.to('.sleeve', { x: () => P.sl * u(), rotation: -2.2, duration: .12, ease: 'power2.inOut' }, .54); tl.to('.tape', { y: 0, x: () => P.tape * u(), rotation: 0, duration: .14, ease: 'drop' }, .56); cap(2, .6, .76);
  tl.fromTo('.score', { autoAlpha: 0, x: () => (P.score + 6) * u(), y: 60 }, { autoAlpha: 1, x: () => P.score * u(), y: 0, duration: .05, ease: 'power2.out' }, .74); if (sm) tl.to('.tape', { x: () => 48 * u(), rotation: 14, duration: .1, ease: 'power2.in' }, .72); tl.to(f, { k: 1, duration: .15, ease: 'back.out(1.3)', onUpdate: () => shut(f.k) }, .78); cap(3, .81); tl.to({}, { duration: .06 }, .94);
}

/* ---------- 손가락 ---------- */
let last = null; const move = (x, y, r) => { if (!glass || glass.scene < 0) return; glass.tpx = x / innerWidth * 2 - 1; glass.tpy = 1 - y / innerHeight * 2; if (calm) return; if (last && Math.hypot(x - last[0], y - last[1]) < innerHeight * .4) glass.wipe(last[0], last[1], x, y, r); last = [x, y]; };
addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { if (e.target.closest?.('.player,.top')) { last = null; return; } move(e.clientX, e.clientY, e.buttons ? .042 : .026); } }, { passive: true });
addEventListener('touchstart', () => { last = null; }, { passive: true }); addEventListener('touchmove', e => { const t = e.touches[0]; if (!e.target.closest?.('.player')) move(t.clientX, t.clientY, .032); }, { passive: true }); document.addEventListener('pointerleave', () => { last = null; });
$('.finger').addEventListener('submit', e => { e.preventDefault(); const w = [...$('#word').value.trim() || '보고 싶어'].filter(c => c === ' ' || (c >= '가' && c <= '힣') || (c >= 'ㄱ' && c <= 'ㅎ')).join('').trim(), m = $('.msg'); if (!w) { m.textContent = '이 손가락은 한글만 쓸 줄 압니다. 한글로 적어 주세요.'; return; } m.textContent = '유리가 다시 흐려지면 글씨도 사라집니다.'; document.activeElement?.blur(); if (glass) { jump('#credits'); const P = innerWidth < innerHeight; setTimeout(() => { glass.writeOn(w, P ? [innerWidth * .07, innerHeight * .13, innerWidth * .86, innerHeight * .34] : [innerWidth * .1, innerHeight * .12, innerWidth * .8, innerHeight * .42], { weight: .074, delay: .2 }); if (calm) redraw(); }, 60); } });

/* ---------- 매 프레임 ---------- */
let prev = 0, slow = 0, n = 0, packOn = false, uiT = 0; const redraw = () => { if (glass && calm) { glass.breK = glass.breT; glass.veil = glass.veilT; glass.dark = glass.darkT; glass.frame(.001); glass.frame(.001); } };
function loop(ms) {
  requestAnimationFrame(loop); const dt = Math.max(0, Math.min(.25, (ms - prev) / 1000 || 0)); prev = ms; lenis?.raf(ms); if (document.hidden) return; beat *= Math.exp(-dt * 7); uiT += dt;
  if (glass) { if (typeof state.zone === 'number' || state.zone === 'hero') { const h = innerHeight; glass.dollyT = prog; } else if (state.zone === 'credits') glass.darkT = .08 + .5 * Math.min(1, Math.max(0, (prog - .3) * 2.2)); // 느린 기기는 해상도를 낮춘다 (장면 전환 중에는 미룬다)
    if (ms > 6000) { slow += dt; if (++n >= 50 && glass.tr >= 1) { const a = slow / n; if (a > .027 && glass.q > .6) { glass.q = glass.q > .9 ? .78 : .6; glass.resize(); } n = slow = 0; } } glass.frame(dt); }
  const p = uiT > .2 ? (uiT = 0, state.p = tick()) : state.p || 0; root.style.setProperty('--beat', beat.toFixed(2)); if (packOn) { spin.v += ((state.playing ? 200 : 34) - spin.v) * Math.min(1, dt * 1.4); spin.a += spin.v * dt; $('#disc').style.transform = `rotate(${spin.a.toFixed(2)}deg)`; turnTape(p, -spin.a * .55); }
}
let prog = 0;
document.addEventListener('visibilitychange', () => { if (state.playing && player) { clearInterval(pumpId); pumpId = setInterval(() => player.pump(document.hidden ? 2.4 : .7), document.hidden ? 200 : 60); player.pump(2.4); } prev = performance.now(); });
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (!glass) return; const w = glass.w; glass.resize(); glass.frame(.016); if (glass.w !== w) after(glass.scene); }, 180); });

(async () => {
  if (gsap && !calm) setupLines(); try { setupPackage(); } catch (e) { console.error(e); } document.fonts.ready.then(() => { paintDisc($('#disc')); window.ScrollTrigger?.refresh(); });
  try { await bootGlass(); glass.intensity = $('#rain').value / 100; if (state.playing) glass.aliveT = 1; } catch (e) { root.classList.add('nogl'); root.classList.remove('gl'); glass = null; paper(); console.info('정지 화면으로 표시합니다:', e.message); }
  if (glass) { glass.go(0, true); glass.wipes.length = 0; const W = innerWidth, H = innerHeight, S = Math.min(W, H) * .92; glass.writeOn('장마', [W / 2 - S * .39, H * .36 - S * .1, S * .78, S * .4], { weight: .085 }); glass.breK = 1; glass.stepTitle(99); glass.frame(.02); glass.frame(.02); captureCover(); glass.go(1, true); glass.go(0, true); }
  // 구역 감지
  const zones = $$('[data-zone]').map(el => ({ el, z: /^\d$/.test(el.dataset.zone) ? +el.dataset.zone : el.dataset.zone })); let tops = []; const measure = () => { tops = zones.map(o => [o.el.offsetTop, o.el.offsetHeight]); }; measure(); addEventListener('resize', measure); document.fonts.ready.then(measure); new ResizeObserver(measure).observe(document.body);
  const see = () => { const y = scrollY + innerHeight * .55; let k = 0; tops.forEach(([t], i) => { if (y >= t) k = i; }); const [t, h] = tops[k]; prog = Math.max(0, Math.min(1, (scrollY - t) / Math.max(1, h - innerHeight))); enter(zones[k].z); const pk = tops[7]; packOn = scrollY + innerHeight > pk[0] && scrollY < pk[0] + pk[1]; }; addEventListener('scroll', see, { passive: true }); see(); if (glass && state.zone === 'hero' && !glass.title) after(0);
  select(state.cur); if (calm) { redraw(); lenis = null; } prev = performance.now(); calm ? 0 : requestAnimationFrame(loop); (window.requestIdleCallback || (f => setTimeout(f, 1200)))(() => setTimeout(() => { if (glass) { try { glass.atlas('river'); glass.atlas('yard'); } catch { } } kitSoon(); }, 1500));
})();
window.__jangma = { renderTest, state, get glass() { return glass; }, get player() { return player; } };
