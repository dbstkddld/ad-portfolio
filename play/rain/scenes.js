// 창밖의 거리. 모든 간판·건물·버스·사람은 캔버스에 그려 아틀라스에 올리고, 작은 3D 무대에 세운다.
import { rng } from './audio.js';
const TOMATO = '#e8452c', MILK = '#fff1d6', TEAL = '#1f7f73', PALE = '#dcefe2', WARM = '#ffc68a';
const F = { black: '"Black Han Sans"', hyeon: '"Do Hyeon"', jua: '"Jua"' };

export class Atlas {
  constructor(size) { this.size = size; const c = () => { const k = document.createElement('canvas'); k.width = k.height = size; return k; }; this.D = c(); this.E = c(); this.d = this.D.getContext('2d'); this.e = this.E.getContext('2d'); this.e.fillStyle = '#000'; this.e.fillRect(0, 0, size, size); this.x = 0; this.y = 0; this.row = 0; this.t = {}; this.tile('white', 16, 16, (d, e, w, h) => { d.fillStyle = e.fillStyle = '#fff'; d.fillRect(-4, -4, w + 8, h + 8); e.fillRect(-4, -4, w + 8, h + 8); }); }
  tile(name, w, h, paint) { (this.q ||= []).push([name, w, h, paint]); return this.t[name] = { w, h }; }
  // 키 큰 순서로 채워 넣고 그때 그린다
  pack() {
    const P = 6; for (const [name, w, h, paint] of this.q.sort((a, b) => b[2] - a[2])) {
      if (this.x + w + P * 2 > this.size) { this.x = 0; this.y += this.row; this.row = 0; } if (this.y + h + P * 2 > this.size) console.warn('atlas full', name);
      const X = this.x + P, Y = this.y + P; for (const c of [this.d, this.e]) { c.save(); c.beginPath(); c.rect(X - P + 1, Y - P + 1, w + P * 2 - 2, h + P * 2 - 2); c.clip(); c.translate(X, Y); } paint(this.d, this.e, w, h); this.d.restore(); this.e.restore();
      this.x += w + P * 2; this.row = Math.max(this.row, h + P * 2); Object.assign(this.t[name], { u0: X / this.size, v0: Y / this.size, u1: (X + w) / this.size, v1: (Y + h) / this.size });
    } this.q = []; return this;
  }
}
const rect = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const rr = (c, col, x, y, w, h, r) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const poly = (c, col, p) => { c.fillStyle = col; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.min(255, Math.round(v * k))).join(',')})`; };
function grime(d, w, h, R, n = 26, col = '4,16,18') { for (let i = 0; i < n; i++) { const x = R() * w, l = (.2 + R() * .7) * h, y = R() * h * .5; const g = d.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, `rgba(${col},${.1 + R() * .3})`); g.addColorStop(1, `rgba(${col},0)`); rect(d, g, x, y, 1 + R() * 10, l); } }

/* 간판 */
function sign(A, name, w, h, text, { bg = TOMATO, fg = MILK, font = F.black, sub, k = 1, round = 6 } = {}) {
  return A.tile(name, w, h, (d, e) => {
    const vert = h > w; rr(d, '#1a2524', 0, 0, w, h, round); rr(d, shade(bg, .75), 4, 4, w - 8, h - 8, round);
    rr(e, shade(bg, (bg === MILK || bg[1] > 'c' && bg !== TOMATO && bg[1] !== 'e' ? .7 : .92) * k), 4, 4, w - 8, h - 8, round);
    // 형광등 관이 비치는 얼룩
    const n = vert ? 2 : 3; for (let i = 0; i < n; i++) { const g = vert ? e.createLinearGradient(w * (i + .5) / n - w * .2, 0, w * (i + .5) / n + w * .2, 0) : e.createLinearGradient(0, h * (i + .5) / n - h * .17, 0, h * (i + .5) / n + h * .17); g.addColorStop(0, 'rgba(255,240,215,0)'); g.addColorStop(.5, 'rgba(255,240,215,.2)'); g.addColorStop(1, 'rgba(255,240,215,0)'); rect(e, g, 5, 5, w - 10, h - 10); }
    for (const c of [d, e]) {
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; const T = [...text];
      if (vert) { const H = h - (sub ? 60 : 24), s = Math.min(w * .8, H / T.length * 1.0); c.font = `${s}px ${F.black === font ? F.black : font}, sans-serif`; T.forEach((t, i) => c.fillText(t, w / 2, 12 + H * (i + .5) / T.length + s * .04)); if (sub) { c.font = `${w * .3}px ${F.hyeon}, sans-serif`; c.fillText(sub, w / 2, h - 28); } }
      else { let s = h * .72; c.font = `${s}px ${font}, sans-serif`; const m = c.measureText(text).width; if (m > w * .86) { s *= w * .86 / m; c.font = `${s}px ${font}, sans-serif`; } c.fillText(text, w / 2, h / 2 + s * .05); }
    }
    grime(e, w, h, rng(w * h + text.length), 9, '0,0,0');
  });
}
/* 건물 옆면: 8m × 10m */
function facade(A, name, { seed, wall, kind = 'brick', floors = 3, shop = 'glass', films = '', lit = .4 }) {
  return A.tile(name, 440, 560, (d, e, w, h) => {
    const R = rng(seed); rect(d, wall, 0, 0, w, h);
    if (kind === 'brick') { for (let y = 0; y < h; y += 7) for (let x = (y / 7 % 2) * 9 - 9; x < w; x += 18) rect(d, `rgba(${R() > .5 ? '255,220,190' : '0,10,12'},${R() * .13})`, x, y, 17, 6); }
    else if (kind === 'tile') { for (let y = 0; y < h; y += 13) for (let x = 0; x < w; x += 13) rect(d, `rgba(${R() > .5 ? '235,255,245' : '0,20,22'},${R() * .14})`, x, y, 12, 12); }
    else for (let i = 0; i < 260; i++) rect(d, `rgba(0,10,12,${R() * .1})`, R() * w, R() * h, 30 + R() * 80, 4 + R() * 24);
    const gh = 176, fh = (h - gh) / floors;
    for (let f = 0; f < floors; f++) {
      const y0 = f * fh, wy = y0 + fh * .24, wh = fh * .52, n = R() > .5 ? 3 : 4, ww = w / n; rect(d, 'rgba(0,0,0,.28)', 0, y0 + fh - 5, w, 5); rect(d, 'rgba(255,255,255,.06)', 0, y0 + fh - 8, w, 3);
      const wide = films && f === floors - 1;
      for (let i = 0; i < n; i++) {
        const x = i * ww + (wide ? 4 : ww * .14), W = wide ? ww - 8 : ww * .72, on = wide || R() < lit, warm = R() > .45 ? WARM : PALE;
        rect(d, '#0a1718', x - 4, wy - 4, W + 8, wh + 10); rect(d, '#12292b', x, wy, W, wh); rect(d, 'rgba(255,255,255,.12)', x - 4, wy + wh + 4, W + 8, 3);
        if (on) { const g = e.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, shade(warm, .72)); g.addColorStop(1, shade(warm, .3)); rect(e, g, x, wy, W, wh); if (!wide && R() > .4) { rect(e, 'rgba(0,0,0,.5)', x, wy, W * (.2 + R() * .4), wh); } if (!wide && R() > .55) { e.fillStyle = 'rgba(0,0,0,.75)'; e.beginPath(); e.arc(x + W * .6, wy + wh * .56, wh * .13, 0, 7); e.fill(); e.fillRect(x + W * .6 - wh * .2, wy + wh * .68, wh * .4, wh * .4); } }
        rect(d, '#223b3b', x + W / 2 - 2, wy, 4, wh); rect(e, '#000', x + W / 2 - 2, wy, 4, wh);
        if (wide && films[i]) for (const c of [d, e]) { c.font = `${wh * .82}px ${F.hyeon}, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = c === e ? shade(TOMATO, .9) : '#8d2a1c'; c.fillText(films[i], x + W / 2, wy + wh * .55); }
        if (R() > .72 && f) { rr(d, '#a9b5ad', x + W * .2, wy + wh + 10, 38, 26, 2); rr(d, '#4b5a57', x + W * .2 + 7, wy + wh + 13, 20, 20, 10); }
      }
    }
    grime(d, w, h - gh, R); for (let i = 0; i < 3; i++) rect(d, 'rgba(10,22,22,.75)', R() * w, 0, 4, h - gh); // 배관
    const y = h - gh; rect(d, '#0c1818', 0, y, w, gh); rect(d, '#2c3b39', 0, y, w, 6);
    const half = shop === 'mix' ? w * .5 : shop === 'shutter' ? w : 0;
    if (half) { for (let k = y + 34; k < h; k += 7) rect(d, k % 2 ? '#5f716c' : '#41524e', 10, k, half - 20, 5); grime(d, half, h, R, 10); d.fillStyle = 'rgba(232,69,44,.6)'; d.font = `26px ${F.hyeon}, sans-serif`; d.fillText('주차금지', half * .28, y + 110); }
    if (half < w) {
      const x0 = half + 8, W = w - half - 16, g = e.createLinearGradient(0, y + 30, 0, h); g.addColorStop(0, '#fff3da'); g.addColorStop(.5, '#d8c9a4'); g.addColorStop(1, '#5d5640'); rect(d, '#253330', x0, y + 30, W, gh - 36); rect(e, g, x0, y + 30, W, gh - 36);
      for (let s = 0; s < 3; s++) { const sy = y + 62 + s * 34; rect(e, 'rgba(20,20,14,.75)', x0, sy, W, 4); for (let x = x0 + 4; x < x0 + W - 8;) { const ww = 6 + R() * 13, hh = 9 + R() * 17; rect(e, pick(R, ['#8f2f1d', '#1b4b43', '#c3b48c', '#3a2d1c', '#e2694a', '#0f2b2a']), x, sy - hh, ww, hh); x += ww + R() * 6; } }
      const nd = Math.max(2, Math.round(W / 105)); for (let i = 0; i <= nd; i++) { rect(e, '#000', x0 + W * i / nd - 4, y + 26, 8, gh); rect(d, '#51615d', x0 + W * i / nd - 4, y + 26, 8, gh); }
      e.fillStyle = 'rgba(0,0,0,.86)'; const px = x0 + W * (.3 + R() * .4); e.beginPath(); e.arc(px, y + 80, 11, 0, 7); e.fill(); e.beginPath(); e.roundRect(px - 18, y + 92, 36, 80, 12); e.fill();
    }
  });
}
const pick = (R, a) => a[Math.floor(R() * a.length)];
function person(A, name, umb, coat, clear, back) {
  return A.tile(name, 150, 240, (d, e, w, h) => {
    const cx = 75; d.strokeStyle = '#0a1414'; d.lineWidth = 3; d.beginPath(); d.moveTo(cx + 12, 20); d.lineTo(cx + 12, 118); d.stroke();
    rr(d, coat, cx - 21, 84, 42, 84, 15); poly(d, shade(coat, .8), [[cx - 23, 150], [cx + 23, 150], [cx + 27, 178], [cx - 27, 178]]); d.fillStyle = back ? '#0b1413' : '#8a6a55'; d.beginPath(); d.arc(cx - 1, 72, 13, 0, 7); d.fill(); if (!back) { d.fillStyle = '#0b1413'; d.beginPath(); d.arc(cx - 1, 68, 14, 3.1, 6.3); d.fill(); }
    poly(d, '#0b1616', [[cx - 15, 170], [cx - 2, 170], [cx - 6, 234], [cx - 18, 234]]); poly(d, '#101c1c', [[cx + 2, 170], [cx + 15, 170], [cx + 22, 230], [cx + 11, 233]]); rect(d, '#d8d3c2', cx - 20, 230, 15, 6); rect(d, '#d8d3c2', cx + 11, 229, 14, 6);
    const U = c => { c.beginPath(); c.moveTo(6, 62); c.bezierCurveTo(12, 4, 138, 4, 146, 62); c.quadraticCurveTo(134, 52, 122, 62); c.quadraticCurveTo(110, 52, 98, 62); c.quadraticCurveTo(86, 52, 75, 62); c.quadraticCurveTo(62, 52, 52, 62); c.quadraticCurveTo(40, 52, 29, 62); c.quadraticCurveTo(18, 52, 6, 62); c.closePath(); };
    U(d); const g = d.createLinearGradient(0, 10, 0, 64); g.addColorStop(0, shade(umb, 1.15)); g.addColorStop(1, shade(umb, .55)); d.fillStyle = g; d.globalAlpha = clear ? .8 : 1; d.fill(); d.globalAlpha = 1; d.strokeStyle = 'rgba(255,245,225,.4)'; d.lineWidth = 1.4; for (const x of [29, 52, 98, 122]) { d.beginPath(); d.moveTo(x, 62); d.quadraticCurveTo((x + 75) / 2, 26, 76, 17); d.stroke(); }
    U(e); e.fillStyle = shade(umb, clear ? .2 : .12); e.fill(); e.strokeStyle = 'rgba(255,240,215,.34)'; e.lineWidth = 2; e.beginPath(); e.moveTo(10, 52); e.bezierCurveTo(18, 8, 132, 8, 142, 52); e.stroke();
  });
}
function vehicles(A) {
  A.tile('bus', 720, 216, (d, e, w, h) => {
    rr(d, '#2c7a5c', 4, 6, w - 8, 176, 18); rect(d, '#efe6cf', 4, 122, w - 8, 9); rect(d, '#1c5a44', 4, 150, w - 8, 32); rr(d, '#0b1a1a', 16, 26, w - 32, 82, 8);
    const g = e.createLinearGradient(0, 26, 0, 108); g.addColorStop(0, '#fff6e0'); g.addColorStop(.55, '#d9cba4'); g.addColorStop(1, '#7d735a'); rr(e, g, 18, 28, w - 36, 78, 7);
    const R = rng(8); for (let i = 0; i < 9; i++) { const x = 50 + i * 74 + R() * 14; if (R() < .82) { e.fillStyle = '#0c1614'; e.beginPath(); e.arc(x, 66 + R() * 7, 10.5, 0, 7); e.fill(); e.beginPath(); e.roundRect(x - 19, 78 + R() * 4, 38, 40, 11); e.fill(); } } for (let x = 18; x < w; x += 98) { rect(e, '#000', x - 4, 24, 8, 88); rect(d, '#102422', x - 4, 24, 8, 88); } for (let x = 40; x < w - 40; x += 26) { e.strokeStyle = 'rgba(30,26,18,.8)'; e.lineWidth = 2; e.beginPath(); e.moveTo(x, 28); e.lineTo(x, 40); e.arc(x, 45, 4, -1.5, 5); e.stroke(); }
    rr(d, '#0a1212', 292, 9, 176, 17, 3); for (const c of [e]) { c.fillStyle = '#ff7a4e'; c.font = `16px ${F.hyeon}, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('6번  비내골 ↔ 물끄럼동', 380, 18); }
    d.fillStyle = '#f3ead6'; d.font = `30px ${F.black}, sans-serif`; d.fillText('6', 60, 150); for (const x of [130, 560]) { d.fillStyle = '#050a0a'; d.beginPath(); d.arc(x, 184, 30, 0, 7); d.fill(); d.fillStyle = '#6d7a75'; d.beginPath(); d.arc(x, 184, 14, 0, 7); d.fill(); }
    rr(e, '#ff4a2c', w - 14, 128, 9, 20, 3); rr(e, '#fff4d8', 5, 140, 12, 16, 4);
  });
  A.tile('carF', 210, 150, (d, e) => { poly(d, '#121f20', [[46, 18], [164, 18], [188, 70], [22, 70]]); rr(d, '#1d3334', 8, 62, 194, 68, 16); poly(d, '#0a1213', [[52, 24], [158, 24], [178, 66], [32, 66]]); rect(d, '#071010', 60, 88, 90, 18); rr(d, '#04090a', 20, 118, 34, 30, 6); rr(d, '#04090a', 156, 118, 34, 30, 6); for (const x of [36, 174]) { const g = e.createRadialGradient(x, 88, 2, x, 88, 26); g.addColorStop(0, '#fffdf2'); g.addColorStop(.45, '#fff0cc'); g.addColorStop(1, '#000'); e.fillStyle = g; e.beginPath(); e.ellipse(x, 88, 24, 15, 0, 0, 7); e.fill(); } rr(e, '#fff0cc', 78, 4, 54, 15, 4); e.fillStyle = '#5a1a10'; e.font = `13px ${F.hyeon}`; e.textAlign = 'center'; e.fillText('택시', 105, 16); });
  A.tile('carR', 210, 150, (d, e) => { poly(d, '#1a2626', [[46, 20], [164, 20], [186, 70], [24, 70]]); rr(d, '#d8d2c0', 8, 62, 194, 68, 16); poly(d, '#0a1213', [[54, 26], [156, 26], [174, 64], [36, 64]]); rr(d, '#04090a', 20, 118, 34, 30, 6); rr(d, '#04090a', 156, 118, 34, 30, 6); for (const x of [14, 156]) rr(e, '#ff2f18', x, 78, 40, 17, 5); rect(e, '#9b9078', 84, 92, 42, 15); });
  A.tile('scooter', 150, 170, (d, e) => { d.fillStyle = '#050a0a'; for (const x of [32, 118]) { d.beginPath(); d.arc(x, 142, 20, 0, 7); d.fill(); } poly(d, '#8c2a1a', [[24, 112], [70, 108], [92, 124], [112, 78], [126, 78], [124, 134], [40, 136]]); rr(d, '#b5341f', 10, 62, 52, 46, 6); d.strokeStyle = '#0a1212'; d.lineWidth = 6; d.beginPath(); d.moveTo(116, 82); d.lineTo(106, 50); d.lineTo(92, 46); d.stroke(); rect(e, '#ff3a20', 10, 112, 9, 12); d.fillStyle = MILK; d.font = `20px ${F.jua}`; d.fillText('배달', 17, 92); });
}
export function cityAtlas() {
  const A = new Atlas(2048);
  facade(A, 'f0', { seed: 4, wall: '#6d3c30', kind: 'brick', films: '속셈영어', shop: 'glass', lit: .45 });
  facade(A, 'f1', { seed: 9, wall: '#5d7772', kind: 'tile', shop: 'mix', lit: .5 });
  facade(A, 'f2', { seed: 15, wall: '#827a68', kind: 'plaster', films: '당구장', shop: 'glass', lit: .35 });
  facade(A, 'f3', { seed: 23, wall: '#3f5552', kind: 'tile', shop: 'shutter', lit: .32 });
  facade(A, 'f4', { seed: 31, wall: '#7a4a38', kind: 'brick', shop: 'mix', lit: .5 });
  const S = (n, w, h, t, o) => sign(A, n, w, h, t, o);
  S('v0', 92, 330, '노래연습장', { bg: TOMATO }); S('v1', 92, 300, '칼국수', { bg: MILK, fg: '#c8321c' }); S('v2', 92, 270, '물끄럼', { bg: TEAL, sub: '음반' }); S('v3', 92, 300, '전당포', { bg: MILK, fg: '#17524a' }); S('v4', 92, 300, '우산수리', { bg: '#c93a24' });
  S('v5', 92, 240, '다방', { bg: '#f7dcae', fg: '#6b2a18', font: F.jua }); S('v6', 92, 300, '여인숙', { bg: '#256e65' }); S('v7', 92, 230, '기원', { bg: MILK, fg: '#1b2a29' }); S('v8', 92, 300, '만화가게', { bg: '#d9492f' });
  S('sq0', 150, 150, '약', { bg: MILK, fg: '#1d8a63', round: 14 }); S('sq1', 150, 150, '밤', { bg: '#c93a24', round: 75 }); S('sq2', 150, 150, '쌀', { bg: MILK, fg: '#b3301c', round: 12 });
  S('h0', 400, 84, '장마분식', { bg: TOMATO }); S('h1', 400, 84, '골목슈퍼', { bg: MILK, fg: '#c8321c', font: F.jua }); S('h2', 400, 84, '백조세탁', { bg: '#dfeee6', fg: '#17665b' }); S('h3', 400, 84, '늦은밤 해장국', { bg: '#b93220' });
  S('h4', 400, 84, '소나기 전파사', { bg: '#1c6a60' });
  A.tile('barber', 46, 180, (d, e, w, h) => { rr(d, '#c9c9ba', 0, 0, w, h, 14); e.save(); e.beginPath(); e.rect(6, 22, w - 12, h - 44); e.clip(); for (let y = -60; y < h; y += 36) { poly(e, '#ff4a30', [[0, y + 30], [w, y], [w, y + 12], [0, y + 42]]); poly(e, '#2c9a8c', [[0, y + 48], [w, y + 18], [w, y + 30], [0, y + 60]]); poly(e, '#fff0d8', [[0, y + 42], [w, y + 12], [w, y + 18], [0, y + 48]]); } e.restore(); });
  vehicles(A);
  person(A, 'p0', '#e8452c', '#20302f', 0, 1); person(A, 'p1', '#e6efe6', '#3c4a45', 1, 0); person(A, 'p2', '#1c5f57', '#5d4a3c', 0, 0); person(A, 'p3', '#17211f', '#7c7767', 0, 1); person(A, 'p4', '#f3dfb4', '#6e2a1d', 0, 0);
  A.tile('traffic', 260, 74, (d, e, w, h) => { rr(d, '#0c1614', 0, 0, w, h, 16); for (let i = 0; i < 4; i++) { d.fillStyle = ['#3d130d', '#3a3015', '#123329', '#123329'][i]; d.beginPath(); d.arc(35 + i * 63, 37, 25, 0, 7); d.fill(); } });
  ['#ff3a22', '#ffd27a', '#4be0a4'].forEach((c, i) => A.tile('lamp' + i, 56, 56, (d, e) => { for (const k of [d, e]) { const g = k.createRadialGradient(28, 28, 3, 28, 28, 27); g.addColorStop(0, '#fff4e0'); g.addColorStop(.35, c); g.addColorStop(1, shade(c, .7)); k.fillStyle = g; k.beginPath(); k.arc(28, 28, 26, 0, 7); k.fill(); } }));
  A.tile('walk', 60, 116, (d, e) => { rr(d, '#0c1614', 0, 0, 60, 116, 8); e.fillStyle = '#4be0a4'; e.beginPath(); e.arc(30, 70, 6, 0, 7); e.fill(); e.lineWidth = 6; e.strokeStyle = '#4be0a4'; e.beginPath(); e.moveTo(30, 78); e.lineTo(30, 92); e.lineTo(20, 106); e.moveTo(30, 92); e.lineTo(41, 105); e.stroke(); });
  A.tile('pole', 120, 520, (d, e, w, h) => { const g = d.createLinearGradient(46, 0, 74, 0); g.addColorStop(0, '#5d6d68'); g.addColorStop(.4, '#9aa79f'); g.addColorStop(1, '#2c3a38'); rect(d, g, 48, 0, 24, h); rect(d, '#25302f', 0, 26, 120, 8); rect(d, '#25302f', 8, 62, 104, 7); for (const x of [6, 32, 84, 110]) { rr(d, '#d9ded3', x - 5, 10, 10, 18, 4); } rr(d, '#6f7d78', 4, 86, 42, 74, 9); rr(d, '#56645f', 76, 96, 40, 66, 9); for (let y = 400; y < 500; y += 24) poly(d, y % 48 ? '#d8b45c' : '#141c1b', [[48, y], [72, y - 12], [72, y + 12], [48, y + 24]]); rect(d, '#efe6cf', 50, 330, 20, 40); rect(d, '#c8321c', 50, 336, 20, 8); });
  A.tile('lampHead', 150, 70, (d, e) => { poly(d, '#3b4a47', [[0, 20], [100, 6], [148, 22], [146, 38], [0, 30]]); const g = e.createLinearGradient(0, 34, 0, 60); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#ffe6bd'); e.fillStyle = g; e.beginPath(); e.ellipse(116, 42, 32, 13, .06, 0, 7); e.fill(); d.fillStyle = '#ddd'; d.beginPath(); d.ellipse(116, 42, 32, 13, .06, 0, 7); d.fill(); });
  A.tile('tubs', 260, 150, (d) => { const tub = (x, y, w, h, c) => { poly(d, c, [[x, y], [x + w, y], [x + w * .88, y + h], [x + w * .12, y + h]]); rect(d, shade(c, 1.3), x - 3, y - 4, w + 6, 8); }; const leaf = (x, y, R) => { for (let i = 0; i < 16; i++) { d.save(); d.translate(x, y); d.rotate((R() - .5) * 2.4); d.fillStyle = pick(R, ['#1d4b3b', '#2a644d', '#12362c']); d.beginPath(); d.ellipse(0, -26 - R() * 24, 6, 20, 0, 0, 7); d.fill(); d.restore(); } }; const R = rng(5); leaf(52, 84, R); leaf(132, 76, R); leaf(212, 96, R); tub(10, 82, 86, 64, '#a5402c'); tub(104, 74, 60, 72, '#5a6a64'); tub(176, 92, 74, 54, '#a5402c'); });
  A.tile('apt', 640, 300, (d, e, w, h) => { const R = rng(77); let x = 0; while (x < w) { const W = 46 + R() * 60, H = 110 + R() * 180; rect(d, '#1c3538', x, h - H, W, H); for (let yy = h - H + 10; yy < h; yy += 11) for (let xx = x + 5; xx < x + W - 7; xx += 10) if (R() < .34) rect(e, shade(pick(R, [WARM, MILK, PALE]), .35 + R() * .5), xx, yy, 6, 5); if (R() > .5) rect(e, '#ff3a22', x + W / 2, h - H - 5, 4, 4); x += W + R() * 12 - 3; } });
  A.tile('stairs', 300, 260, (d, e, w, h) => { for (let i = 0; i < 14; i++) { const y = h - i * 18.5; rect(d, i % 2 ? '#74827b' : '#7f8d85', 0, y - 18.5, w, 12); rect(d, '#2d3d3a', 0, y - 6.5, w, 7); } d.strokeStyle = '#2c6c60'; d.lineWidth = 7; d.beginPath(); d.moveTo(w / 2, h); d.lineTo(w / 2, 30); d.stroke(); });
  return A.pack();
}

/* ---------- 무대 ---------- */
export class Geo {
  constructor() { this.a = []; }
  quad(p, t, { n = [0, 0, 1], id = 0, tint = [1, 1, 1], em = 1, u = [0, 1], v = [0, 1], flip = false } = {}) {
    const U = q => t.u0 + (t.u1 - t.u0) * (flip ? u[1] - (u[1] - u[0]) * q : u[0] + (u[1] - u[0]) * q), V = q => t.v0 + (t.v1 - t.v0) * (v[0] + (v[1] - v[0]) * q);
    const c = [[p[0], U(0), V(1)], [p[1], U(1), V(1)], [p[2], U(1), V(0)], [p[3], U(0), V(0)]]; for (const i of [0, 1, 2, 0, 2, 3]) { const [q, uu, vv] = c[i]; this.a.push(q[0], q[1], q[2], uu, vv, n[0], n[1], n[2], id, tint[0], tint[1], tint[2], em); }
  }
  bill(x, y, z, w, h, t, o = {}) { const r = o.rot || 0, c = Math.cos(r), s = Math.sin(r), P = (a, b) => [x + a * c - b * s, y + a * s + b * c, z]; this.quad([P(-w / 2, 0), P(w / 2, 0), P(w / 2, h), P(-w / 2, h)], t, o); }
  side(x, y, z0, z1, h, t, o = {}) { const L = x < 0; this.quad(L ? [[x, y, z0], [x, y, z1], [x, y + h, z1], [x, y + h, z0]] : [[x, y, z1], [x, y, z0], [x, y + h, z0], [x, y + h, z1]], t, { n: [L ? 1 : -1, 0, 0], ...o }); }
  line(a, b, th, t, tint) { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * th, ny = dx / l * th; this.quad([[a[0] - nx, a[1] - ny, a[2]], [b[0] - nx, b[1] - ny, b[2]], [b[0] + nx, b[1] + ny, b[2]], [a[0] + nx, a[1] + ny, a[2]]], t, { tint, em: 0 }); }
  wire(a, b, sag, th, t) { let p = a; for (let i = 1; i <= 12; i++) { const k = i / 12, q = a.map((v, j) => v + (b[j] - v) * k); q[1] -= sag * 4 * k * (1 - k); this.line(p, q, th, t, [.05, .1, .1]); p = q; } }
}
const RGB = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); };
const L = { t: RGB('#ff5a38'), m: RGB('#fff0d2'), g: RGB('#5fd0b4'), w: RGB('#ffd3a0') };

// 1·6: 버스가 지나가는 큰길. 2층 창가에서 내려다본다.
export function street(A, aspect, dawn) {
  const T = A.t, g = new Geo(), lights = [], P = aspect < 1, W = P ? 4.3 : 8.2, R = rng(12); let id = 1;
  const V = ['v1', 'v0', 'v2', 'v4', 'v3', 'v8', 'v5', 'v7', 'v6'], Hs = ['h0', 'h2', 'h3', 'h1', 'h4'], Lc = { v0: L.t, v1: L.m, v2: L.g, v3: L.m, v4: L.t, v5: L.w, v6: L.g, v7: L.m, v8: L.t };
  g.bill(0, -1, -120, 86, 34, T.apt, { tint: [.55, .7, .72], em: .9 }); g.bill(-46, -1, -104, 60, 30, T.apt, { em: .8 }); g.bill(48, -1, -108, 60, 26, T.apt, { em: .8, flip: true });
  let n = 0, hi = 0; for (const s of [-1, 1]) {
    let z = s < 0 ? 3 : 1; while (z > -88) {
      if (z < -30 && z > -42) { z = -43; continue; } const len = 6.5 + R() * 3, h = 10 + R() * 5, off = R() * .8, x = s * (W + off), f = T['f' + ((n * 2 + (s > 0 ? 1 : 0)) % 5)], z1 = z - len;
      g.side(x, 0, z, z1, h, f, { em: .62 }); g.quad(s < 0 ? [[x - 12, 0, z], [x, 0, z], [x, h, z], [x - 12, h, z]] : [[x, 0, z], [x + 12, 0, z], [x + 12, h, z], [x, h, z]], f, { tint: [.7, .7, .7], em: .6 });
      const H = T[Hs[hi++ % 5]]; g.side(x - s * .16, 3.15, z - .4, z1 + .4, .95, H, { id: id, em: 1.25 }); if (n % 2 === 0) lights.push({ p: [x - s * 1.4, 3, (z + z1) / 2], c: ['h0', 'h3'].includes(Hs[(hi - 1) % 5]) ? L.t : L.m, id, k: 5 }); id++;
      const cnt = z > -20 ? 2 : 1; for (let k = 0; k < cnt; k++) { const nm = V[(n * 2 + k + (s > 0 ? 3 : 0)) % 9], t = T[nm], sw = P ? .82 : 1.12, sh = sw * t.h / t.w, zz = z - 1.2 - k * 2.8, yy = 4.5 + k * 1.1 + R() * 1.2, xx = x - s * (sw / 2 + .18); g.bill(xx, yy, zz, sw, sh, t, { id, em: 2.3 }); g.line([x, yy + sh * .8, zz - .02], [xx, yy + sh * .8, zz - .02], .04, T.white, [.1, .12, .12]); if (z > -46) lights.push({ p: [xx - s * .5, yy + 1, zz + .8], c: Lc[nm], id, k: 6 }); id++; }
      if (n % 3 === 1) { g.bill(x - s * .5, 2.6, z - .3, .85, .85, T['sq' + (n % 3 === 1 ? (n / 3 | 0) % 3 : 0)], { id, em: 3 }); id++; } if (n === 2) g.bill(x - s * .3, 1.3, z - .2, .34, 1.3, T.barber, { id: 0, em: 2.4 });
      z = z1 - (R() > .6 ? .9 : .05); n++;
    }
  }
  if (dawn) lights.length = 0, lights.push({ p: [2, 9, -78], c: RGB('#ffb27a'), id: 59, k: 2600 }, { p: [1, 7, -34], c: RGB('#ffc79a'), id: 59, k: 260 });
  for (const [s, z] of [[-1, -9], [1, -19], [-1, -27]]) { g.bill(s * (W - 1.2), 0, z, 2, 8.6, T.pole); g.wire([s * (W - 1.9), 8.1, z], [s * (W - 1.7), 8.3, z - 34], 1.1, .03, T.white); g.wire([s * (W - .6), 7.6, z], [-s * (W - .3), 8.8, z - 13], .9, .026, T.white); g.wire([s * (W - .6), 8.1, z], [-s * (W - .9), 8.2, z + 15], .8, .026, T.white); }
  const TX = P ? 1.0 : 2.7, TY = 6.0, TZ = -27; g.line([-W + 1, TY + .5, TZ - .05], [TX + 1.6, TY + .5, TZ - .05], .07, T.white, [.14, .19, .18]); g.bill(TX, TY, TZ, 3.5, 1, T.traffic); g.bill(-W + 1.5, 2.7, TZ + 1.6, .55, 1.05, T.walk, { id: 60, em: 3 });
  g.bill(W - 1.5, 0, -7, 1.9, 1.1, T.tubs); g.bill(-W + 1.3, 0, -14, 1.5, 1.7, T.scooter);
  const walkers = [0, 1, 2, 3, 4].map(i => ({ t: T['p' + i], d: i % 2 ? 1 : -1, o: i * 1.7, s: .95 + (i * 37 % 10) / 40 }));
  return {
    stat: g.a, lights, ground: dawn ? 4 : 0, W, cross: -23.5, ids: id,
    cam: (t, px, py, k) => ({ eye: [(P ? .2 : .7) + px * .55, 4.1 + py * .25 - k * .9, 7.5 - k * 3.4 + Math.sin(t * .11) * .3], at: [px * 1.3 + (P ? 0 : .35), 3.5 + py * .5, -24], fov: P ? 52 : 40 }),
    dyn(d, t, lv) {
      const c = t % 26, red = c > 10, st = c < 9 ? 2 : c < 10.2 ? 1 : 0; lv[60] = red ? 1 : 0; [0, 1, 3].forEach((q, i) => { if ([0, 1, 2][i] === st) d.bill(TX - 1.75 + .47 + q * .848, TY + .1, TZ + .03, .74, .74, T['lamp' + i], { em: 5 }); });
      const bx = red ? (c - 10.5) / 7 : -1; if (bx > 0 && bx < 1.15) { const x = (P ? 20 : 34) * (1 - 2 * bx); d.bill(x, .1 + Math.sin(t * 19) * .012, -36, 11, 3.35, T.bus, { em: 2.6 }); }
      const go = (c + 3) % 26; if (go < 11) { const z = -85 + go * 8.6; if (z < 4) d.bill(P ? -1.2 : -2.5, 0, z, 1.95, 1.4, T.carF, { em: 7 }); const z2 = -6 - go * 7; d.bill(P ? 1.4 : 2.8, 0, z2, 1.95, 1.4, T.carR, { em: 4 }); } else d.bill(P ? 1.4 : 2.8, 0, -20.6, 1.95, 1.4, T.carR, { em: 6 });
      walkers.forEach((w, i) => { const u = red ? (c - 10.8) * w.s * 1.15 - w.o * .5 : -9, x = w.d * (-W + 1 + Math.max(0, u)); const q = u > 0 && u < W * 2 - 2, xx = q ? x : (u <= 0 ? -w.d * (W - 1 - w.o * .16) : w.d * (W - 1 - w.o * .16)); d.bill(xx, q ? Math.abs(Math.sin(t * 5.4 + i * 2)) * .05 : 0, -23.5 - i * .5, 1.2, 1.92, w.t, { em: 1.6, flip: w.d < 0, rot: q ? Math.sin(t * 5.4 + i * 2) * .022 : 0 }); });
      const zz = -4 - (t * .8 % 22); d.bill(-W + 2.1, Math.abs(Math.sin(t * 5)) * .04, zz, 1.2, 1.92, T.p0, { em: 1.6 }); if (P) return; const z3 = -26 + (t * .7 + 9) % 24; d.bill(W - 2, Math.abs(Math.sin(t * 5.2)) * .04, z3, 1.2, 1.92, T.p1, { em: 1.6 });
    }
  };
}
// 2·5: 가로등 하나 켜진 골목. 5번 곡에서는 같은 골목을 우산 속에서 올려다본다.
export function alley(A, aspect, up) {
  const T = A.t, g = new Geo(), lights = [], P = aspect < 1, W = P ? 2.15 : 3.1, R = rng(5); let id = 1;
  g.bill(0, 5.6, -46, 30, 13, T.apt, { em: .9, tint: [.7, .8, .8] }); g.bill(0, 0, -34, W * 2 + 2, 5.6, T.stairs); let n = 0;
  for (const s of [-1, 1]) { let z = s < 0 ? 4 : 5; while (z > -40) { const len = 4.6 + R() * 2.4, h = 6.5 + R() * 3, off = R() * .45, x = s * (W + off), z1 = z - len, f = T['f' + ((n * 3 + 1 + (s > 0 ? 2 : 0)) % 5)]; g.side(x, 0, z, z1, h, f, { em: .55 }); g.quad(s < 0 ? [[x - 8, 0, z], [x, 0, z], [x, h, z], [x - 8, h, z]] : [[x, 0, z], [x + 8, 0, z], [x + 8, h, z], [x, h, z]], f, { tint: [.6, .6, .6], em: .5 }); g.side(x - s * .02, h, z, z1, .16, T.white, { tint: [.12, .16, .16], em: 0 }); n++; z = z1 - .04; } }
  const S = (s, z, y, nm, w, c, k = 5) => { const t = T[nm], h = w * t.h / t.w; g.bill(s * (W - w / 2 - .02), y, z, w, h, t, { id, em: 2.1 }); lights.push({ p: [s * (W - w - .3), y + h / 2, z + .6], c, id, k }); id++; };
  S(1, -7.5, 2.7, 'v1', .66, L.m); S(-1, -10.5, 2.9, 'v4', .66, L.t, 6); S(1, -15, 2.7, 'v6', .7, L.g); S(-1, -19, 2.8, 'v5', .74, L.w); S(1, -23, 3, 'v8', .8, L.t, 6); S(-1, -27, 3, 'sq0', .9, L.m); S(1, -30, 2.8, 'v2', .8, L.g); S(-1, -4.6, 3.6, 'sq1', .8, L.t);
  g.side(-W + .08, 2.35, -1.2, -5.4, .82, T.h1, { id, em: 1.05 }); lights.push({ p: [-W + .9, 2.4, -3.4], c: L.m, id, k: 4 }); id++; g.side(W - .08, 2.35, -9.4, -13.4, .82, T.h2, { id, em: 1.1 }); id++;
  const lz = -12.6, LX = P ? -.7 : -1.2; g.bill(-W + .35, 0, lz, 1.55, 6.9, T.pole); g.bill(LX - .1, 5.7, lz + .1, 1.5, .7, T.lampHead, { id: 58, em: 8 }); lights.push({ p: [LX + .2, 5.4, lz + .3], c: L.w, id: 58, k: 11 }); lights.push({ p: [LX + .2, 5.4, lz - 14], c: L.m, id: 58, k: 8 });
  for (let i = 0; i < 9; i++) g.wire([-W + (i % 4) * .4 - .3, 6.1 + (i % 3) * .28, lz + .02], [(i % 2 ? 1 : -1) * W, 6.2 + R() * 1.6, lz + (i % 2 ? 1 : -1) * (4 + i * 2)], .35 + R() * .4, .016, T.white); for (let i = 0; i < 4; i++) g.wire([-W, 6 + i * .25, 3 - i], [W, 6.6, -3 - i * 2.2], .4, .016, T.white);
  g.bill(W - .75, 0, -5.2, 1.35, .78, T.tubs); g.bill(-W + .85, 0, -8.3, 1.3, 1.45, T.scooter); g.bill(-W + .8, 0, -17, 1.4, .8, T.tubs, { flip: true });
  return {
    stat: g.a, lights, ground: 1, W, cross: 99, ids: id,
    cam: (t, px, py, k) => up ? { eye: [px * .2, 1.55, 1.5 - k * 1.5], at: [px * .5 + Math.sin(t * .23) * .08, 5.9 + py * .3, -5.4], fov: P ? 72 : 62 } : { eye: [px * .35 + .15, 1.95 + py * .15, 3.6 - k * 3], at: [px * .7, 2.35 + py * .3, -14], fov: P ? 56 : 42 },
    dyn(d, t) { const z = -5.4 - (t * .62 % 26); d.bill(.35 + Math.sin(z * .4) * .25, Math.abs(Math.sin(t * 4.6)) * .035, z, 1.18, 1.9, T.p0, { em: 1.9, rot: Math.sin(t * 4.6) * .018 }); const z2 = -31 + ((t * .55 + 6) % 27); d.bill(-.85, Math.abs(Math.sin(t * 4.3 + 1)) * .035, z2, 1.18, 1.9, T.p2, { em: 1.6, rot: Math.sin(t * 4.3) * .018 }); }
  };
}
/* 3: 강을 건너는 전철 */
export function riverAtlas() {
  const A = new Atlas(2048);
  A.tile('far', 1980, 190, (d, e, w, h) => { const R = rng(66); d.fillStyle = '#0f2a2d'; d.beginPath(); d.moveTo(0, h); for (let x = 0; x <= w; x += 20) d.lineTo(x, h - 46 - Math.sin(x / w * 12.566) * 18 - Math.sin(x / w * 31.4) * 9); d.lineTo(w, h); d.fill(); let x = 4; while (x < w - 90) { const W = 24 + R() * 46, H = 40 + R() * R() * 118; rect(d, '#16363a', x, h - H, W, H); for (let y = h - H + 6; y < h - 4; y += 7) for (let q = x + 3; q < x + W - 5; q += 6.5) if (R() < .36) rect(e, shade(pick(R, [WARM, MILK, MILK, PALE]), .3 + R() * .6), q, y, 4, 3.2); if (H > 110) rect(e, '#ff3a22', x + W / 2 - 2, h - H - 6, 4, 4); x += W + R() * 20; } });
  A.tile('bridge', 1980, 210, (d, e, w, h) => { d.strokeStyle = '#27494b'; d.lineWidth = 9; for (let i = 0; i < 6; i++) { const x = i * 330; d.beginPath(); d.moveTo(x, 120); d.quadraticCurveTo(x + 165, -40, x + 330, 120); d.stroke(); d.lineWidth = 3; for (let k = 1; k < 10; k++) { const u = k / 10, y = 120 - 4 * 80 * u * (1 - u); d.beginPath(); d.moveTo(x + 330 * u, y); d.lineTo(x + 330 * u, 120); d.stroke(); } d.lineWidth = 9; rect(d, '#1c3b3d', x - 12, 120, 24, 90); for (let k = 0; k < 12; k++) { const u = k / 11, y = 120 - 4 * 80 * u * (1 - u); rect(e, k % 2 ? '#ff6a45' : '#ffdcae', x + 330 * u - 3, y - 3, 6, 6); } } rect(d, '#2f5557', 0, 116, w, 14); for (let x = 20; x < w; x += 55) { rect(e, '#fff0d2', x, 104, 8, 6); rect(d, '#2f5557', x + 3, 104, 2, 14); } });
  A.tile('girder', 120, 512, (d, e, w, h) => { const g = d.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#1c2f2f'); g.addColorStop(.3, '#4c6663'); g.addColorStop(1, '#101d1d'); rect(d, g, 0, 0, w, h); for (let y = 14; y < h; y += 30) for (const x of [14, w - 18]) { d.fillStyle = '#6f8883'; d.beginPath(); d.arc(x, y, 5, 0, 7); d.fill(); } });
  A.tile('carlights', 1024, 24, (d, e, w) => { const R = rng(9); for (let x = 0; x < w; x += 34 + R() * 60) { const c = R() > .5; rect(e, c ? '#fff2d6' : '#ff3a22', x, 8, 13, 7); d.fillStyle = '#fff'; d.fillRect(x, 8, 13, 7); } });
  return A.pack();
}
export function river(A, aspect) {
  const T = A.t, lights = [{ p: [0, 4, -4], c: L.m, id: 0, k: 1 }], P = aspect < 1;
  return {
    stat: [], lights, ground: 2, W: 0, cross: 99, ids: 12,
    cam: (t, px, py) => ({ eye: [px * .4, 8 + Math.sin(t * 9.1) * .012 + py * .2, 0], at: [px * 1.2, 7.6 + py * .4, -20], fov: P ? 50 : 40 }),
    dyn(d, t, lv, beat) {
      const v = 24, x = t * v, loop = (z, w, h, y, tile, par, o) => { const s = ((-x * par) % w + w) % w; for (let k = -2; k <= 1; k++) d.bill(s + k * w + w / 2, y, z, w, h, tile, o); };
      loop(-420, 700, 66, 0, T.far, .16, { em: 2.8 }); loop(-170, 330, 33, -4, T.bridge, .42, { em: 3.4, id: 1 }); loop(-166, 200, 3.6, 15.2, T.carlights, .3, { em: 4 });
      const gap = v * 1.2; const s = ((-x) % gap + gap) % gap; for (let k = -2; k < 3; k++) { const X = s + k * gap; d.bill(X, -2, -7, .85, 26, T.girder); d.quad([[X, 3.6, -7.2], [X + gap / 2, 14, -7.2], [X + gap / 2 + .7, 14, -7.2], [X + .7, 3.6, -7.2]], T.girder, { tint: [.6, .6, .6] }); d.quad([[X + gap / 2, 14, -7.2], [X + gap, 3.6, -7.2], [X + gap + .7, 3.6, -7.2], [X + gap / 2 + .7, 14, -7.2]], T.girder, { tint: [.6, .6, .6] }); d.bill(X + .4, 9.6, -6.6, .28, .8, T.white, { em: 7, id: 2 }); }
      d.bill(0, 4.3, -7.1, 90, .4, T.white, { tint: [.1, .16, .16], em: 0 }); d.bill(0, 5.3, -7.1, 90, .12, T.white, { tint: [.1, .16, .16], em: 0 });
    }
  };
}
/* 4: 처마 밑 마당 */
export function yardAtlas() {
  const A = new Atlas(2048);
  A.tile('eave', 1960, 330, (d, e, w, h) => {
    const g = d.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a1212'); g.addColorStop(1, '#2a2019'); d.fillStyle = g; d.fillRect(0, 0, w, h - 74); const n = 14, s = w / n;
    for (let i = 0; i < n; i++) { const x = (i + .5) * s, k = (x - w / 2) * .1, q = d.createLinearGradient(x - 26, 0, x + 26, 0); q.addColorStop(0, '#1e140d'); q.addColorStop(.42, '#7b5232'); q.addColorStop(1, '#1b110b'); poly(d, q, [[x - k - 22, 0], [x - k + 22, 0], [x + 30, h - 108], [x - 30, h - 108]]); d.fillStyle = '#93633c'; d.beginPath(); d.ellipse(x, h - 108, 30, 27, 0, 0, 7); d.fill(); d.strokeStyle = 'rgba(40,20,10,.6)'; d.lineWidth = 2; for (let r = 8; r < 26; r += 7) { d.beginPath(); d.ellipse(x, h - 108, r, r * .9, 0, 0, 7); d.stroke(); } }
    rect(d, '#3b2a1c', 0, h - 84, w, 14); const m = 28, u = w / m; for (let i = 0; i < m; i++) { const x = i * u; d.fillStyle = '#26393a'; d.beginPath(); d.moveTo(x, h - 72); d.lineTo(x + u, h - 72); d.lineTo(x + u, h - 46); d.quadraticCurveTo(x + u / 2, h + 14, x, h - 46); d.fill(); d.strokeStyle = '#5b7774'; d.lineWidth = 3; d.beginPath(); d.moveTo(x, h - 46); d.quadraticCurveTo(x + u / 2, h + 14, x + u, h - 46); d.stroke(); } for (let i = 0; i <= m; i++) { const x = i * u; d.fillStyle = '#1b2c2d'; d.beginPath(); d.arc(x, h - 50, 19, 0, 7); d.fill(); d.strokeStyle = '#6c8a86'; d.lineWidth = 2.5; d.beginPath(); d.arc(x, h - 50, 17, 0, 7); d.stroke(); d.beginPath(); for (let p = 0; p < 6; p++) { const a = p * 1.047; d.moveTo(x, h - 50); d.lineTo(x + Math.cos(a) * 11, h - 50 + Math.sin(a) * 11); } d.stroke(); }
  });
  A.tile('house', 1500, 640, (d, e, w, h) => {
    const R = rng(3); d.fillStyle = '#1c2f30'; d.beginPath(); d.moveTo(0, 214); d.quadraticCurveTo(110, 176, 230, 40); d.quadraticCurveTo(750, 74, 1270, 40); d.quadraticCurveTo(1390, 176, 1500, 214); d.quadraticCurveTo(750, 262, 0, 214); d.fill();
    d.save(); d.clip(); for (let x = -10; x < w; x += 21) { d.strokeStyle = x % 2 ? 'rgba(130,165,158,.35)' : 'rgba(110,140,136,.28)'; d.lineWidth = 7; d.beginPath(); d.moveTo(750 + (x - 750) * .72, 30); d.lineTo(x, 260); d.stroke(); } d.restore(); rr(d, '#2f4644', 226, 26, 1048, 26, 12); d.strokeStyle = '#55706c'; d.lineWidth = 5; d.beginPath(); d.moveTo(0, 215); d.quadraticCurveTo(750, 263, 1500, 215); d.stroke();
    rect(d, '#8b8370', 120, 236, 1260, 300); rect(d, '#0b1413', 120, 236, 1260, 26); rect(d, '#58605a', 60, 536, 1380, 60); rect(d, '#474e49', 30, 590, 1440, 50); for (let x = 60; x < 1430; x += 90 + R() * 40) rect(d, 'rgba(0,0,0,.3)', x, 536, 3, 60);
    const bays = 5, bw = 1260 / bays; for (let b = 0; b < bays; b++) { const x = 120 + b * bw; if (b === 0 || b === 4) { rect(d, '#a49a83', x + 20, 300, bw - 40, 190); const lit = b === 4; const X = x + 80, Y = 330, W = bw - 160, H = 110; rect(d, '#2d2015', X - 7, Y - 7, W + 14, H + 14); rect(d, '#c9bd9d', X, Y, W, H); if (lit) rect(e, '#c98f55', X, Y, W, H); for (const c of [d, e]) { for (let q = X; q < X + W; q += 13) rect(c, c === e ? '#000' : '#2d2015', q, Y, 3, H); for (let q = Y; q < Y + H; q += 27) rect(c, c === e ? '#000' : '#2d2015', X, q, W, 3); } }
      else for (let k = 0; k < 2; k++) { const X = x + 18 + k * (bw - 36) / 2, W = (bw - 36) / 2 - 4, Y = 284, H = 246; rect(d, '#3a281a', X, Y, W, H); rect(d, '#d9cba6', X + 8, Y + 8, W - 16, H - 70); const g = e.createRadialGradient(x + bw / 2, Y + 110, 10, x + bw / 2, Y + 120, 190); g.addColorStop(0, '#ffe9bf'); g.addColorStop(.6, '#e8b078'); g.addColorStop(1, '#8a5230'); rect(e, g, X + 8, Y + 8, W - 16, H - 70); if (b === 2 && k === 0) { e.fillStyle = 'rgba(40,18,8,.72)'; e.beginPath(); e.arc(X + W * .6, Y + 96, 19, 0, 7); e.fill(); e.beginPath(); e.roundRect(X + W * .6 - 34, Y + 116, 66, 80, 24); e.fill(); } for (const c of [d, e]) { const col = c === e ? '#000' : '#3a281a'; for (let q = X + 8; q < X + W - 8; q += 11.4) rect(c, col, q, Y + 8, 2.6, H - 70); for (const q of [30, 38, 46, 88, 96, 104, 150, 158]) rect(c, col, X + 8, Y + q, W - 16, 2.4); } } rect(d, '#5d3f27', x - 11, 250, 22, 290); rect(d, 'rgba(255,220,170,.18)', x - 5, 250, 5, 290); } rect(d, '#5d3f27', 1369, 250, 22, 290); rect(d, '#6b4a2e', 120, 250, 1260, 22);
    rect(d, '#767f77', 690, 566, 130, 44); for (const x of [716, 756]) { d.fillStyle = '#f0ece0'; d.beginPath(); d.ellipse(x, 562, 17, 8, 0, 0, 7); d.fill(); }
  });
  A.tile('jars', 420, 230, (d) => { const jar = (x, y, r) => { const g = d.createRadialGradient(x - r * .4, y - r * .4, r * .1, x, y, r * 1.2); g.addColorStop(0, '#a0684a'); g.addColorStop(.5, '#5b3220'); g.addColorStop(1, '#1d110c'); d.fillStyle = g; d.beginPath(); d.moveTo(x - r * .6, y - r); d.bezierCurveTo(x - r * 1.35, y - r * .3, x - r, y + r * .8, x - r * .5, y + r); d.lineTo(x + r * .5, y + r); d.bezierCurveTo(x + r, y + r * .8, x + r * 1.35, y - r * .3, x + r * .6, y - r); d.fill(); rr(d, '#3a2116', x - r * .72, y - r * 1.16, r * 1.44, r * .2, 6); d.fillStyle = '#6b3f29'; d.beginPath(); d.ellipse(x, y - r * 1.16, r * .66, r * .13, 0, 0, 7); d.fill(); d.fillStyle = 'rgba(255,235,205,.5)'; d.beginPath(); d.ellipse(x - r * .5, y - r * .4, r * .08, r * .3, .3, 0, 7); d.fill(); }; rect(d, '#4d5752', 0, 206, 420, 24); jar(100, 120, 74); jar(238, 104, 90); jar(352, 146, 54); jar(172, 168, 36); });
  A.tile('wall', 700, 230, (d, e, w, h) => { const R = rng(6); rect(d, '#857b66', 0, 54, w, h - 54); for (let y = 74; y < h; y += 34) for (let x = R() * 30; x < w; x += 44 + R() * 20) { d.fillStyle = pick(R, ['#5b5f56', '#6d6d5f', '#4d5650']); d.beginPath(); d.ellipse(x, y + 8, 17 + R() * 6, 11 + R() * 3, R() * .3, 0, 7); d.fill(); } poly(d, '#1f3233', [[-6, 58], [0, 18], [w, 18], [w + 6, 58]]); for (let x = 0; x < w; x += 24) { rect(d, 'rgba(140,175,168,.3)', x, 20, 6, 36); d.fillStyle = '#48615d'; d.beginPath(); d.arc(x + 3, 57, 8, 0, 7); d.fill(); } rr(d, '#2f4644', -5, 6, w + 10, 16, 6); });
  A.tile('tree', 520, 620, (d) => { const R = rng(14), br = (x, y, a, l, w) => { if (l < 16) { for (let i = 0; i < 5; i++) { d.save(); d.translate(x + (R() - .5) * 46, y + (R() - .5) * 42); d.rotate(R() * 6); d.fillStyle = pick(R, ['#14392f', '#1f5041', '#0d2922', '#2b6450']); d.beginPath(); d.ellipse(0, 0, 13, 7, 0, 0, 7); d.fill(); d.restore(); } return; } const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; d.strokeStyle = '#120f0c'; d.lineWidth = w; d.lineCap = 'round'; d.beginPath(); d.moveTo(x, y); d.lineTo(X, Y); d.stroke(); const n = R() > .5 ? 3 : 2; for (let i = 0; i < n; i++) br(X, Y, a + (i - (n - 1) / 2) * .62 + (R() - .5) * .4, l * (.66 + R() * .16), w * .66); }; br(260, 620, -1.6, 150, 26); });
  A.tile('umb', 170, 300, (d, e) => { d.save(); d.translate(92, 150); d.rotate(.2); poly(d, '#b5321d', [[0, -130], [34, 60], [12, 74], [0, 66], [-12, 74], [-34, 60]]); poly(d, '#e8452c', [[0, -130], [10, 68], [-12, 74], [-34, 60]]); rect(d, '#d8d3c2', -2, -146, 4, 22); d.strokeStyle = '#3b2416'; d.lineWidth = 7; d.beginPath(); d.moveTo(0, 60); d.lineTo(0, 118); d.arc(9, 118, 9, 3.1, 0, true); d.stroke(); d.restore(); e.save(); e.translate(92, 150); e.rotate(.2); poly(e, '#401008', [[0, -130], [10, 68], [-12, 74], [-34, 60]]); e.restore(); });
  A.tile('bulb', 60, 90, (d, e) => { rect(d, '#0b1212', 28, 0, 4, 34); poly(d, '#8d3322', [[30, 22], [56, 46], [4, 46]]); for (const c of [d, e]) { c.fillStyle = '#fff3d8'; c.beginPath(); c.arc(30, 56, 14, 0, 7); c.fill(); } });
  return A.pack();
}
export function yard(A, aspect) {
  const T = A.t, g = new Geo(), P = aspect < 1, lights = [], hw = P ? 11 : 17.5, hh = hw * 640 / 1500;
  g.bill(P ? -4.6 : -10.5, 0, -15.5, P ? 6 : 8.4, P ? 7.4 : 10, T.tree); g.bill(P ? 5 : 11, 0, -16, 7, 8.4, T.tree, { flip: true, tint: [.8, .8, .8] });
  g.bill(-14, 0, -13, 12, 2.9, T.wall); g.bill(14, 0, -13, 12, 2.9, T.wall, { flip: true }); g.bill(P ? .6 : 1.6, 0, -13.2, hw, hh, T.house, { id: 1, em: 1.7 }); g.bill(P ? -2.4 : -6.4, 0, -9.3, P ? 2.8 : 3.6, P ? 1.53 : 1.97, T.jars); g.bill(P ? 2.1 : 5.9, .3, -12.6, .8, 1.42, T.umb, { em: 2 });
  const ew = P ? 5.6 : 9.6, ey = P ? 2.92 : 2.62, eh = ew * 330 / 1960; g.bill(0, ey, -2.6, ew, eh, T.eave, { tint: [.9, .9, .9] }); g.quad([[-9, ey + eh * .98, -2.6], [9, ey + eh * .98, -2.6], [9, ey + 3, 1], [-9, ey + 3, 1]], T.white, { tint: [.03, .04, .04], em: 0 }); g.bill(P ? .9 : 2.7, ey - .28, -2.3, .3, .45, T.bulb, { id: 2, em: 7 });
  for (const [x, z, k] of [[-1.6, -13, 14], [1.6, -11.8, 16], [4.8, -12, 12]]) lights.push({ p: [x * (P ? .6 : 1), 1.8, z + 1], c: L.w, id: 1, k }); lights.push({ p: [P ? .9 : 2.7, ey - .3, -2], c: L.w, id: 2, k: 2.6 });
  const n = 9, xs = Array.from({ length: n }, (_, i) => (i - 4) / 4 * (P ? 1.25 : 3.1)), fall = [];
  return {
    stat: g.a, lights, ground: 3, W: 0, cross: 99, ids: 3, fall, xs, eave: ey,
    cam: (t, px, py, k) => ({ eye: [px * .18, 1.65 + py * .1, 2.4 - k * .5], at: [px * .4, 1.55 + py * .15, -8], fov: P ? 58 : 46 }),
    drop(i, v) { fall.push({ i, t: 0, v }); },
    dyn(d, t, lv, beat, dt, hit) { for (let k = fall.length - 1; k >= 0; k--) { const f = fall[k]; f.t += dt; const y = ey + .02 - 4.9 * Math.max(0, f.t - .12) ** 2, l = Math.min(.34, .05 + Math.max(0, f.t - .12) * .5); if (y < 0) { hit(xs[f.i], -2.55, f.v); fall.splice(k, 1); continue; } d.bill(xs[f.i], y, -2.55, .017, l, T.white, { tint: [.7, .8, .78], em: .55 }); } }
  };
}
