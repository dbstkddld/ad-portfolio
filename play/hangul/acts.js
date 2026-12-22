/* 자모마다 타고난 버릇 + 색면 와이프 */
(() => {
const S = STAGE, { TAU } = JAMO, sin = Math.sin, cos = Math.cos, PI = Math.PI;
const cyc = (t, n) => mod(t, n);
S.act = {
  /* 접혔다 튕겨 펴진다 */
  'ㄱ'(t) { t = cyc(t, 3.4); return { o: { a: K(t, [[0, 0], [.25, -.16, 'io2'], [.62, 1.06, 'in2'], [.95, .98, 'out2'], [1.15, 1.1, 'io2'], [2.2, 0, 'spring']]) }, r: K(t, [[0, 0], [.25, -.04], [.62, .1, 'in2'], [1.15, .12], [2, 0, 'spring']]), sy: K(t, [[0, 0], [1.05, 0], [1.2, -.07], [1.5, .05, 'out2'], [2, 0]]) }; },
  /* 발끝을 차 올린다 */
  'ㄴ'(t) { t = cyc(t, 3); return { o: { a: K(t, [[0, 0], [.3, -.1], [.52, .85, 'out3'], [.75, .75], [1.7, 0, 'spring']]), b: K(t, [[0, 0], [.3, -.12], [.55, .18, 'out2'], [1.6, 0, 'spring']]) } }; },
  /* 입을 딱딱 벌린다 */
  'ㄷ'(t) { t = cyc(t, 2.8); return { o: { a: K(t, [[0, 0], [.2, .55, 'out3'], [.38, -.05, 'in3'], [.58, .55, 'out3'], [.76, -.05, 'in3'], [1.2, 0, 'spring']]) }, sx: K(t, [[0, 0], [.38, 0], [.42, .06], [.6, 0], [.76, 0], [.8, .08], [1.1, 0]]) }; },
  'ㅌ'(t) { t = cyc(t, 2.6); const q = K(t, [[0, 0], [.1, 1], [1.2, 0, 'out2']]); return { o: { a: sin(t * 22) * .1 * q, c: sin(t * 22 + 2) * .16 * q } }; },
  /* 용수철 */
  'ㄹ'(t, it) { t = cyc(t, 2.5); return { o: { a: K(t, [[0, 0], [.38, .36, 'out3'], [.5, .38], [.62, -.14, 'out2'], [.95, -.04], [1.08, .3, 'out3'], [1.24, -.08, 'io2'], [1.4, .08], [1.6, 0]]), b: it.W * K(t, [[0, 0], [.5, .1], [.64, -.12], [1.08, .14], [1.5, 0, 'spring']]) }, dy: -it.h * .3 * K(t, [[0, 0], [.52, 0], [.8, 1, 'out2'], [1.06, 0, 'in2']]), r: K(t, [[0, 0], [.52, 0], [.8, .06], [1.06, 0]]) }; },
  /* 상자 뚜껑 */
  'ㅁ'(t) { t = cyc(t, 3.2); return { o: { a: K(t, [[0, 0], [.2, -.03], [.5, .62, 'back'], [.85, .55], [1.02, 0, 'in3'], [1.1, .1, 'out2'], [1.2, 0, 'in2']]) }, sy: K(t, [[0, 0], [.2, -.08], [.4, .05], [1.02, 0], [1.08, -.09], [1.4, 0, 'spring']]) }; },
  /* 물 담은 그릇처럼 출렁 */
  'ㅂ'(t, it) { t = cyc(t, 2.6); const q = Math.exp(-t * 1.5); return { o: { b: it.W * .5 * sin(t * 10) * q, a: it.W * .18 * sin(t * 13) * q }, r: -sin(t * 10) * .05 * q }; },
  'ㅍ'(t, it) { t = cyc(t, 2.4); const q = K(t, [[0, 0], [.15, 1], [1.4, 0]]); return { o: { a: sin(t * 13) * it.W * .3 * q }, sx: sin(t * 13) * .03 * q }; },
  /* 걷는다 */
  'ㅅ'(t, it) { const f = t * 6.2, A = Math.max(it.W * .12, Math.min(it.w * .2, it.w / 2 - it.W * 1.22)), l = it.W * .42; return { o: { a: sin(f) * A, b: -sin(f) * A, c: Math.max(0, cos(f)) * l, d: Math.max(0, -cos(f)) * l }, dy: -Math.abs(sin(f)) * it.W * -.08, r: sin(f * .5) * .035 }; },
  'ㅈ'(t, it) { const q = S.act['ㅅ'](t * 1.15, it); q.o.t = sin(t * 7.1) * .07; return q; },
  'ㅊ'(t, it) { const u = cyc(t, 2.7), q = S.act['ㅅ'](t * .9, it); return { o: { ...q.o, a: q.o.a * .5, b: q.o.b * .5, h: it.W * K(u, [[0, 0], [.2, -.06], [.42, .5, 'out3'], [.75, .5], [.95, 0, 'in2'], [1.02, .08], [1.1, 0]]), t: K(u, [[0, 0], [.42, -.2], [.75, .1], [.95, 0]]) } }; },
  'ㅋ'(t) { t = cyc(t, 2.2); const q = K(t, [[0, 0], [.1, 1], [1.3, 0]]); return { o: { c: sin(t * 19) * .28 * q, a: sin(t * 19) * .07 * q }, dy: -Math.abs(sin(t * 9.5)) * 9 * q, r: sin(t * 9.5) * .05 * q }; },
  /* 구른다 (제자리에선 좌우로 한 바퀴) */
  'ㅇ'(t, it) { t = cyc(t, 3.6); const R = Math.min(it.w, it.h) / 2, a = K(t, [[0, 0], [.2, -.2], [1.1, 2.2, 'io2'], [1.4, 1.95, 'out2'], [1.6, 2.1], [2.6, 0, 'io2'], [2.85, .15], [3.05, 0]]), e = K(t, [[0, 0], [.3, .3], [2.6, .3], [3.1, 0]]); return { o: { ex: sin(a * 2.86) * e, ey: -cos(a * 2.86) * e }, dx: a * R * .16 }; },
  /* 모자를 들썩 */
  'ㅎ'(t, it) { t = cyc(t, 3.1); const W = it.W; return { o: { h: W * K(t, [[0, 0], [.24, -.16, 'out2'], [.55, 1.25, 'out3'], [1.1, 1.15], [1.42, 0, 'in2'], [1.52, .22, 'out2'], [1.64, 0, 'in2']]), t: K(t, [[0, 0], [.24, 0], [.6, -.34, 'back'], [1.1, -.26], [1.42, 0, 'in2'], [1.52, .06], [1.64, 0]]), s: W * K(t, [[0, 0], [.24, 0], [.6, .45, 'back'], [1.1, .4], [1.42, 0]]) }, sy: K(t, [[0, 0], [.24, -.07, 'out2'], [.5, .03], [1.42, 0], [1.48, -.07], [2, 0, 'spring']]), r: K(t, [[0, 0], [.55, .05], [1.1, .05], [1.5, 0]]) }; },
  /* 손 흔들기 */
  'ㅏ'(t) { t = cyc(t, 2.9); const q = K(t, [[0, 0], [.25, 1], [1.3, 1], [1.8, 0]]); return { o: { a: (.32 + sin(t * 13) * .34) * q }, r: -.04 * q }; },
  'ㅓ'(t) { return S.act['ㅏ'](t); },
  'ㅑ'(t) { t = cyc(t, 2.3); const q = K(t, [[0, 0], [.15, 1], [1.3, 0]]); return { o: { a: sin(t * 17) * .3 * q, b: sin(t * 17 + 1.6) * .3 * q } }; },
  'ㅕ'(t) { return S.act['ㅑ'](t); },
  'ㅐ'(t, it) { t = cyc(t, 2.4); return { o: { a: sin(t * 9) * it.W * .5 * Math.exp(-t * 1.6) } }; }, 'ㅒ'(t, it) { return S.act['ㅐ'](t, it); },
  'ㅔ'(t) { return S.act['ㅏ'](t); }, 'ㅖ'(t) { return S.act['ㅑ'](t); },
  /* 꾸벅 */
  'ㅣ'(t, it) { t = cyc(t, 3); return { o: { l: it.h * K(t, [[0, 0], [.25, -.06], [.6, .34, 'io3'], [1, .32], [2, 0, 'spring']]) } }; },
  'ㅡ'(t, it) { const u = cyc(t, 2.8), q = K(u, [[0, 0], [.3, 1], [1.4, .8], [2, 0]]); return { o: { a: it.W * .36 * q, f: -t * 8 } }; },
  'ㅗ'(t) { t = cyc(t, 2.3); return { o: { a: K(t, [[0, 0], [.2, -.35], [.36, .22, 'out3'], [1.2, 0, 'spring']]) }, sy: 0 }; },
  'ㅜ'(t) { t = cyc(t, 2.6); return { o: { b: sin(t * 7) * .6 * Math.exp(-t * 1.2) } }; },
  'ㅛ'(t) { const u = cyc(t, 2.5), q = K(u, [[0, 0], [.2, 1], [1.4, 0]]); return { o: { a: sin(t * 14) * .3 * q, b: -sin(t * 14) * .3 * q } }; },
  'ㅠ'(t) { const u = cyc(t, 2.6), q = K(u, [[0, 0], [.2, 1], [1.5, 0]]); return { o: { a: sin(t * 10) * .42 * q, b: -sin(t * 10) * .42 * q } }; },
};
S.act['ㅂ+'] = S.act['ㅂ']; S.act['ㅍ+'] = () => ({ o: {} }); S.act['ㆆ'] = S.act['ㅎ'];

const poly = (c, P, rev) => { if (rev) P.reverse(); P.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); };
/* ---------- 새 색면이 들어오는 모양 ---------- */
S.wipes = {
  rain(c, p, W, H) { const n = S.por ? 9 : 17, w = W / n; for (let i = 0; i < n; i++) { const q = clamp(p * 1.75 - rnd(i + 3) * .72), y = E.in2(q) * (H + w) - w * .5; if (q > 0) { c.rect(i * w - .6, -20, w + 1.2, y + 20); c.moveTo((i + 1) * w, y); c.arc((i + .5) * w, y, w / 2 + .6, 0, PI); } } },
  rice(c, p, W, H) { const n = S.por ? 9 : 17, w = W / n; for (let i = 0; i < n; i++) { const q = E.io3(clamp(p * 1.6 - Math.abs(i / (n - 1) - .5) * 1.1)), h = q * (H + w * 5), x = i * w, l = sin(p * 9 + i) * w * .7 * (1 - q); if (q > 0) { c.moveTo(x - .6, H + 5); c.lineTo(x - .6, H - h + w * 4); c.quadraticCurveTo(x, H - h + w * 1.6, x + w * .5 + l, H - h); c.quadraticCurveTo(x + w, H - h + w * 1.6, x + w + .6, H - h + w * 4); c.lineTo(x + w + .6, H + 5); c.closePath(); } } },
  star(c, p, W, H) { const R = Math.hypot(W, H) * 1.45 * K(p, [[0, 0], [.35, .16, 'back'], [.5, .13], [1, 1, 'in3']]), a0 = -PI / 2 + K(p, [[0, -1.6], [.35, 0, 'back'], [.5, -.12], [1, .6, 'in2']]); for (let i = 0; i < 10; i++) { const r = i % 2 ? R * .46 : R, a = a0 + i * PI / 5; c.lineTo(W * (S.por ? .5 : .57) + cos(a) * r, H * .45 + sin(a) * r); } c.closePath(); },
  fire(c, p, W, H, t) { const n = S.por ? 5 : 9, w = W / n, e = E.io2(p), base = H + w * 2 - e * (H + w * 5); c.moveTo(-5, H + 5); c.lineTo(-5, base); for (let i = 0; i < n; i++) { const x = i * w, up = w * (1 + .9 * rnd(i + 5) + .5 * sin(t * 9 + i * 2.1)), l = sin(t * 7 + i * 1.7) * w * .24; c.quadraticCurveTo(x + w * .08, base - up * .45, x + w * .5 + l, base - up); c.quadraticCurveTo(x + w * .72, base - up * .35, x + w, base); } c.lineTo(W + 5, base); c.lineTo(W + 5, H + 5); c.closePath(); },
  water(c, p, W, H, t) { const y = mix(H + 70, -70, E.io3(p)), A = 46 * sin(p * PI) + 6; c.moveTo(-5, H + 5); for (let x = -5; x <= W + 20; x += 20) c.lineTo(x, y + sin(x / W * 9 + t * 6) * A + sin(x / W * 4 - t * 4) * A * .6); c.lineTo(W + 20, H + 5); c.closePath(); },
  door(c, p, W, H) { const h = E.io3(clamp(p * 2.4)), w = K(p, [[0, .018], [.36, .018], [.5, .012], [1, 1, 'io3']]); c.rect(W / 2 - W * w / 2, H / 2 - H * h / 2, W * w, H * h); },
  spin(c, p, W, H) { const e = clamp(S.flipE(p)) * PI, R = W + H; if (e < .004) return; for (const o of [-PI / 2, PI / 2]) { c.moveTo(W * S.cx, H * S.cy); c.arc(W * S.cx, H * S.cy, R, o, o + e + (e > 3.1 ? .05 : .001)); c.closePath(); } },
  ball(c, p, W, H) { const r0 = Math.min(W, H) * .13, y = K(p, [[0, -.2], [.28, .8, 'in2'], [.44, .5, 'out2'], [.6, .8, 'in2'], [1, .5, 'out2']]), r = p < .6 ? r0 : mix(r0, Math.hypot(W, H) * .75, E.in2((p - .6) / .4)), q = p > .28 && p < .32 || p > .58 && p < .62 ? 1.25 : 1; c.ellipse(W * S.cx, H * y, r * q, r / q, 0, 0, TAU); },
  roll(c, p, W, H) { const r = H * .62, x = mix(-r, W + r, E.io2(p)); c.rect(-5, -5, Math.max(0, x + 5), H + 10); c.moveTo(x + r, H / 2); c.arc(x, H / 2, r, 0, TAU); },
  swing(c, p, W, H) { const a = K(p, [[0, 1.75], [.5, -.16, 'io2'], [.76, .09, 'io2'], [1, 0, 'io2']]), px = W * .5, py = -H * .25, R = [[-W, 0], [W, 0], [W, H * 2.4], [-W, H * 2.4]]; if (p > .5) c.rect(-5, -5, W + 10, p > .9 ? H + 10 : H * .2); R.forEach(([x, y], i) => { const X = px + x * cos(a) - y * sin(a), Y = py + x * sin(a) + y * cos(a); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); },
  slam(c, p, W, H) { c.rect(-5, -5, W + 10, 5 + H * K(p, [[0, 0], [.42, 1, 'in3'], [.58, .86, 'out2'], [.74, 1, 'in2'], [.83, .97, 'out2'], [.92, 1, 'in2'], [1, 1]]) + (p > .9 ? 9 : 0)); },
  crumble(c, p, W, H) { const n = S.por ? 4 : 8, w = W / n, m = Math.ceil(H / w); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = clamp(p * 2.3 - (m - 1 - j) * .16 - rnd(i * 7 + j) * .4), y1 = H - (m - j) * w; if (q > 0) { const e = E.bounce(clamp(q)); c.rect(i * w - .6, mix(-w * 1.3, y1, e) - .6, w + 1.2, w + 1.2); } } },
  bars(c, p, W, H) { const n = 4, h = H / n; for (let i = 0; i < n; i++) { const e = E.io5(clamp(p * 1.45 - i * .15)), w = (W + 10) * e; if (e > 0) c.rect(i % 2 ? W + 5 - w : -5, i * h - .6, w, h + 1.2); } },
  columns(c, p, W, H) { const n = S.por ? 3 : 5, w = W / n; for (let i = 0; i < n; i++) { const e = E.io5(clamp(p * 1.45 - i * .11)), h = (H + 10) * e; if (e > 0) c.rect(i * w - .6, i % 2 ? H + 5 - h : -5, w + 1.2, h); } },
  square(c, p, W, H) { const k = K(p, [[0, 0], [.3, .2, 'back'], [.45, .16], [1, 1.02, 'in3']]), a = K(p, [[0, -.8], [.3, 0, 'back'], [1, 0]]), s = Math.max(W, H) * k, X = W / 2, Y = H / 2; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y], i) => { x *= s / 2; y *= s / 2; const u = X + x * cos(a) - y * sin(a), v = Y + x * sin(a) + y * cos(a); i ? c.lineTo(u, v) : c.moveTo(u, v); }); c.closePath(); },
  tooth(c, p, W, H) { const e = E.io3(p), n = S.por ? 4 : 7, w = W / n, y = mix(-w * 1.2, H * .5 + 1, e), g = w * .9 * (1 - E.in3(p)); for (const s of [0, 1]) { const f = v => s ? H - v : v, P = [[-5, f(-5)], [-5, f(y)]]; for (let i = 0; i < n; i++) P.push([i * w + w / 2, f(y + g)], [(i + 1) * w, f(y)]); P.push([W + 5, f(y)], [W + 5, f(-5)]); poly(c, P, s); } },
  curtain(c, p, W, H) { const w = (W / 2 + 90) * E.io3(p), k = sin(p * PI); for (const s of [0, 1]) { const f = x => s ? W - x : x, P = [[f(-5), -5]]; for (let i = 0; i <= 48; i++) { const u = i / 48; P.push([f(w + k * (Math.abs(sin(u * PI * 6)) * 38 - u * u * 90)), mix(-5, H + 5, u)]); } P.push([f(-5), H + 5]); poly(c, P, s); } },
};
S.cx = .5; S.cy = .46;
S.flipE = p => K(p, [[0, 0], [.18, -.06, 'io2'], [.74, 1.045, 'io3'], [.88, .985, 'io2'], [1, 1, 'io2']]);
})();
