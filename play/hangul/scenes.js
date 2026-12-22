/* 장면들 */
(() => {
const S = STAGE, J = JAMO, { TAU, word } = J, PAL = S.PAL, sin = Math.sin, cos = Math.cos, PI = Math.PI;
const col = (arr, items) => (items.forEach((it, i) => it.col = arr[i % arr.length]), items);
const reg = () => { const { W, H, por } = S; return por ? { cx: W * .5, cy: H * .335, w: Math.min(W * .86, H * .56), h: Math.min(H * .44, W * 1.08) } : { cx: W * .57, cy: H * .47, w: Math.min(W * .62, H * 1.02), h: H * .78 }; };
const grp = its => { const a = its.map(i => [i.x - i.w / 2, i.y - i.h / 2, i.x + i.w / 2, i.y + i.h / 2]); return { x0: Math.min(...a.map(v => v[0])), y0: Math.min(...a.map(v => v[1])), x1: Math.max(...a.map(v => v[2])), y1: Math.max(...a.map(v => v[3])) }; };
const one = (ch, cols) => () => { const r = reg(); S.cx = r.cx / S.W; S.cy = r.cy / S.H; return col(cols, word(ch, { k: .93, ...r })); };
const fillR = (c, k, x, y, w, h) => { c.fillStyle = PAL[k] || k; c.fillRect(x, y, w, h); };
const disc = (c, k, x, y, r) => { c.fillStyle = PAL[k] || k; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); };
const star4 = (c, x, y, r) => { c.moveTo(x, y - r); for (let i = 1; i < 8; i++) { const a = -PI / 2 + i * PI / 4, q = i % 2 ? r * .34 : r; c.lineTo(x + cos(a) * q, y + sin(a) * q); } c.closePath(); };
const steps = S.steps = [], add = s => steps.push(s);

/* ================= 첫 장면: 배우들 ================= */
const heroF = () => S.por ? S.H * .765 : S.H - Math.max(150, S.H * .2);
const shelf = () => { const F = heroF(); return { F, F1: 82 + (F - 82) * .475, T: Math.max(12, S.W * .034) }; };
const heroWord = w => { const { W, H } = S, F = heroF(); if (S.por) { const { F1, T } = shelf(), a = word(w[0], { cx: W / 2, cy: (82 + F1) / 2, w: W - 40, h: F1 - 82 }), b = word(w[1], { cx: W / 2, cy: (F1 + T + 14 + F) / 2, w: W - 40, h: F - F1 - T - 14 }).map(i => ({ ...i, g: 1 })); const k = Math.min(a[0].W, b[0].W); return [...a, ...b].map(i => ({ ...i, W: k })); }
  return word(w, { cx: W / 2, cy: (76 + F) / 2, w: Math.min(W - 88, (F - 76) * 2.5), h: F - 76 }); };
const heroCast = () => {
  const { W, H } = S, F = heroF();
  if (S.por) { const { F1, T } = shelf(), m = 18, g = W * .045, U = W - m * 2, w3 = (U - g * 2) / 3, h1 = F1 - 86, h2 = F - F1 - T - 16, K0 = W * .098;
    const r = (j, x, w, h, f, c) => ({ j, x: x + w / 2, y: f - h / 2, w, h, W: K0, col: c });
    return [r('ㅎ', m, w3 * 1.06, h1, F1, 'red'), r('ㄱ', m + w3 * 1.06 + g, w3 * 1.04, h1 * .72, F1, 'pink'), r('ㅏ', m + w3 * 2.2 + g * 2, w3 * .74, h1 * .96, F1, 'white'), r('ㅅ', m, w3 * 1.1, h2 * .74, F, 'blue'), r('ㅇ', m + w3 * 1.1 + g, w3 * .96, w3 * .96, F, 'red'), r('ㄹ', m + w3 * 2.06 + g * 2, w3 * .94, h2 * .97, F, 'green')]; }
  const A = F - 84, m = W * .032, g = W * .028, rel = [['ㅎ', 1.08, 1, 'red'], ['ㅅ', 1.14, .68, 'blue'], ['ㄱ', .92, .8, 'pink'], ['ㅇ', .98, 0, 'red'], ['ㄹ', .95, .92, 'green'], ['ㅏ', .66, 1, 'white']], tot = rel.reduce((s, r) => s + r[1], 0), u = (W - m * 2 - g * 5) / tot, K0 = Math.min(u * .4, A * .17);
  let x = m; return rel.map(([j, w, h, c]) => { w *= u; const hh = h ? h * A : w, it = { j, x: x + w / 2, y: F - hh / 2, w, h: hh, W: K0, col: c, amp: j === 'ㅇ' ? 0 : 1 }; x += w + g; return it; });
};
const heroCols = { '한글': ['red', 'white', 'blue', 'pink', 'black', 'green'], '활짝': ['red', 'black', 'white', 'green', 'blue', 'blue', 'red', 'pink'], '획획': ['red', 'white', 'blue', 'green', 'blue', 'black', 'white', 'red'] };
add({ id: 'hero', bg: 'yellow', amp: 1, beats: [5.2, 4.4, 3.6, 3.8], loop: 0, beatOpt: { move: 'hop', stagger: .07, dur: .95 }, first: { enter: 'drop', stagger: .1, dur: 1.05, base: .1 }, enterOpt: { move: 'hop' },
  cast: (S, b) => { b = S.rm ? 1 : b; const w = ['', '한글', '활짝', '획획'][b]; return b ? col(heroCols[w], heroWord(w)).map(i => ({ ...i, amp: b === 1 ? .8 : .25 })) : heroCast(); },
  motion(a, it, t, S) {
    const L = a.L, u = S.now - L.bt;
    if (L.beat === 0) { if (it.j === 'ㅅ') return { dx: sin(t * .95) * S.W * .02 }; if (it.j === 'ㅇ') { const R = it.w / 2, q = sin(t * 1.3), d = q * S.W * (S.por ? .05 : .03), th = d / R * 2.4; return { dx: d, oh: 1, o: { ex: sin(th) * .3, ey: -cos(th) * .3 } }; } return; }
    if (L.beat === 2) { const p = K(mod(u - 1.1, 1.25), [[0, 0], [.16, -.09, 'out2'], [.42, .1, 'out3'], [.6, .1], [1.1, 0, 'io2']]) * (u > 1.1 ? 1 : 0); return { px: it.gx, py: it.gy, sx: p * .7, sy: p * .7, r: p * (it.gi % 2 ? .5 : -.5) }; }
    if (L.beat === 3) { const q = K(mod(u - 1.2 - it.g * .12, 1.3), [[0, 0], [.2, -.05, 'out2'], [.36, .13, 'in3'], [.56, .1], [.86, 0, 'io3']]) * (u > 1.2 ? 1 : 0), ty = (heroF() - it.y) / S.H; return { dx: q * S.W * (.35 + ty * .5) * (S.por && it.g ? -1 : 1), r: q * .8 * (S.por && it.g ? -1 : 1) }; }
  },
  back(c, t, S) { const F = heroF(); if (S.por) { const { F1, T } = shelf(); fillR(c, 'black', -60, F1, S.W + 120, T); } fillR(c, 'black', -200, F, S.W + 400, S.H); },
  front(c, t, S, L) { if (L.beat !== 3 || S.rm) return; const u = S.now - L.bt - 1.2; if (u < 0) return; const v = mod(u, 1.3); c.fillStyle = PAL.white; for (let i = 0; i < 6; i++) { const q = clamp((v - .22 - i * .02) / .34), y = 130 + (heroF() - 180) * ((i * .37 + .1) % 1), l = S.W * .3 * sin(q * PI), h = S.W * .009 + 4; if (q > 0 && q < 1) c.fillRect(E.io2(q) * (S.W + l) - l, y, l, h); } },
});

/* ================= 비 벼 별 불 물 문 곰 공 ================= */
const RAIN = 58;
add({ id: 'bi', bg: 'blue', wipe: 'zoom', wdur: 1.5, amp: .8, cast: one('비', ['white', 'sky']), 
  motion(a, it, t, S) { if (it.j !== 'ㅣ') return; const u = mod(t + 1.2, 2.6), H = S.H * 1.25; return { dy: K(u, [[0, -H], [.34, 0, 'in2'], [1.95, 0], [2.12, -26, 'out2'], [2.42, H, 'in3'], [2.6, H]]), sy: K(u, [[0, .22], [.34, .16], [.4, -.2, 'out2'], [.95, 0, 'spring'], [1.95, 0], [2.12, -.08], [2.42, .25]]), sx: K(u, [[0, -.14], [.34, -.1], [.4, .55, 'out2'], [.95, 0, 'spring'], [2.12, .1], [2.42, -.15]]), flat: 1 }; },
  rain(c, t, S, from, to, colr) { const { W, H } = S, lean = .16 + clamp(S.wind, -.3, .3) * 1.4, w = Math.max(6, W * .007); c.fillStyle = PAL[colr]; c.beginPath(); for (let i = from; i < to; i++) { const l = H * (.05 + rnd(i) * .09), sp = 1.15 + rnd(i + 90) * .7, y = mod(rnd(i + 40) * 1.4 + t * sp, 1.4) * H - H * .2, x = mod(rnd(i + 11) * 1.3 * W - (y / H) * lean * W, W * 1.2) - W * .1, d = lean * l * .9; if (S.por ? y > H * .6 && y < H * .86 : x < W * .28 && y > H * .02 && y < H * .46) continue; c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w - d, y + l); c.lineTo(x - d, y + l); c.closePath(); } c.fill(); },
  back(c, t, S) { const { W, H } = S, y = H * (S.por ? .925 : .93); this.rain(c, t, S, 0, RAIN, 'sky'); fillR(c, 'sky', -60, y, W + 120, H); c.strokeStyle = PAL.white; c.lineWidth = 5; for (let i = 0; i < 7; i++) { const u = mod(t * .9 + rnd(i) * 3, 1), x = W * rnd(i + 20 + Math.floor(t * .9 + rnd(i) * 3) * 7); c.beginPath(); c.ellipse(x, y + 4, u * 46, u * 9, 0, PI, TAU); c.globalAlpha = 1; if (u < .8) c.stroke(); } },
  front(c, t, S) { this.rain(c, t, S, RAIN, RAIN + 12, 'white'); } });

