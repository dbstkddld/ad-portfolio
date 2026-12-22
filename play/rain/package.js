// 창턱 위의 정물: 빗물 섞인 바이닐, 카세트, 여섯 폭 병풍 악보
import { write } from './strokes.js';
import { rng, TRACKS } from './audio.js';
const strokePath = (text, box, o) => { const { pts, em } = write(text, box, o); let d = '', pen = -1; for (const p of pts) { d += (p.pen !== pen ? 'M' : 'L') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); pen = p.pen; } return { d, em }; };

export function paintDisc(cv) {
  const x = cv.getContext('2d'), C = 450, R = rng(88); x.clearRect(0, 0, 900, 900); x.save(); x.beginPath(); x.arc(C, C, 446, 0, 7); x.clip();
  const g = x.createRadialGradient(C, C, 120, C, C, 450); g.addColorStop(0, '#1e6a62'); g.addColorStop(.55, '#0f4a48'); g.addColorStop(1, '#0a2f31'); x.fillStyle = g; x.fillRect(0, 0, 900, 900);
  // 원심력으로 바깥을 향해 뻗은 빗물 자국
  for (let i = 0; i < 620; i++) { const a = R() * 6.283, r0 = 130 + R() * 250, l = 14 + R() ** 2 * 190, w = .6 + R() ** 3 * 9, k = R(); x.strokeStyle = k > .9 ? `rgba(232,69,44,${.25 + R() * .5})` : k > .45 ? `rgba(246,234,210,${.06 + R() * .36})` : `rgba(6,30,32,${.2 + R() * .4})`; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0); const b = a + (R() - .5) * .12; x.lineTo(C + Math.cos(b) * (r0 + l), C + Math.sin(b) * (r0 + l)); x.stroke(); }
  for (let r = 158; r < 436; r += 2.1) { const gap = [250, 344].some(q => Math.abs(r - q) < 5); x.strokeStyle = gap ? 'rgba(4,20,22,.62)' : `rgba(${R() > .5 ? '3,18,20' : '225,245,235'},${.07 + R() * .15})`; x.lineWidth = gap ? 2 : 1; x.beginPath(); x.arc(C, C, r, 0, 7); x.stroke(); }
  x.strokeStyle = 'rgba(230,245,236,.3)'; x.lineWidth = 3; x.beginPath(); x.arc(C, C, 442, 0, 7); x.stroke();
  x.fillStyle = '#e2452d'; x.beginPath(); x.arc(C, C, 148, 0, 7); x.fill(); x.fillStyle = '#c93820'; x.beginPath(); x.arc(C, C, 148, .2, 3.34); x.fill(); x.strokeStyle = 'rgba(70,12,4,.4)'; x.lineWidth = 2; x.beginPath(); x.arc(C, C, 52, 0, 7); x.stroke();
  x.save(); const p = strokePath('장마', [C - 78, C - 128, 156, 70]); x.strokeStyle = '#f9ecd2'; x.lineWidth = p.em * .1; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D(p.d)); x.restore();
  x.fillStyle = '#f9ecd2'; x.textAlign = 'center'; x.font = '21px "Gowun Dodum", sans-serif'; x.fillText('가면', C - 92, C + 8); x.fillText('33⅓', C + 94, C + 8); x.font = '19px "Gowun Dodum", sans-serif';['소나기', '가랑비', '당산철교'].forEach((t, i) => x.fillText(t, C, C + 78 + i * 23)); x.restore();
}
const teeth = Array.from({ length: 6 }, (_, i) => `<rect x="-3.5" y="-23" width="7" height="10" rx="2" transform="rotate(${i * 60})"/>`).join('');
export function buildTape(svg) {
  const p = strokePath('장마', [66, 44, 170, 74], { seed: 11 }), hub = (id, x) => `<g transform="translate(${x} 168)"><circle class="pack-${id}" r="60" fill="#241712"/><circle class="pack-${id}" r="60" fill="none" stroke="#5a3b2c" stroke-width="1.5"/><g class="reel"><circle r="27" fill="#f2ead8"/><circle r="17" fill="#17302f"/><g fill="#f2ead8">${teeth}</g></g></g>`;
  svg.innerHTML = `<defs><linearGradient id="shell" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#e9efe2"/><stop offset=".5" stop-color="#b9cbc1"/><stop offset="1" stop-color="#8fa9a1"/></linearGradient><clipPath id="win"><rect x="150" y="134" width="220" height="70" rx="12"/></clipPath><linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  <rect width="520" height="332" rx="20" fill="url(#shell)"/><rect x="3" y="3" width="514" height="326" rx="18" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>
  <rect x="34" y="28" width="452" height="218" rx="12" fill="#f6eeda"/><path d="M34 40a12 12 0 0 1 12-12H474a12 12 0 0 1 12 12v88H34z" fill="#e2452d"/><path d="M34 214h452v20a12 12 0 0 1-12 12H46a12 12 0 0 1-12-12z" fill="#1a5b54"/>
  <path d="${p.d}" fill="none" stroke="#fbf0da" stroke-width="${(p.em * .1).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>
  <g font-family="Gowun Dodum,sans-serif" fill="#fbf0da" font-size="19"><text x="462" y="66" text-anchor="end">물끄럼</text><text x="462" y="94" text-anchor="end">여섯 곡, 11분</text><text x="260" y="236" text-anchor="middle" font-size="17">되감기 전에 창문을 닫을 것</text></g>
  <rect x="112" y="130" width="296" height="78" rx="39" fill="#17302f"/><g clip-path="url(#win)">${hub('l', 176)}${hub('r', 344)}</g>
  <g transform="translate(176 168)"><g class="reel"><circle r="25" fill="#f2ead8"/><circle r="16" fill="#17302f"/><g fill="#f2ead8" transform="scale(.93)">${teeth}</g></g></g><g transform="translate(344 168)"><g class="reel"><circle r="25" fill="#f2ead8"/><circle r="16" fill="#17302f"/><g fill="#f2ead8" transform="scale(.93)">${teeth}</g></g></g>
  <rect x="112" y="130" width="296" height="78" rx="39" fill="url(#gl)"/><path d="M118 332l18-62h248l18 62z" fill="#9db3aa" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>${[166, 220, 300, 354].map(x => `<circle cx="${x}" cy="308" r="${x % 4 ? 8 : 10}" fill="#17302f"/>`).join('')}
  ${[[20, 20], [500, 20], [20, 312], [500, 312]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="8" fill="#7d968e"/><path d="M-5 0H5M0-5V5" stroke="#2b4745" stroke-width="2"/></g>`).join('')}`;
  const l = svg.querySelectorAll('.pack-l'), r = svg.querySelectorAll('.pack-r'), reels = svg.querySelectorAll('.reel');
  return (progress, angle) => { const A = 27 * 27, B = 66 * 66, L = Math.sqrt(A + (B - A) * (1 - progress)), Q = Math.sqrt(A + (B - A) * progress); l.forEach(c => c.setAttribute('r', L)); r.forEach(c => c.setAttribute('r', Q)); reels.forEach((g, i) => g.setAttribute('transform', `rotate(${(angle * (i % 2 ? 44 / Q : 44 / L)).toFixed(1)})`)); };
}
// 곡마다 비의 모양을 적은 악보 한 폭
export function buildScore(root) {
  const W = 150, H = 260; root.innerHTML = TRACKS.map((t, i) => {
    const R = rng(i * 31 + 5); let s = ''; const ln = (x, y, X, Y, w, c = '#17403d', o = 1) => s += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${X.toFixed(1)} ${Y.toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round"/>`, dot = (x, y, r, c = '#17403d') => s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${c}"/>`;
    if (i === 0) for (let k = 0; k < 90; k++) { const x = 8 + R() * 134, y = 14 + R() * 180, l = 8 + R() * 26; ln(x, y, x - l * .16, y + l, .8 + R() * 1.8, k % 13 === 0 ? '#e2452d' : '#17403d'); }
    if (i === 1) for (let k = 0; k < 150; k++) dot(10 + R() * 130, 14 + R() * 200, .5 + R() * 1.2, k % 31 === 0 ? '#e2452d' : '#17403d');
    if (i === 2) for (let k = 0; k < 46; k++) { const y = 16 + k * 4.4, x = R() * 90, l = 16 + R() * 80; ln(x + 6, y, Math.min(144, x + l), y + 1.4, .9 + R() * 1.5, k % 11 === 4 ? '#e2452d' : '#17403d'); }
    if (i === 3) [5, 7, 8, 11].forEach((p, c) => { const x = 27 + c * 32; ln(x, 10, x, 214, .5, '#17403d', .4); for (let q = 0; q <= 64; q += p) dot(x, 13 + q * 3.1, 3, c === 1 ? '#e2452d' : '#17403d'); });
    if (i === 4) { for (let a = 0; a < 8; a++) { const t2 = a * .785 + .2; ln(75, 112, 75 + Math.cos(t2) * 62, 112 + Math.sin(t2) * 62, 1); } for (let k = 0; k < 64; k++) { const a = R() * 6.28, r = 12 + R() * 78; ln(75 + Math.cos(a) * r, 112 + Math.sin(a) * r, 75 + Math.cos(a) * (r + 6), 112 + Math.sin(a) * (r + 6), 1.8, k % 12 === 0 ? '#e2452d' : '#17403d'); } }
    if (i === 5) { ln(10, 150, 140, 150, .8); s += '<circle cx="75" cy="150" r="21" fill="#e2452d"/><rect x="8" y="150.6" width="134" height="26" fill="#efe5cd"/>'; for (let k = 0; k < 7; k++) dot(14 + R() * 122, 24 + R() * 90, 1.4 + R() * 1.4); }
    return `<svg viewBox="0 0 ${W} ${H}" data-fold><rect width="${W}" height="${H}" fill="#efe5cd"/>${s}<text x="75" y="246" text-anchor="middle" font-family="Hahmlet,serif" font-size="20" fill="#17403d">${t.title}</text><rect class="sh" width="${W}" height="${H}" fill="#0a2426" opacity="0"/></svg>`;
  }).join('');
}
export function buildRings(svg) { let s = ''; for (let i = 0; i < 13; i++) s += `<circle r="${74 + i * 9.4}" stroke-width="${i % 4 ? 1 : 2}" opacity="${(.75 - i * .035).toFixed(2)}"/>`; svg.innerHTML = s; return [...svg.children]; }
