(() => {
const S = STAGE, $ = s => document.querySelector(s), beats = [...document.querySelectorAll('.beat')], caps = beats.map(b => b.querySelector('.cap')), chain = $('.chain'), links = [...chain.children], root = document.documentElement;
const order = beats.map(b => b.dataset.step); S.steps.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
const INK = { hero: 'black', bi: 'white', byeo: 'white', byeol: 'white', bul: 'white', kung: 'white', heundeul: 'white', degul: 'white', g: 'white', n: 'white', o: 'white', jaechul: 'white', wareu: 'white', call: 'white' };
let tops = [], vh = 0;
const measure = () => { const y = scrollY; tops = beats.map(b => b.getBoundingClientRect().top + y); vh = innerHeight; const f = $('#play .cap'); S.playFloor = innerHeight - f.offsetHeight; };
const pick = () => { const y = scrollY + vh * .5; let i = 0; while (i < tops.length - 1 && tops[i + 1] <= y) i++; return i; };
S.onStep = (i, prev) => { caps.forEach((c, k) => c.classList.toggle('on', k === i)); const id = order[i]; root.style.setProperty('--ink', S.PAL[INK[id] || 'black']); root.style.setProperty('--nav', S.PAL[S.por ? { bul: 'black', mul: 'white', bi: 'black' }[id] || INK[id] || 'black' : INK[id] || 'black']); const w = links.findIndex(l => l.hash === '#' + id); chain.classList.toggle('on', w >= 0); links.forEach((l, k) => k === w ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current')); if (id === 'play') { S.typeFrom = null; spill.textContent = '쏟아 버리기'; } };

/* 소리: 나무토막과 북 */
let ac = null, on = false, last = 0;
S.sound = (k, n = 0) => { if (!on || !ac) return; const t = ac.currentTime; if (k === 'tok' && t - last < .035) return; last = t; const o = ac.createOscillator(), g = ac.createGain(), low = k !== 'tok', f = low ? (k === 'kung' ? 110 : 80) : [392, 440, 523, 587, 659, 784, 880][Math.abs(n | 0) % 7]; o.type = low ? 'sine' : 'triangle'; o.frequency.setValueAtTime(f * (low ? 1.6 : 1.25), t); o.frequency.exponentialRampToValueAtTime(low ? f * .38 : f, t + (low ? .18 : .025)); g.gain.setValueAtTime(low ? (k === 'kung' ? .7 : .25) : .16, t); g.gain.exponentialRampToValueAtTime(.001, t + (low ? .5 : .11)); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .6); };
$('#snd').onclick = e => { on = !on; try { ac ??= new (window.AudioContext || webkitAudioContext)(); ac.resume(); } catch { on = false; } e.currentTarget.textContent = on ? '소리 끄기' : '소리 켜기'; e.currentTarget.setAttribute('aria-pressed', on); if (on) S.sound('tok', 2); };

/* 입력 */
const txt = $('#txt'), spill = $('#spill');
const typeSet = v => { S.text = v; if (S.live?.step.id !== 'play') return; const r = txt.getBoundingClientRect(); S.typeFrom = { x: r.left + Math.min(r.width - 30, 30 + v.length * 26), y: r.top }; spill.textContent = '쏟아 버리기'; S.recast({ move: 'snap', dur: .6, stagger: .035, reuse: false }); if (S.rm) S.dirty = true; };
txt.addEventListener('input', () => typeSet(txt.value));
$('#form').addEventListener('submit', e => { e.preventDefault(); doSpill(); });
document.querySelectorAll('.sug button').forEach(b => b.onclick = () => { txt.value = b.textContent; typeSet(txt.value); });
const doSpill = () => { const L = S.live; if (L.step.id !== 'play') return; if (S.phys.items.size) { spill.textContent = '쏟아 버리기'; S.recast({ move: 'hop', stagger: .05 }); return; } if (!S.phys.start(S.playFloor)) return; S.actors.filter(a => !a.gone).forEach((a, i) => S.phys.add(a, { x: (Math.random() - .5) * 14, y: -Math.random() * 12, r: (Math.random() - .5) * .3 })); S.kick(0, 200, .2); spill.textContent = '다시 세우기'; };
spill.onclick = doSpill;

/* 이름 부르기 */
document.querySelectorAll('.names button').forEach(b => { const go = () => { const a = S.actors.find(a => !a.gone && a.it.j === b.dataset.j); if (a) { a.poke = S.now; a.sqv += 4; S.sound('tok', a.i); } }; b.onclick = go; b.onpointerenter = e => e.pointerType === 'mouse' && go(); });

/* 포인터: 누르면 연기, 끌면 당겨지고, 물리 장면에서는 집어 던진다 */
let held = null; const P = S.ptr;
const move = e => { const n = performance.now(), d = Math.max(8, n - (P.t || 0)); P.vx = (e.clientX - P.x) / d * 1000; P.vy = (e.clientY - P.y) / d * 1000; if (d > 200) P.vx = P.vy = 0; P.t = n; P.x = e.clientX; P.y = e.clientY; P.seen = S.now; S.phys.move(P.x, P.y); };
const ui = e => e.target.closest?.('a,button,input,label');
const physStep = () => ['play', 'wareu'].includes(S.live.step.id);
addEventListener('pointermove', move, { passive: true });
addEventListener('pointerdown', e => {
  if (ui(e) || e.button) return; move(e); P.vx = P.vy = 0; const a = S.hit(e.clientX, e.clientY); if (!a) return; P.down = true; held = a; a.poke = S.now; a.sqv += 3; S.sound('tok', a.i || 0);
  if (document.activeElement === txt && e.pointerType !== 'mouse') txt.blur();
  if (S.live.step.id === 'play' && !S.phys.on) { S.phys.start(S.playFloor); }
  if (physStep() && S.phys.on) { S.phys.add(a); if (a.body) { S.phys.grab(a, P.x, P.y); if (S.live.step.id === 'play') spill.textContent = '다시 세우기'; return; } }
  a.drag = { x: P.x - a.ox, y: P.y - a.oy }; });
const up = () => { S.phys.release(); if (held) { held.drag = null; held = null; } P.down = false; P.vx = 0; };
addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', up);
document.addEventListener('pointerleave', () => { P.x = P.y = -9e3; P.seen = -9; });
/* 자모를 집었을 때만 화면 스크롤을 막는다 */
addEventListener('touchstart', e => { if (physStep() && S.phys.on && !ui(e) && S.hit(e.touches[0].clientX, e.touches[0].clientY)) e.preventDefault(); }, { passive: false });
addEventListener('touchmove', e => { if (held && physStep() && e.cancelable) e.preventDefault(); }, { passive: false });
addEventListener('mousemove', () => {}, { passive: true });

let sy = scrollY, st0 = 0;
addEventListener('scroll', () => { const n = performance.now(), d = clamp(n - st0, 8, 60); S.wind = clamp(S.wind + (scrollY - sy) / d * .035, -.45, .45); sy = scrollY; st0 = n; }, { passive: true });

let rw = 0, rh = 0; const onSize = () => { if (innerWidth === rw && Math.abs(innerHeight - rh) < 110 && innerWidth < 700) { measure(); return; } rw = innerWidth; rh = innerHeight; S.resize(); measure(); if (S.live) S.refresh(); S.dirty = true; };
addEventListener('resize', onSize); S.resize(); rw = innerWidth; rh = innerHeight; measure(); document.fonts?.ready.then(measure);

let clock = 0, prev = 0, raf = 0;
const loop = t => {
  raf = requestAnimationFrame(loop); const dt = Math.min(.034, (t - prev) / 1000 || .016); prev = t; clock += dt; S.now = clock; S.dt = dt;
  const i = pick(); if (i !== S.cur) S.go(i);
  if (S.rm && !S.dirty && !S.phys.on) return; S.dirty = false;
  S.stepMouth(S.rm ? 9 : dt); S.frame(clock, dt);
};
const run = v => { cancelAnimationFrame(raf); raf = 0; if (v) { prev = performance.now(); raf = requestAnimationFrame(loop); } };
document.addEventListener('visibilitychange', () => run(!document.hidden)); run(true);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => { S.rm = e.matches; S.refresh(); S.dirty = true; });
})();