const sway = (S, t, y0, h, A) => (x, y) => { const k = clamp((y0 - y) / h, 0, 1.4); return [A * k ** 1.6 * (sin(t * 1.55 - x * .0022) + .38 * sin(t * 3.4 - x * .004) + clamp(S.wind, -.4, .4) * 2.4), A * .1 * k * k * Math.abs(sin(t * 1.55 - x * .0022))]; };
add({ id: 'byeo', bg: 'green', wipe: 'rice', wdur: 1.15, amp: .3, cast: one('벼', ['yellow', 'white']), warp: (S, t) => sway(S, t, S.H * .86, S.H * .78, S.H * .085),
  stalks(c, t, S, n, o, k, sc) { const { W, H } = S, f = sway(S, t, H, H * .5, H * .06); for (let i = 0; i < n; i++) { const x = (i + .5 + (rnd(i + o) - .5) * .7) / n * W * 1.06 - W * .03, h = H * (.17 + rnd(i + o + 5) * .13) * sc, w = Math.max(5, H * .008), grow = E.back(clamp(t * 1.4 - .4 - rnd(i + o) * .6)); c.strokeStyle = c.fillStyle = PAL[k]; c.lineWidth = w; c.beginPath(); let P = null; for (let s = 0; s <= 8; s++) { const y = H + 6 - h * grow * s / 8, v = f(x, y), u = s / 8, px = x + v[0] * 1.6 + u * u * h * .16, py = y + v[1]; s ? c.lineTo(px, py) : c.moveTo(px, py); P = [px, py]; } c.stroke();
      for (let g = 0; g < 7; g++) { const a = .55 + g * .1, px = P[0] + g * h * .045 * grow, py = P[1] + (g * g * .6 - 2) * h * .012; c.beginPath(); c.ellipse(px, py + (g % 2 ? 7 : -7) * sc, H * .0135 * sc * Math.max(0, grow), H * .0075 * sc * Math.max(0, grow), a, 0, TAU); c.fill(); } } },
  back(c, t, S) { this.stalks(c, t, S, S.por ? 13 : 20, 0, 'black', S.por ? .56 : 1.15); }, front(c, t, S) { this.stalks(c, t, S, S.por ? 10 : 15, 50, 'yellow', S.por ? .46 : .82); if (S.por) fillR(c, 'black', -60, S.H * .915, S.W + 120, S.H); } });

add({ id: 'byeol', bg: 'black', wipe: 'star', wdur: 1.25, amp: .2, cast: one('별', ['yellow', 'white', 'yellow']),
  motion(a, it, t) { const u = mod(t - it.gi * .28, 2.3), q = K(u, [[0, 0], [.16, 1, 'out3'], [.42, -.22, 'io2'], [1, 0, 'spring']]); return { Wk: 1 - q * .62, r: q * .07 * (it.gi % 2 ? -1 : 1), sx: -q * .05, sy: -q * .05 }; },
  back(c, t, S) { const { W, H } = S, n = S.por ? 26 : 44; for (const [k, m] of [['white', 0], ['pink', 1], ['yellow', 2]]) { c.fillStyle = PAL[k]; c.beginPath(); for (let i = 0; i < n; i++) if (i % 3 === m && (S.por ? !(rnd(i + 80) > .64 && rnd(i + 80) < .87) && rnd(i + 80) < .9 : !(rnd(i + 60) < .27 && rnd(i + 80) < .46))) { const tw = Math.pow(Math.abs(sin(t * (.7 + rnd(i) * 1.1) + rnd(i + 7) * 9)), 5), r = (H * .008 + rnd(i + 31) ** 3 * H * .045) * (.35 + tw); star4(c, W * rnd(i + 60) + (S.wind || 0) * 30 * rnd(i), H * rnd(i + 80), r); } c.fill(); }
    const u = mod(t, 3.1) / .75; if (u < 1) { const e = E.io2(u), x = mix(W * 1.1, -W * .3, e), y = mix(-H * .05, H * .62, e), l = W * .22 * sin(u * PI), d = Math.hypot(W * 1.4, H * .67), ux = W * 1.4 / d, uy = -H * .67 / d, w = H * .012; c.fillStyle = PAL.white; c.beginPath(); c.moveTo(x + uy * w, y - ux * w); c.lineTo(x + ux * l, y + uy * l); c.lineTo(x - uy * w, y + ux * w); c.closePath(); c.fill(); c.beginPath(); star4(c, x, y, H * .04); c.fill(); } } });

const flames = (c, k, t, S, n, base, up, sp, o) => { const { W, H } = S, w = W * 1.1 / n; c.fillStyle = PAL[k]; c.beginPath(); c.moveTo(-W * .05, H + 60); c.lineTo(-W * .05, base); for (let i = 0; i < n; i++) { const x = -W * .05 + i * w, u = up * (.55 + .5 * rnd(i + o) + .28 * sin(t * sp + i * 2.4 + o) + .16 * sin(t * sp * 1.9 + i * 4.1)), l = w * (.26 * sin(t * sp * .8 + i * 1.9) - clamp(S.wind, -.4, .4) * 1.3); c.bezierCurveTo(x + w * .04, base - u * .5, x + w * .42 + l * .4, base - u * .55, x + w * .5 + l, base - u); c.bezierCurveTo(x + w * .62 + l * .3, base - u * .5, x + w * .98, base - u * .4, x + w, base); } c.lineTo(W * 1.05, H + 60); c.closePath(); c.fill(); };
add({ id: 'bul', bg: 'red', wipe: 'fire', wdur: 1.05, amp: .15, cast: one('불', ['yellow', 'white', 'yellow']),
  warp: (S, t) => { const { H } = S; return (x, y) => { const k = clamp((H * .92 - y) / (H * .8)), a = H * .03 * (.3 + k); return [a * (sin(y * .0125 * 900 / H + t * 7.5) + .55 * sin(y * .027 * 900 / H + t * 12 + x * .01)), -H * .035 * k * (1 + sin(x * .034 * 900 / H + t * 8.5) + .6 * sin(x * .07 * 900 / H - t * 11))]; }; },
  back(c, t, S) { const { W, H } = S, g = E.out3(clamp(t * 1.2 - .3)); flames(c, 'black', t, S, S.por ? 4 : 7, H * ((S.por ? .97 : 1.02) - .06 * g), H * (S.por ? .13 : .34) * g, 5.2, 3); c.fillStyle = PAL.yellow; c.beginPath(); for (let i = 0; i < 20; i++) { const u = mod(t * (.28 + rnd(i) * .3) + rnd(i + 9), 1), r = H * .011 * (1 - u) * (1 + rnd(i + 2)), x = W * rnd(i + 44) + sin(t * 3 + i) * 22, y = H * (1 - u * 1.05); if (S.por && y > H * .63 && y < H * .86) continue; c.moveTo(x + r, y); c.lineTo(x, y + r * 1.5); c.lineTo(x - r, y); c.lineTo(x, y - r * 1.5); c.closePath(); } c.fill(); },
  front(c, t, S) { const { H } = S, g = E.out3(clamp(t * 1.2 - .45)); flames(c, 'yellow', t + 4, S, S.por ? 6 : 11, H * ((S.por ? .97 : 1.03) - .05 * g), H * (S.por ? .075 : .17) * g, 6.4, 9); } });

const surf = (S, t) => x => S.H * (S.por ? .4 : .56) + S.H * .018 * sin(t * 2.1) + sin(x / S.W * 8 + t * 2.7) * S.H * .02 + sin(x / S.W * 17 - t * 3.6) * S.H * .009 + clamp(S.wind, -.4, .4) * S.H * .12 * sin(x / S.W * 5 + t * 6);
add({ id: 'mul', bg: 'sky', wipe: 'water', wdur: 1.1, amp: .2, cast: one('물', ['blue', 'blue', 'blue']),
  motion(a, it, t, S) { return { dy: sin(t * 2.1 - it.gi * .55) * S.H * .013, r: sin(t * 1.6 - it.gi * .7) * .035 }; },
  warp: (S, t) => { const f = surf(S, t); return (x, y) => { const k = clamp((y - f(x)) / (S.H * .1)); return [k * (sin(y * .022 + t * 3.4) * S.H * .014 + sin(y * .009 - t * 2) * S.H * .012), 0]; }; },
  front(c, t, S, L) { const { W, H } = S, f = surf(S, t), lv = mix(H * .5, 0, E.back(clamp(t * 1.1 - .3))), p = new Path2D; p.moveTo(-80, H + 80); for (let x = -80; x <= W + 80; x += 16) p.lineTo(x, f(x) + lv); p.lineTo(W + 80, H + 80); p.closePath(); c.save(); c.clip(p); fillR(c, 'blue', -80, 0, W + 160, H + 100);
    c.strokeStyle = PAL.sky; c.lineWidth = Math.max(4, H * .006); for (let i = 0; i < 16; i++) { const u = mod(t * (.16 + rnd(i) * .14) + rnd(i + 3), 1), x = W * rnd(i + 14) + sin(t * 2 + i) * 14, r = H * (.006 + rnd(i + 8) * .018), y = mix(H * 1.04, f(x) + lv - r, u); if (S.por && y > H * .62 && y < H * .85) continue; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
    S.paintActors(c, L, 'white'); c.restore(); } });

const munR = () => { const r = reg(); return { ...r, cy: r.cy + S.H * (S.por ? .03 : .02), h: r.h * .95, w: Math.min(r.w, r.h * (S.por ? .98 : .92)) }; };
const munItems = () => { const r = munR(); S.cx = r.cx / S.W; S.cy = r.cy / S.H; return col(['black', 'red', 'black'], word('문', { ...r, k: .8, wt: [1, .1, .16] })); };
const doorT = t => K(mod(t, 4.2), [[0, 0], [.3, -.03], [1.15, 1, 'back'], [2.7, .94], [2.95, 1.02], [3.25, 0, 'in3'], [3.34, .1, 'out2'], [3.46, 0, 'in2']]);
add({ id: 'mun', bg: 'yellow', wipe: 'door', wdur: 1.3, amp: 0, still: 1.8, cast: () => munItems().map(i => ({ ...i, move: S.prevId === 'gom' ? 'flip' : undefined, dur: S.prevId === 'gom' ? 1.1 : undefined, delay: S.prevId === 'gom' ? 0 : undefined })),
  motion(a, it, t) { const u = mod(t - .6, 4.2), h = K(u, [[3.24, 0], [3.3, 1, 'out2'], [3.9, 0, 'spring']]); return { dx: h * -10, r: h * .025, sy: h * -.03 }; },
  back(c, t, S) { if (!S.rm && S.live.step === this && S.actors.some(a => a.from)) return; if (S.live.step.id === 'gom') { const e = S.flipE(clamp((S.now - S.live.t0) / 1.1)) * PI, x = S.cx * S.W, y = S.cy * S.H; c.translate(x, y); c.rotate(e); c.translate(-x, -y); } const m = munItems()[0], W = m.W, x0 = m.x - m.w / 2 + W, x1 = m.x + m.w / 2 - W, y0 = m.y - m.h / 2 + W, y1 = m.y + m.h / 2 - W, w = x1 - x0, h = y1 - y0, d = doorT(t - .6) * E.out3(clamp(t * 2 - .8));
    fillR(c, 'white', x0 - 2, y0 - 2, w + 4, h + 4);
    /* 문에서 나오는 작은 사람 ㅅ */
    const u = mod(t - .6, 4.2), k = clamp((u - .9) / 1.7), s = h * .62; if (u > .7 && u < 2.75) { const px = mix(x1 + s, x0 - s * .2, k) , o = S.act['ㅅ'](t * 1.7, { w: s, W: s * .28 }); c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); S.prop(c, 'ㅅ', px, y1 - s * .4, s * .85, s * .8, s * .26, 'red', o.o); disc(c, 'red', px, y1 - s * .98, s * .17); c.restore(); }
    /* 두 짝 문 */
    c.fillStyle = PAL.blue; for (const sgn of [-1, 1]) { const hx = sgn < 0 ? x0 : x1, cw = w / 2 * cos(d * 1.35), pv = h * .13 * sin(Math.max(0, d) * 1.35), ex = hx - sgn * cw; c.beginPath(); c.moveTo(hx, y0 - 2); c.lineTo(ex, y0 - pv); c.lineTo(ex, y1 + pv); c.lineTo(hx, y1 + 2); c.closePath(); c.fill(); }
    for (const sgn of [-1, 1]) { const hx = sgn < 0 ? x0 : x1, cw = w / 2 * cos(d * 1.35); disc(c, 'yellow', hx - sgn * cw * .8, y0 + h * .52, Math.min(h, w) * .055 * (.4 + .6 * cos(d * 1.35))); } } });

const bearT = t => { const s = sin(t * 3.5); return { r: s * .05, dy: -Math.abs(s) * .028, sq: -Math.pow(Math.abs(cos(t * 3.5)), 6) * .045 }; };
add({ id: 'gom', bg: 'white', wipe: 'spin', wdur: 1.1, amp: 0,
  cast: () => { const r = munR(), m = munItems(), mp = { 'ㅁ': 'ㅁ', 'ㅜ': 'ㅗ', 'ㄴ': 'ㄱ' }, flip = S.prevId === 'mun'; return m.map((i, k) => ({ ...i, j: mp[i.j], x: 2 * r.cx - i.x, y: 2 * r.cy - i.y, col: 'black', key: undefined, move: flip ? 'flip' : 'hop', dur: flip ? 1.1 : .8, delay: flip ? 0 : k * .05 })).map(i => ({ ...i, from: 0 })); },
  tick(S, L, t) { const n = Math.floor((t * 3.5 + PI / 2) / PI); if (t > 1.6 && n !== L.n) { L.n = n; S.kick(0, 70); S.sound('low'); } },
  motion(a, it, t, S) { const r = munR(), b = bearT(t); return { px: r.cx, py: r.cy + r.h / 2, r: b.r, dy: b.dy * S.H, sy: b.sq, sx: -b.sq * .8 }; },
  back(c, t, S, L) { const r = munR(), b = S.rm ? { r: 0, dy: 0, sq: 0 } : bearT(t), k = S.rm ? 1 : clamp((t - 1.3) / .5), g = grp(munItems()), e = S.rm ? 1 : E.bigBack(clamp((t - 1.2) / .45)); if (k <= 0 && t < 1.2) return; c.save(); c.translate(r.cx, r.cy + r.h / 2 + b.dy * S.H * k); c.rotate(b.r * k); c.scale(1 - b.sq * .8 * k, 1 + b.sq * k); const R = r.h * .115, w = (g.x1 - g.x0) / 2; for (const s of [-1, 1]) { const y = -r.h - R * .18 + (1 - e) * R * 2.2, tw = S.rm ? 0 : .12 * K(mod(t + (s + 1) * .1, 1.9), [[0, 0], [.08, 1], [.16, -1], [.3, 0]]); disc(c, 'black', s * w * (.76 + tw), y, R * clamp(e, 0, 1.2)); disc(c, 'pink', s * w * (.76 + tw), y, R * .5 * clamp(e, 0, 1.2)); } c.restore(); } });


const gongB = t => { const T = .98, u = mod(t, T) / T; return { h: 4 * u * (1 - u), u, n: Math.floor(t / T) }; };
add({ id: 'gong', bg: 'pink', wipe: 'ball', wdur: 1.25, amp: 0, cast: () => { const r = reg(); return col(['red', 'red', 'blue'], word('공', { ...r, w: r.w * .86, h: r.h * .9, cy: r.cy + r.h * .08, k: .86, wt: [.35, .2, 1.4] })); },
  tick(S, L, t) { const b = gongB(t); if (b.n !== L.n) { L.n = b.n; if (t > 1) S.sound('tok', 3); } },
  motion(a, it, t, S) { const T = .98, B = S.H * (S.por ? .06 : .085), f = q => { const u = mod(q, T) / T; return 4 * u * (1 - u); }, im = u => K(u, [[0, 0], [.02, 1], [.13, -.3], [.24, 0]]), u = mod(t, T); if (it.j === 'ㅇ') { const s = im(u) + K(u, [[.84, 0], [.97, -.35]]), th = t * 2.2; return { dy: -B * .86 * f(t), sx: s * .2, sy: -s * .24, o: { ex: sin(th) * .2, ey: -cos(th) * .2 } }; }
    const l = it.gi === 1 ? .05 : .085, s = im(mod(t - l, T)); return { dy: -B * 1.02 * f(t - l) * (it.gi === 1 ? 1 : 1.12), sy: -s * .1, sx: s * .06, r: sin(t * 3.2 + it.gi) * .03 }; },
  back(c, t, S) { const r = reg(), y = r.cy + r.h * .53, b = gongB(t).h; fillR(c, 'black', -60, y, S.W + 120, 10); c.fillStyle = PAL.red; c.beginPath(); c.ellipse(r.cx, y + 34, r.w * (.3 - .1 * b), 9 - 3 * b, 0, 0, TAU); c.fill(); } });

/* ================= 흉내말 ================= */
const G4 = () => { const { W, H, por } = S; if (por) { const R = Math.min(W * .2, H * .115); return [0, 1, 2, 3].map(i => { const row = i >> 1, dir = row ? -1 : 1, x = row ? W * (.72 - (i - 2) * .44) : W * (.28 + i * .44), sl = .13 * dir, y0 = H * (row ? .52 : .25); return { x, y: y0 + (x - W / 2) * sl - R * Math.hypot(1, sl), R, dir, sl, y0 }; }); }
  const R = Math.min(W * .108, H * .185), sl = .15; return [0, 1, 2, 3].map(i => { const x = W * .5 + (i - 1.5) * R * 2.22, y0 = H * .62; return { x, y: y0 + (x - W / 2) * sl - R * Math.hypot(1, sl), R, dir: 1, sl, y0 }; }); };
const rollA = t => { const T = 2.5, n = Math.floor(t / T), u = t - n * T; return (n + K(u, [[0, 0], [.55, 0], [.85, -.055, 'io2'], [1.75, 1.05, 'io2'], [2.05, .985, 'io2'], [2.25, 1, 'io2'], [2.5, 1]])) * TAU; };
add({ id: 'degul', bg: 'blue', wipe: 'roll', wdur: 1.1, amp: 0, wind: 0, enterOpt: { stagger: .03 },
  cast: () => { const g = G4(), ds = ['yellow', 'white', 'pink', 'sky'], out = g.map((q, i) => ({ j: 'ㆍ', x: q.x, y: q.y, w: q.R * 2, h: q.R * 2, W: q.R, col: ds[i], g: i, wk: 0 })); [...'데굴데굴'].forEach((ch, i) => { const q = g[i]; word(ch, { cx: q.x, cy: q.y, w: q.R * 1.24, h: q.R * 1.24 }).forEach(p => out.push({ ...p, g: i, col: 'black', wk: 0 })); }); return out; },
  motion(a, it, t, S) { const q = G4()[it.g], th = rollA(t - it.g * .09 + .3) * q.dir, b = (th / TAU - Math.floor(t / 2.5) * q.dir); const lead = sin(t * TAU / 2.5) * q.R * .16 * q.dir; return { px: q.x, py: q.y, r: th, dx: lead, dy: lead * q.sl * q.dir * q.dir, flat: 1 }; },
  back(c, t, S) { const { W, H, por } = S, g = G4(); const line = (q, k) => { const y = x => q.y0 + (x - W / 2) * q.sl; c.fillStyle = PAL[k]; c.beginPath(); c.moveTo(-60, y(-60)); c.lineTo(W + 60, y(W + 60)); if (por && q.dir > 0) { c.lineTo(W + 60, y(W + 60) + 16); c.lineTo(-60, y(-60) + 16); } else { c.lineTo(W + 60, H + 60); c.lineTo(-60, H + 60); } c.closePath(); c.fill(); const D = por ? 74 : 130, off = S.rm ? 0 : rollA(t - .1 + .3) * q.R * q.dir; c.fillStyle = PAL[por && q.dir > 0 ? 'blue' : 'black']; for (let i = -1; i < W / D + 2; i++) { const x = i * D - mod(off, D), yy = y(x) + (por && q.dir > 0 ? 5 : 20), w = D * .42; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy + w * q.sl); c.lineTo(x + w, yy + w * q.sl + (por ? 6 : 10)); c.lineTo(x, yy + (por ? 6 : 10)); c.closePath(); c.fill(); } }; if (por) { line(g[0], 'red'); line(g[2], 'red'); } else line(g[0], 'red'); } });

const sw = [0, 1, 2, 3].map(() => ({ a: 0, v: 0, h: [] }));
/* 좁은 화면에서는 아래 글자가 위 글자에 매달린 이중 진자 */
const hang = (g, i) => { const u = g[i].up; if (!(u >= 0) || S.rm) return [0, 0]; const l = g[i].top - g[u].top, a = sw[u].a; return [-sin(a) * l, (cos(a) - 1) * l]; };
const SWG = () => { const { W, H, por } = S; return [0, 1, 2, 3].map(i => por ? { x: W * (i % 2 ? .735 : .265), top: i < 2 ? -30 : H * (.29 + .045 * (i - 2)) + 8, l: i < 2 ? H * (.1 + .045 * i) : H * .03, w: W * .36, h: H * .19, up: i > 1 ? i - 2 : -1 } : { x: W * (.145 + i * .2367), top: -30, l: H * [.24, .13, .33, .19][i], w: W * .2, h: H * .4 }); };
add({ id: 'heundeul', bg: 'white', wipe: 'swing', wdur: 1.2, amp: 0, enterOpt: { stagger: .04 },
  cast: () => { const g = SWG(), out = []; [...'흔들흔들'].forEach((ch, i) => { const q = g[i], cl = [['red', 'black', 'red'], ['blue', 'black', 'blue']][i % 2]; col(cl, word(ch, { cx: q.x, cy: q.top + 30 + q.l + q.h / 2, w: q.w, h: q.h })).forEach(p => out.push({ ...p, g: i, wk: 0 })); }); return out; },
  tick(S, L, t, dt) { const g = SWG(); sw.forEach((s, i) => { const q = g[i], len = q.l + q.h * .6, om2 = 2900 * (S.H / 900) / len; const near = Math.abs(S.ptr.x - (q.x + sin(-s.a) * len)) < q.w * .7 && S.ptr.y > q.top + q.l * .5 && S.ptr.y < q.top + 30 + q.l + q.h * 1.3; s.v += (-om2 * sin(s.a) - .12 * s.v + sin(t * Math.sqrt(om2) + i) * .55 - clamp(S.wind, -.5, .5) * 5 + (near ? -clamp(S.ptr.vx, -2200, 2200) * .0055 : 0)) * dt; s.a = clamp(s.a + s.v * dt, S.por ? -.13 : -.5, S.por ? .13 : .5); if (Math.abs(s.v) < .02 && t < .5) s.v = (i % 2 ? 1 : -1) * 1.1; s.h.unshift(s.a); s.h.length = Math.min(s.h.length, 24); }); },
  motion(a, it, t, S) { const g = SWG(), q = g[it.g], h = sw[it.g].h, d = h[Math.min(h.length - 1, it.gi * 3)] || 0, v = hang(g, it.g); return { px: q.x, py: q.top, r: d, dx: v[0], dy: v[1], flat: 1 }; },
  back(c, t, S) { const g = SWG(); c.lineCap = 'butt'; g.forEach((q, i) => { const a = S.rm ? 0 : sw[i].a, l = q.l + 44; const v = hang(g, i); c.save(); c.translate(q.x + v[0], q.top + v[1]); c.rotate(a); fillR(c, 'black', -q.w * .3 - 4, 0, 8, l - 20); fillR(c, 'black', q.w * .3 - 4, 0, 8, l - 20); fillR(c, 'black', -q.w * .42, l - 26, q.w * .84, 12); c.restore(); }); fillR(c, 'black', -60, -60, S.W + 120, 60 + (S.por ? 62 : 68)); } });

const KT = 3.3, kungR = () => { const { W, H, por } = S; return por ? { cx: W / 2, cy: H * .39, w: W * .84, h: H * .43, F: H * .605 } : { cx: W * .57, cy: H * .47, w: H * .92, h: H * .72, F: H * .83 }; };
add({ id: 'kung', bg: 'black', wipe: 'slam', wdur: .95, amp: 0, still: .9, enterOpt: { stagger: 0, dur: .5 }, cast: () => { const r = kungR(); return col(['yellow', 'white', 'yellow'], word('쿵', { ...r, cy: r.F - r.h / 2 })); },
  u: t => mod(t + .1, KT), tick(S, L, t) { const n = Math.floor((t + .1 - .3) / KT); if (n !== L.n) { L.n = n; if (t > .15) { S.kick(0, 900, .5); S.sound('kung'); } } },
  motion(a, it, t, S) { const u = this.u(t), r = kungR(), up = S.H * 1.35, l = it.gi * .018; return { hard: 1, flat: 1, px: r.cx, py: r.F, dy: -up * K(u + l, [[0, 1], [.3, 0, 'in3'], [2.45, 0], [2.82, 1, 'in2'], [KT, 1]]), sy: K(u, [[0, .35], [.3, .3], [.37, -.46, 'out3'], [1.25, 0, 'spring'], [2.1, 0], [2.42, -.3, 'out2'], [2.55, .3, 'out2'], [2.82, .35]]), sx: K(u, [[0, -.18], [.3, -.15], [.37, .3, 'out3'], [1.25, 0, 'spring'], [2.1, 0], [2.42, .16, 'out2'], [2.55, -.14], [2.82, -.15]]) }; },
  back(c, t, S) { const r = kungR(), { W, H } = S, u = this.u(t) - .3, D = Math.hypot(W, H); if (u > 0 && u < 2.2) { const a = E.out3(clamp(u / .75)) * D, b = E.out3(clamp((u - .16) / .85)) * D; disc(c, 'red', r.cx, r.F, a); disc(c, 'black', r.cx, r.F, b); } fillR(c, 'red', -80, r.F, W + 160, H);
    const s = u > 0 ? 1 : clamp(1 + u / .3), k = this.u(t); c.fillStyle = PAL.black; c.beginPath(); c.ellipse(r.cx, r.F + 26, r.w * .62 * (k < .3 ? k / .3 : k > 2.45 ? clamp(1 - (k - 2.45) / .4) : 1), 12, 0, 0, TAU); c.fill(); },
  front(c, t, S) { const r = kungR(), u = this.u(t) - .3, { W, H } = S, js = 'ㅋㄱㅅㅇㅏㄴㅋㅗㅈㄹ'; const n = S.por ? 6 : 10; for (let i = 0; i < n; i++) { const s = H * (.045 + .03 * rnd(i)) * (S.por ? .85 : 1), x0 = W * (.04 + .1 * i * 9 / (n - 1) + (S.por ? .03 - .012 * i : 0)), d = Math.abs(x0 - r.cx) / W, v = clamp(u - d * .22, 0, 9), T = .85 + rnd(i + 4) * .25, hh = H * (.3 - .3 * d) * (.7 + rnd(i + 8) * .5), q = v / T, y = q < 1 ? 4 * q * (1 - q) * hh : q < 1.4 ? 4 * ((q - 1) / .4) * (1 - (q - 1) / .4) * hh * .13 : 0; const j = js[i]; S.prop(c, j, x0, r.F - s / 2 - y, s * (j === 'ㅏ' ? .6 : .9), s, s * .24, ['white', 'pink', 'sky'][i % 3], {}, q > 0 && q < 1 ? (rnd(i + 2) > .5 ? 1 : -1) * q * TAU : 0); } } });

const WR = () => { const { W, H, por } = S; return por ? { cx: W / 2, w: W * .88, h: H * .42, F: H * .63 } : { cx: W * .6, w: W * .6, h: H * .72, F: H * .88 }; };
add({ id: 'wareu', bg: 'green', wipe: 'crumble', wdur: 1.35, amp: 0, enterOpt: { stagger: .035 },
  cast: () => { const r = WR(); return col(['yellow', 'white', 'yellow', 'pink', 'black', 'sky', 'white', 'pink', 'black', 'pink', 'white', 'yellow', 'white', 'sky'], word('와르르와르르', { cx: r.cx, cy: r.F - r.h / 2, w: r.w, h: r.h, cols: 3, gx: 14, gy: 10 })); },
  onEnter(S, L) { L.m = 0; L.mt = S.now; }, 
  tick(S, L, t) { if (S.rm) return; const u = S.now - L.mt; if (L.m === 0 && u > 2.9) { L.m = 1; L.mt = S.now; if (S.phys.start(WR().F)) { S.kick(0, 300, .3); S.sound('kung'); S.actors.filter(a => !a.gone).forEach((a, i) => S.phys.add(a, { x: (rnd(i + 3) - .42) * 13, y: -rnd(i) * 7, r: (rnd(i + 9) - .5) * .22 })); } } else if (L.m === 1 && u > 5.2 && !S.ptr.down) { L.m = 0; L.mt = S.now; S.recast({ move: 'hop', stagger: .045, dur: .8 }); } },
  motion(a, it, t, S) { const L = a.L, q = clamp((S.now - L.mt - 1.5) / 1.4), r = WR(); if (L.m) return; return { px: r.cx, py: r.F, r: sin(t * 13) * .035 * q * q, dx: sin(t * 13 + it.g) * 7 * q * (it.g < 3 ? 1.6 : 1) }; },
  back(c, t, S) { fillR(c, 'black', -80, WR().F, S.W + 160, S.H); } });

/* ================= 가획 ================= */
const CR = pts => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < 6; k++) { const t = k / 6, f = a => .5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3); out.push([f(0), f(1)]); } } out.push(pts.at(-1)); return out; };
const T0 = [[.275, .70], [.34, .69], [.42, .685], [.50, .72], [.545, .80], [.555, .90]];
const TONG = { rest: T0, 'ㄱ': [[.285, .715], [.36, .665], [.44, .595], [.525, .595], [.55, .72], [.555, .90]], 'ㄴ': [[.262, .615], [.262, .675], [.30, .735], [.42, .745], [.53, .785], [.555, .90]] };
const mouth = S.mouth = { t: T0.map(p => [...p]), lip: 0 };
const headBox = () => { const { W, H, por } = S; if (por) { const s = Math.min(H * .405, W * 1.0); return { x: W * .5 - s * .5, y: H * .085, s }; } const s = Math.min(H * .98, W * .56); return { x: W * .035, y: H - s * .93, s }; };
const HEAD = new Path2D('M.47 1.12 C.47 1.0 .465 .945 .435 .915 C.40 .885 .31 .90 .245 .895 C.195 .89 .178 .855 .18 .815 C.182 .79 .165 .78 .158 .765 L.158 .69 L.148 .66 L.142 .59 C.142 .575 .15 .565 .15 .55 C.12 .55 .062 .545 .058 .515 C.055 .49 .105 .43 .13 .375 C.142 .345 .128 .31 .13 .27 C.14 .12 .29 .02 .50 .02 C.74 .02 .92 .16 .92 .40 C.92 .55 .84 .64 .81 .74 C.79 .82 .80 .96 .82 1.12 Z');
const CAV = new Path2D('M.148 .672 L.225 .640 L.245 .60 C.275 .545 .36 .515 .44 .53 C.50 .54 .545 .575 .575 .64 L.59 .60 C.58 .53 .54 .485 .47 .47 C.36 .45 .24 .47 .165 .515 L.150 .50 C.24 .42 .38 .395 .50 .42 C.60 .44 .655 .52 .66 .64 C.665 .78 .67 .95 .69 1.12 L.60 1.12 C.59 1.0 .585 .95 .56 .92 L.46 .86 C.38 .83 .27 .83 .245 .79 L.232 .735 L.150 .692 Z');
const drawHead = (c, t, S, o) => {
  const B = headBox(), s = B.s, px = (x, y) => [B.x + x * s, B.y + y * s], sh = new Path2D, cv = new Path2D, m = new DOMMatrix([s, 0, 0, s, B.x, B.y]); sh.addPath(HEAD, m); cv.addPath(CAV, m);
  const e = S.rm ? 1 : E.back(clamp(t * 1.3 - .25)); c.save(); if (o.enter && !S.rm) c.translate(-(1 - e) * s * .9, 0);
  c.fillStyle = PAL[o.face]; c.fill(sh); 
  /* 감은 눈 */ c.strokeStyle = PAL[o.cav]; c.lineWidth = s * .014; c.lineCap = 'butt'; c.beginPath(); const bl = o.k === 'ㅇ' ? 1 : 0; c.arc(...px(.255, .385 - bl * .008), s * .04, PI * .12, PI * .88); c.stroke();
  c.fillStyle = PAL[o.cav]; c.fill(cv);
  c.save(); c.clip(sh);
  const T = CR(mouth.t).map(p => px(...p)); c.strokeStyle = PAL[o.k === 'ㄱ' || o.k === 'ㄴ' ? o.acc : 'pink']; c.lineWidth = s * .072; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); T.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); c.restore();
  /* 이 */ const th = o.k === 'ㅅ', q = th ? 1 + .1 * sin(t * 5) : 1; const tooth = (x, y, h, w) => { const p = new Path2D; p.moveTo(...px(x - w * .3, y)); p.lineTo(...px(x + w * .3, y)); p.lineTo(...px(x + w * .5, y + h * .4)); p.lineTo(...px(x + w * .2, y + h)); p.lineTo(...px(x - w * .2, y + h)); p.lineTo(...px(x - w * .5, y + h * .4)); p.closePath(); c.fill(p); }; c.fillStyle = PAL[th ? o.acc : o.face === 'white' ? 'white' : 'white']; tooth(.212, .628, .062 * q, .034); tooth(.212, .738, -.042 * q, .032);
  /* 입술 */ const lp = mouth.lip, lh = .05; c.fillStyle = PAL[o.k === 'ㅁ' ? o.acc : 'pink']; const lip = (y, dir) => { const p = new Path2D, a = px(.128, y), r = s * .026; p.ellipse(a[0] + s * .038, a[1], s * .046, r, dir * .12, 0, TAU); c.fill(p); }; lip(.652 + lp * .012, 1); lip(.712 - lp * .016, -1);
  /* 소리 나는 자리 */ const at = { 'ㄱ': [.525, .56], 'ㄴ': [.262, .585], 'ㅁ': [.165, .682], 'ㅅ': [.212, .675], 'ㅇ': [.622, .80] }[o.k], a = px(...at);
  if (o.k === 'ㅇ') { c.strokeStyle = PAL[o.acc]; c.lineWidth = s * .03; c.beginPath(); c.arc(a[0], a[1], s * .036 * (1 + .08 * sin(t * 4)), 0, TAU); c.stroke(); }
  if (!S.rm) { const u = mod(t, 1.4) / 1.4; c.strokeStyle = PAL[o.ring || o.acc]; c.lineWidth = s * .012 * (1 - u); c.beginPath(); c.arc(a[0], a[1], s * (.05 + E.out3(u) * .13), 0, TAU); if (u < .95) c.stroke(); }
  c.restore();
};
S.stepMouth = dt => { const st = S.live.step, k = st.mouthK; if (!k) return; const u = mod(S.now, 3.4), rel = u > 2.7 && u < 3.05 && (k === 'ㄱ' || k === 'ㄴ') && S.now - S.live.t0 > 3, T = TONG[rel ? 'rest' : k] || T0, q = 1 - Math.exp(-dt * 11); mouth.t.forEach((p, i) => { p[0] = mix(p[0], T[i][0], q); p[1] = mix(p[1], T[i][1], q); }); mouth.lip = mix(mouth.lip, k === 'ㅁ' ? 1 : 0, q); };
const slots = n => { const { W, H, por } = S; if (por) { const w = Math.min(W * .25, H * .14), g = W * .07, T = n * w + (n - 1) * g, y = H * .615; return [...Array(n)].map((_, i) => ({ x: W / 2 - T / 2 + w / 2 + i * (w + g), y, w, h: w * 1.08 })); } const x0 = W * .56, x1 = W * .965, g = W * .028, w = Math.min((x1 - x0 - g * 2) / 3 * (n === 2 ? 1.28 : 1), H * .36), y = H * .36; return [...Array(n)].map((_, i) => ({ x: x0 + w / 2 + i * (w + g), y, w, h: w * 1.12 })); };
const organ = o => {
  const chain = o.chain, n = chain.length;
  add({ id: o.id, bg: o.bg, wipe: o.wipe, wdur: o.wdur || 1.1, amp: .34, mouthK: o.k, beats: [1.9, ...Array(n - 2).fill(1.25), 1e9], beatOpt: { move: 'glide', dur: .01 }, enterOpt: { reuse: false },
    cast: (S, b, L) => { const sl = slots(n), W = sl[0].w * .232, B = headBox(), last = S.rm ? n - 1 : b; return chain.slice(0, last + 1).map(([j, ks], i) => {
      const q = sl[i], it = { j, key: o.id + i, x: q.x, y: q.y + (j === 'ㅇ' ? 0 : 0), w: j === 'ㅇ' ? Math.min(q.w, q.h) : q.w, h: q.h, W, col: o.acc, hi: ks ? { k: ks, c: o.add } : null, amp: j.length > 1 ? 0 : .34 };
      if (i === 0) { const m = { 'ㄱ': () => CR(TONG['ㄱ']), 'ㄴ': () => CR(TONG['ㄴ']), 'ㅁ': null, 'ㅅ': null, 'ㅇ': null }[o.k], cen = { 'ㄱ': [.42, .75], 'ㄴ': [.41, .76], 'ㅁ': [.165, .682], 'ㅅ': [.212, .675], 'ㅇ': [.622, .80] }[o.k];
        const sc = o.k === 'ㅇ' ? .1 * B.s / it.w : .085 * B.s / it.w, s = m ? [{ p: m().map(p => [(p[0] - cen[0]) * B.s, (p[1] - cen[1]) * B.s]), w: B.s * .072 }] : J.RIG[j](it.w * sc, it.h * sc, W * sc, {}).map(s => ({ ...s, w: W * sc }));
        it.spawn = { x: B.x + cen[0] * B.s, y: B.y + cen[1] * B.s, s }; it.enter = 'hop'; it.dur = 1.15; it.delay = .75; it.arc = S.H * .12; return it; }
      const p = sl[i - 1], base = J.RIG[j](it.w, it.h, W, {}).map((s, k) => ({ ...s, w: (s.w ?? W) * (s.k ?? 1), k: 1, p: ks.includes(k) ? s.p.map(v => [v[0] + it.w * (o.fx ?? .2), v[1] - S.H * .62]) : s.p, tag: ks.includes(k) ? 'late' : 0 }));
      it.spawn = { x: p.x, y: p.y, s: base }; it.enter = 'hop'; it.dur = 1.05; it.delay = 0; it.arc = S.H * .1; return it; }); },
    onLand(a, S) { if (a.i > 0) { S.kick(0, 130); S.sound('tok', a.i * 3); a.sqv += 3; } },
    back(c, t, S) { drawHead(c, t, S, { ...o, enter: o.k === 'ㄱ' }); } });
};
organ({ id: 'g', k: 'ㄱ', bg: 'blue', wipe: 'columns', face: 'white', cav: 'black', acc: 'yellow', ring: 'red', add: 'white', chain: [['ㄱ'], ['ㅋ', [1]]] });
organ({ id: 'n', k: 'ㄴ', bg: 'red', wipe: 'bars', face: 'white', cav: 'black', acc: 'yellow', ring: 'blue', add: 'white', chain: [['ㄴ'], ['ㄷ', [1]], ['ㅌ', [2]]] });
organ({ id: 'm', k: 'ㅁ', bg: 'yellow', wipe: 'square', face: 'white', cav: 'black', acc: 'red', add: 'black', chain: [['ㅁ'], ['ㅂ+', [2, 3]], ['ㅍ+', [4, 5, 6, 7]]] });
organ({ id: 's', k: 'ㅅ', bg: 'white', wipe: 'tooth', face: 'sky', cav: 'black', acc: 'red', add: 'blue', chain: [['ㅅ'], ['ㅈ', [2]], ['ㅊ', [3]]] });
organ({ id: 'o', k: 'ㅇ', bg: 'black', wipe: 'ball', face: 'white', cav: 'blue', acc: 'yellow', add: 'pink', chain: [['ㅇ'], ['ㆆ', [1]], ['ㅎ', [2]]] });

/* ================= 하늘 땅 사람 ================= */
const v1 = () => { const { W, H, por } = S; if (por) { const k = Math.min(W * .15, H * .075); return { dot: [W * .27, H * .2, W * .36], eu: [W * .5, H * .5, W * .84], i: [W * .74, H * .27, H * .34], k }; } const k = Math.min(W * .068, H * .11); return { dot: [W * .19, H * .36, W * .2], eu: [W * .5, H * .36, W * .32], i: [W * .81, H * .36, H * .52], k }; };
add({ id: 'cheon', bg: 'sky', wipe: 'zoom', wdur: 1.5, amp: 0,
  cast: () => { const v = v1(), e = { enter: 'wait' }; return [{ j: 'ㆍ', x: v.dot[0], y: v.dot[1], w: v.dot[2], h: v.dot[2], W: v.k, col: 'red', key: 'd0' }, { j: 'ㅡ', x: v.eu[0], y: v.eu[1], w: v.eu[2], h: v.k, W: v.k, col: 'blue', key: 'b0' }, { j: 'ㅣ', x: v.i[0], y: v.i[1], w: v.k, h: v.i[2], W: v.k, col: 'white', key: 'b1' }]; },
  motion(a, it, t, S) { const k = clamp((t - .9) / 1), H = S.H; if (it.j === 'ㆍ') return { hard: 1, dy: (1 - E.bigBack(clamp((t - .5) / .9))) * H * .8 + sin(t * 1.7) * H * .012 * k, sx: sin(t * 1.7) * .02 }; if (it.j === 'ㅡ') return { hard: 1, sx: E.back(clamp((t - .9) / .6)) - 1, sy: .0, dy: 0, o: { a: it.W * .55 * Math.exp(-Math.max(0, t - 1.3) * 2.6) * (t > 1.3 ? 1 : 0), f: -t * 12 } }; return { hard: 1, px: it.x, py: it.y + it.h / 2, r: (1 - K(t - 1.15, [[0, 0], [.55, 1.08, 'io3'], [.72, .97], [.88, 1]])) * PI / 2 + sin(t * 2.3) * .03 * k, flat: 1 }; } });
/* 점과 막대: 둥근 점(처음 모양) ↔ 짧은 획(오늘날 모양) */
const VS = [['ㅗ', 'h', 0, -1], ['ㅏ', 'v', 1, 0], ['ㅜ', 'h', 0, 1], ['ㅓ', 'v', -1, 0]];
const vCells = () => { const { W, H, por } = S; return por ? [0, 1, 2, 3].map(i => ({ x: W * (i % 2 ? .75 : .25), y: H * (i < 2 ? .215 : .465), s: Math.min(W * .4, H * .215) })) : [0, 1, 2, 3].map(i => ({ x: W * (.142 + i * .2387), y: H * .4, s: Math.min(W * .205, H * .44) })); };
const vowels = (id, two, bg, bar, dot, wipe) => add({ id, bg, wipe, wdur: 1.15, amp: 0, beats: [2.7, 2.6], loop: 0, beatOpt: { move: 'snap', dur: .55, stagger: .05 }, enterOpt: { dur: .85, stagger: .05 },
  cast: (S, b) => { const out = []; b = S.rm ? 1 : b; vCells().forEach((c, i) => { const [, o, dx, dy] = VS[i], k = c.s * .235, L = c.s, off = c.s * .1, bx = c.x - dx * off, by = c.y - dy * off; out.push({ j: o === 'h' ? 'ㅡ' : 'ㅣ', key: 'b' + i, x: bx, y: by, w: o === 'h' ? L : k, h: o === 'h' ? k : L, W: k, col: bar, g: i, bar: 1, spawn: { x: bx, y: by, k: 0 }, enter: 'snap' });
    (two ? [-1, 1] : [0]).forEach((s, q) => { const sp = s * c.s * .23, d = k * 1.24, r = b ? k * 1.12 : k * 1.42 + d * 0, x = bx + dx * r + (dx ? 0 : sp), y = by + dy * r + (dy ? 0 : sp), len = k * 1.25; const base = { key: (q ? 'e' : 'd') + i, col: dot, g: i, dx, dy, x, y, dotk: q, spawn: { x: two ? bx + dx * r : S.W / 2, y: two ? by + dy * r : S.H * .3, k: two ? 1 : .2 } }; out.push(b ? { ...base, j: dy ? 'ㅣ' : 'ㅡ', w: dy ? k : len, h: dy ? len : k, W: k, col: bar } : { ...base, j: 'ㆍ', w: d, h: d, W: k }); }); }); return out; },
  motion(a, it, t, S) { const L = a.L; if (L.beat) return { dx: 0 }; const u = mod(S.now - L.bt - .5 - it.g * .16 - (it.dotk || 0) * .1, 1.1), c = vCells()[it.g]; if (it.bar) { const v = VS[it.g], h = K(u, [[0, 0], [.02, 1], [.4, 0, 'spring']]); return { dx: -v[2] * h * 9, dy: -v[3] * h * 9 }; } const h = K(u, [[0, 0], [.32, 1, 'out2'], [.64, 0, 'in2'], [.64, 0]]), s = K(u, [[0, 1], [.12, 0], [.6, -.4], [.66, 1], [.86, 0]]); return { dx: it.dx * h * c.s * .22, dy: it.dy * h * c.s * .22, sx: s * (it.dx ? -.16 : .12), sy: s * (it.dy ? -.16 : .12) }; } });
vowels('chochul', 0, 'pink', 'black', 'red', 'columns');
vowels('jaechul', 1, 'green', 'white', 'yellow', 'bars');

/* ================= 직접 쳐 보기 ================= */
S.text = '획획';
const PC = ['red', 'blue', 'black', 'green', 'pink', 'yellow'];
const playR = () => { const { W, H, por } = S; return por ? { x0: 14, x1: W - 14, y0: H * .235, y1: H * .66 } : { x0: W * .04, x1: W * .96, y0: H * .2, y1: H * .75 }; };
add({ id: 'play', bg: 'white', wipe: 'square', wdur: 1.1, amp: .3, enterOpt: { stagger: .04 },
  cast: () => { const s = J.fromKeys(S.text).replace(/[^가-힣ㄱ-ㅎㅏ-ㅣ ]/g, '').slice(0, 12), r = playR(), w = r.x1 - r.x0, h = r.y1 - r.y0, n = Math.max(1, [...s].length); if (!s.trim()) return []; let best = [0, 1]; for (let c = 1; c <= n; c++) { const m = Math.min(w / c, h / Math.ceil(n / c) * 1.12); if (m > best[0] + 1) best = [m, c]; }
    const cols = best[1], rows = Math.ceil(n / cols), ch = Math.min(h / rows, w / cols * 1.15), cw = Math.min(w / cols, ch * 1.25), cnt = {};
    return word(s, { cx: S.W / 2, cy: (r.y0 + r.y1) / 2, w: cw * cols, h: ch * rows, cols, gx: cw * .06, gy: ch * .07, vary: 1.5 }).map((p, i) => { const id = `${p.g}${p.role || 'x'}`; cnt[id] = (cnt[id] || 0) + 1; return { ...p, key: `p${id}${cnt[id]}`, col: PC[(p.g * 2 + p.gi + (p.g / 3 | 0)) % 6], spawn: S.typeFrom ? { x: S.typeFrom.x + (rnd(i) - .5) * 60, y: S.typeFrom.y, k: .12, r: (rnd(i + 5) - .5) * 5 } : undefined }; }); },
  back(c, t, S) { const F = S.playFloor || S.H * .8; fillR(c, 'black', -80, F, S.W + 160, S.H); } });

/* ================= 커튼콜 ================= */
const ALL = [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ'];
add({ id: 'call', bg: 'red', wipe: 'curtain', wdur: 1.35, amp: .5, enterOpt: { stagger: .025, dur: .9, enter: 'rise' },
  cast: () => { const { W, H, por } = S, rows = por ? [6, 6, 6, 6] : [7, 7, 10], T = por ? H * .1 : H * .115, B = por ? H * .52 : H * .66, rh = (B - T) / rows.length, cs = ['white', 'yellow', 'black', 'pink', 'sky'], out = []; let k = 0; rows.forEach((n, r) => { const pw = Math.min(W * (por ? .94 : .9), n * rh * 1.35), cw = pw / n; for (let i = 0; i < n; i++, k++) { const j = ALL[k], h = rh * .74, w = Math.min(cw * .74, h * 1.02), th = Math.min(h * .2, w * .26), V = 'ㅏㅑㅓㅕ'.includes(j), HV = 'ㅗㅛㅜㅠ'.includes(j), hh = j === 'ㅡ' ? th : HV ? h * .6 : j === 'ㅇ' ? w : h * ('ㅎㅌㄹㅊ'.includes(j) ? 1 : .88), y = T + rh * (r + 1) - rh * .1; out.push({ j, key: 'c' + j, x: W / 2 - pw / 2 + cw * (i + .5), y: y - hh / 2 - (j === 'ㅡ' ? 0 : 0), w: j === 'ㅣ' ? th : V ? w * .62 : w, h: hh, W: th, col: cs[(k * 3 + r) % 5], ci: i, ri: r }); } }); return out; },
  motion(a, it, t, S) { const u = mod(t - 1.6 - it.ci * .06 - it.ri * .16, 5.2), b = K(u, [[0, 0], [.18, -.12, 'out2'], [.6, 1, 'io3'], [1.15, .94], [1.7, 0, 'back']]); return { px: it.x, py: it.y + it.h / 2, r: b * .5, sy: -b * .12, dy: 0 }; },
  back(c, t, S) { const { W, H, por } = S, rows = por ? 4 : 3, T = por ? H * .1 : H * .115, B = por ? H * .52 : H * .66, rh = (B - T) / rows; for (let i = 0; i < rows; i++) { const g = S.rm ? 1 : E.out3(clamp(t * 1.3 - .3 - i * .12)); fillR(c, 'black', W / 2 - W * .6 * g, T + rh * (i + 1) - rh * .1, W * 1.2 * g, Math.max(5, H * .007)); } } });
})();
