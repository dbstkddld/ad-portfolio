// 느루 '그믐' 무브먼트. 단위 mm, +z가 글라스 쪽, +y가 12시.
import * as THREE from 'three';
import { TAU, circle, capsule, smin, smax, cut, contour, plate, lathe, rounded, gearOutline, wheelShape, pinion, escapeShape, ribbon, strap, crossings } from './geo.js';
import { brushed, springMat } from './mats.js';

/* ---- 기어 트레인 설계: 중심거리 = 모듈 × (N1+N2)/2 ---- */
const at = (p, a, d) => [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d], dirTo = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
export const O = [0, 0], U = at(O, 55 * Math.PI / 180, .17 * (84 + 12) / 2), F = [-1.2, -9.6];
export const T = (() => { const d1 = .13 * 45, d2 = .12 * 42.5, D = Math.hypot(...F), a = (d1 * d1 - d2 * d2 + D * D) / (2 * D), h = Math.sqrt(d1 * d1 - a * a), u = [F[0] / D, F[1] / D]; return [u[0] * a + u[1] * h, u[1] * a - u[0] * h]; })();
export const B = [8.6, -5.6], R = 2.2, EP = R / Math.cos(Math.PI / 6), PB = 3.36;
export const E = (() => { const d1 = .11 * 44, d2 = EP + PB, dx = B[0] - F[0], dy = B[1] - F[1], D = Math.hypot(dx, dy), a = (d1 * d1 - d2 * d2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, d1 * d1 - a * a)), u = [dx / D, dy / D]; return [F[0] + u[0] * a + u[1] * h, F[1] + u[1] * a - u[0] * h]; })();
const aEB = dirTo(E, B); export const P = at(E, aEB, EP);
export const K = at(U, Math.asin((2.25 - U[1]) / 5.85), .15 * (48 + 30) / 2);
const M = at(O, 160 * Math.PI / 180, 3.84);
const mesh = (a, N1, th, N2) => th + Math.PI - (N1 / N2) * (a - th) - Math.PI / N2;
const BMAX = 9 * Math.PI / 180, PIN = .75, FORK = PB - PIN, ENG = Math.asin(FORK * Math.sin(BMAX) / PIN);

export const DIALS = { jujube: ['대추', '#5e0712', '#9c1f2c'], celadon: ['청자', '#1d6a63', '#5fae9f'], indigo: ['쪽', '#0c2a66', '#3a68b4'], pine: ['솔', '#163d22', '#3f7a4a'] };

export function buildWatch(env, envRot) {
  const mats = []; const mk = (o, C = THREE.MeshStandardMaterial) => { const m = new C({ metalness: 1, roughness: .3, ...o }); m.envMap = env; m.envMapRotation = envRot; m.envMapIntensity = o.envMapIntensity ?? 1; m.userData.ei = m.envMapIntensity; mats.push(m); return m; };
  const rhod = 0xd9dadb, gilt = 0xe2b98c, steel = 0xc9ccd0;
  const X = {
    polish: mk({ color: 0xe9eaec, roughness: .09 }), steel: mk({ color: steel, roughness: .22 }), dark: mk({ color: 0x4c5056, roughness: .38 }),
    giltP: mk({ color: 0xf0c79a, roughness: .14 }), blue: mk({ color: 0x142a7c, roughness: .17, envMapIntensity: 1.35 }),
    ruby: mk({ color: 0xc00f35, metalness: 0, roughness: .08, clearcoat: 1, clearcoatRoughness: .03, emissive: 0x5a0014, emissiveIntensity: .8, ior: 1.77 }, THREE.MeshPhysicalMaterial),
    bridge: brushed(mk({ color: rhod, roughness: .26 }), 'geneva', { spread: .2, freq: 26, ang: 1.02, width: 1.55, amp: .06, tone: .2 }),
    plate: brushed(mk({ color: 0xbfc1c4, roughness: .3 }), 'perl', { spread: .26, freq: 40, width: .56, amp: .1, tone: .25 }),
    ratchet: brushed(mk({ color: rhod, roughness: .24 }), 'snail', { spread: .26, freq: 26, amp: .07 }),
    satin: brushed(mk({ color: rhod, roughness: .3 }), 'circ', { spread: .2, freq: 22, amp: .06 }),
    side: mk({ color: 0xd4d6d8, roughness: .2 }),
    glass: mk({ color: 0xc4d6de, metalness: 0, roughness: .05, transparent: true, opacity: .16, depthWrite: false, envMapIntensity: 1.6 }, THREE.MeshPhysicalMaterial), glassE: mk({ color: 0x8fb0bd, metalness: 0, roughness: .08, transparent: true, opacity: .5, depthWrite: false, envMapIntensity: 1.5 }, THREE.MeshPhysicalMaterial),
  };
  const wheelMat = () => brushed(mk({ color: gilt, roughness: .26 }), 'circ', { spread: .24, freq: 24, amp: .07, tone: .2 });
  const G = {}; const root = new THREE.Group(); for (const k of ['case', 'plate', 'barrel', 'train', 'esc', 'bal', 'bridges', 'motion', 'dial', 'hands', 'bezel', 'crystal']) root.add(G[k] = new THREE.Group());
  const add = (g, geo, mat, p = [0, 0], z = 0, sh = 3) => { const m = new THREE.Mesh(geo, mat); m.position.set(p[0], p[1], z); m.castShadow = !!(sh & 1); m.receiveShadow = !!(sh & 2); g.add(m); return m; };
  const arbor = (g, p) => { const o = new THREE.Group(); o.position.set(p[0], p[1], 0); g.add(o); return o; };
  let jewels = 0;

  /* ---- 나사·루비 (인스턴스) ---- */
  const D = (s, r) => { const w = .13 * r, sh = new THREE.Shape(), a0 = Math.asin(w / r); for (let i = 0; i <= 20; i++) { const a = a0 + (Math.PI - 2 * a0) * i / 20; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, s * Math.sin(a) * r); } return sh; };
  const screwTop = plate([D(1, 1), D(-1, 1)], .42, .1, 0, 2), screwBase = lathe(rounded(.98, -.5, .06, .02), 32);
  const inst = (g, geo, mat, L, fn) => { const m = new THREE.InstancedMesh(geo, mat, L.length), o = new THREE.Object3D(); L.forEach((l, i) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); fn(o, l, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m; };
  const screws = (g, L) => { for (const geo of [screwTop, screwBase]) inst(g, geo, geo === screwTop ? X.blue : X.dark, L, (o, [x, y, z, r], i) => { o.position.set(x, y, z); o.scale.set(r, r, r); o.rotation.z = i * 1.9 + .4; }); };
  const chaton = lathe([[.62, .0], [1, .0], [1, .06], [.93, .16], [.72, .16], [.62, .06], [.62, 0]], 48), rubyG = lathe([[.16, -.1], [.66, -.1], [.66, .05], [.56, .12], [.42, .1], [.2, -.03], [.16, -.04], [.16, -.1]], 48, 1), pivG = lathe([[0, -.2], [.15, -.2], [.15, .0], [.1, .05], [0, .06]], 24, 1);
  const jewel = (g, L) => { jewels += L.length; const f = (o, [x, y, z, r]) => { o.position.set(x, y, z); o.scale.setScalar(r); }; inst(g, chaton, X.giltP, L, f); inst(g, rubyG, X.ruby, L, f); inst(g, pivG, X.polish, L, f); };

  /* ---- 메인플레이트 ---- */
  const pl = contour(smax(.1, circle(0, 0, 15.4), (x, y) => -capsule(14, 0, 22, 0, .9)(x, y)), [-16, -16, 16, 16], .16);
  add(G.plate, plate(pl, 1.6, .16, -1.6, 2), [X.plate, X.polish]);
  add(G.plate, lathe([[14.55, 0], [15.1, 0], [15.1, .22], [15.02, .3], [14.63, .3], [14.55, .22], [14.55, 0]], 160), X.satin);
  jewel(G.plate, [[...T, .02, .62], [...F, .02, .62], [...E, .02, .55], [...P, .02, .5], [...B, .02, .62]]);
  screws(G.plate, [[-13, 3, .1, .7], [-9.4, 9.4, .1, .7], [-12, -7, .1, .7], [11.6, 7.9, .1, .55]]);

  /* ---- 배럴 + 메인스프링 ---- */
  const mBar = wheelMat(), barrel = arbor(G.barrel, U), rB = .17 * 42 - .17 * 1.2;
  { const s = new THREE.Shape(gearOutline(84, .17)); s.holes.push(new THREE.Path().absarc(0, 0, rB - .75, 0, TAU, true)); add(barrel, plate(s, .55, .05, .35), [mBar, X.giltP]);
    add(barrel, lathe([[.9, .5], [rB - .3, .5], [rB - .3, 1.5], [rB - .38, 1.58], [rB - .62, 1.58], [rB - .7, 1.5], [rB - .7, .62], [.9, .62], [.9, .5]], 128), mBar); }
  const spU = { uS: { value: new THREE.Vector4(1.0, rB - .8, 8, 1) }, uA: { value: new THREE.Vector2(0, 0) } };
  const mainspring = add(barrel, ribbon(900, .1, .78), springMat(mk({ color: 0x9fb2cf, roughness: .2 }), spU), O, 1.05, 2); mainspring.frustumCulled = false;
  const barArbor = arbor(G.barrel, U); add(barArbor, lathe([[0, .1], [.95, .1], [.95, 1.5], [.55, 1.6], [.55, 3.3], [0, 3.3]], 40), X.steel);

  /* ---- 트레인 ---- */
  const wheel = (g, p, N, m, z, pin, zp, len, o, arb) => {
    const a = arbor(g, p), mat = wheelMat(), w = add(a, plate(wheelShape(N, m, o), .24, .045, z), [mat, X.giltP]); a.userData.mat = mat;
    if (pin) add(a, pinion(pin[0], pin[1], len, zp), X.polish);
    add(a, lathe([[0, arb[0]], [.12, arb[0]], [.16, arb[0] + .1], [.24, arb[0] + .3], [.24, arb[1] - .3], [.12, arb[1] - .15], [.12, arb[1]], [0, arb[1]]], 24), X.polish);
    add(a, lathe(rounded(.62, z - .1, z + .36, .06), 40), X.polish); return a;
  };
  const wc = wheel(G.train, O, 80, .13, 1.75, [12, .17], .4, .6, { spokes: 5, hub: 1.35, rim: .62, arm: .42 }, [0, 5.5]);
  const w3 = wheel(G.train, T, 75, .12, .78, [10, .13], 1.55, .62, { spokes: 5, hub: 1.05, rim: .55, arm: .38 }, [0, 2.6]);
  const w4 = wheel(G.train, F, 80, .11, 1.26, [10, .12], .55, .6, { spokes: 5, hub: 1.0, rim: .5, arm: .36 }, [0, 5.35]);
  const we = arbor(G.esc, E); const mEsc = brushed(mk({ color: 0xd6d9de, roughness: .2 }), 'circ', { spread: .2, freq: 30, amp: .05 });
  const escW = arbor(we, O); add(escW, plate(escapeShape(R), .26, .035, .56), [mEsc, X.polish]);
  add(we, pinion(8, .11, .6, 1.05), X.polish); add(we, lathe([[0, 0], [.09, 0], [.17, .3], [.17, 1.75], [.08, 1.9], [.08, 2.2], [0, 2.2]], 20), X.polish); add(we, lathe(rounded(.4, .5, .88, .04), 32), X.polish);

  /* ---- 앵커(팔레트 포크): 로컬 +x가 밸런스 방향 ---- */
  const fork = arbor(G.esc, P); const cx = -EP + R * Math.cos(Math.PI / 6), cy = R / 2;
  { const f = smin(.35, capsule(0, 0, cx + .22, cy + .05, .2, .22), capsule(0, 0, cx + .22, -cy - .05, .2, .22), circle(0, 0, .42), capsule(0, 0, FORK - .42, 0, .15, .13), capsule(FORK - .38, 0, FORK - .1, .24, .1, .085), capsule(FORK - .38, 0, FORK - .1, -.24, .1, .085));
    const f2 = cut(smin(.08, f, capsule(FORK - .1, .24, FORK + .16, .22, .085, .06), capsule(FORK - .1, -.24, FORK + .16, -.22, .085, .06)), capsule(FORK, 0, FORK + .6, 0, .115), .05);
    add(fork, plate(contour(f2, [-2, -2.2, 3.4, 2.2], .022, 1.9), .26, .05, .56, 2), [mEsc, X.polish]);
    for (const s of [-1, 1]) { const a = s * Math.PI / 6, q = new THREE.Shape(); q.moveTo(-.03, -.0); q.lineTo(-.10, .24); q.lineTo(.95, .24); q.lineTo(.95, 0); q.closePath();
      const j = add(fork, plate(q, .3, .035, .54), X.ruby, [-EP + R * Math.cos(a) * .975, R * Math.sin(a) * .975]); j.rotation.z = a; }
    add(fork, lathe([[0, 0], [.08, 0], [.15, .25], [.15, 1.1], [.07, 1.2], [.07, 1.5], [0, 1.5]], 20), X.polish); }
  fork.rotation.z = aEB; jewels += 2;

  /* ---- 밸런스 + 헤어스프링 ---- */
  const bal = arbor(G.bal, B), mBal = wheelMat();
  { const s = new THREE.Shape(new THREE.Path().absarc(0, 0, 4.35, 0, TAU).getPoints(140)); crossings(s, 3.72, .72, 3, .46, .12); add(bal, plate(s, .55, .09, 1.75, 2), [mBal, X.giltP]);
    const hd = lathe([[0, 0], [.2, 0], [.2, .1], [.27, .12], [.27, .42], [.22, .48], [0, .48]], 20), L = []; for (let i = 0; i < 18; i++) if (i % 6 !== 0) L.push(i);
    inst(bal, hd, X.giltP, L, (o, i) => { const a = i / 18 * TAU; o.position.set(Math.cos(a) * 4.26, Math.sin(a) * 4.26, 2.03); o.rotation.set(0, Math.PI / 2, 0); o.rotation.order = 'ZYX'; o.rotation.z = a; });
    inst(bal, lathe([[0, 0], [.34, 0], [.34, .22], [.28, .28], [.1, .28], [.1, .2], [0, .2]], 24), X.polish, [0, 1, 2], (o, i) => { const a = i * TAU / 3 + TAU / 6; o.position.set(Math.cos(a) * 4.03, Math.sin(a) * 4.03, 2.3); });
    add(bal, lathe([[0, 0], [.07, .02], [.15, .3], [.15, .5], [1.0, .52], [1.05, .56], [1.05, .7], [.3, .74], [.3, 1.7], [.6, 1.74], [.6, 2.4], [.36, 2.46], [.36, 3.0], [.1, 3.05], [.07, 3.4], [0, 3.4]], 40), X.polish);
    const pin = lathe(rounded(.1, .52, 1.0, .02), 16); add(bal, pin, X.ruby, [-PIN, 0]); jewels++; }
  const hsU = { uS: { value: new THREE.Vector4(.38, 2.75, 11.5, 1) }, uA: { value: new THREE.Vector2(0, 0) } };
  const hair = add(G.bal, ribbon(1100, .045, .2), springMat(mk({ color: 0x2c4c9e, roughness: .22, envMapIntensity: 1.5 }), hsU), B, 2.78, 0); hair.frustumCulled = false;
  const stA = 2.3; hsU.uA.value.x = stA; add(G.bal, plate(contour(smin(.1, circle(0, 0, .2), capsule(0, 0, .5, 0, .1)), [-1, -1, 1, 1], .04), .75, .05, 2.6), X.polish, at(B, stA, 2.78)).rotation.z = stA;
  // 밸런스 브리지: 양쪽 발로 선 아치
  const f1 = [13.4, -.7], f2 = [7.3, -12.1];
  { const v = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const f = smin(1.5, capsule(...f1, ...B, .92, .6), capsule(...f2, ...B, .92, .6), circle(...B, 1.05));
    add(G.bal, plate(contour(f, [4, -15, 16, 2], .07), .72, .16, 3.42, 3), [X.bridge, X.polish]);
    for (const p of [f1, f2]) add(G.bal, lathe(rounded(.78, .02, 3.42, .06), 40), X.side, p);
    screws(G.bal, [[...f1, 4.02, .62], [...f2, 4.02, .62]]); jewel(G.bal, [[...B, 4.12, .8]]); }

  /* ---- 브리지 ---- */
  const A1 = [.6, 13.3], A2 = [13.0, 4.7], A3 = [-3.6, -13.2], A4 = [-12.6, -4.2], A5 = [3.0, -13.3], A6 = [-10.8, 7.4];
  const pillar = (L, z) => L.forEach(p => add(G.bridges, lathe(rounded(.8, .02, z, .06), 40), X.side, p));
  { const f = smin(1.6, capsule(...U, ...A1, 1.25, 1.2), capsule(...U, ...K, 1.25, 1.1), capsule(...K, ...A2, 1.1, 1.2), capsule(...U, ...O, 1.2, 1.15), capsule(...O, ...A6, 1.0, 1.25), circle(...U, 1.9));
    add(G.bridges, plate(contour(f, [-13, -2, 15, 15.3], .1), .78, .17, 2.38, 3), [X.bridge, X.polish]);
    const g = smin(1.3, capsule(...T, ...F, .85, 1.0), capsule(...F, ...A3, .95, 1.15), capsule(...T, ...A4, .9, 1.2), circle(...T, 1.1));
    add(G.bridges, plate(contour(g, [-15, -15, 2, -1], .09), .78, .17, 2.38, 3), [X.bridge, X.polish]);
    add(G.bridges, plate(contour(smin(.9, capsule(...E, ...A5, .7, 1.1), circle(...E, .85)), [0, -15, 6, -6], .07), .66, .15, 1.98, 3), [X.bridge, X.polish]);
    pillar([A1, A2, A3, A4, A6], 2.38); pillar([A5], 1.98);
    screws(G.bridges, [[...A1, 3.06, .66], [...A2, 3.06, .66], [...A3, 3.06, .66], [...A4, 3.06, .66], [...A6, 3.06, .66], [...A5, 2.54, .6]]);
    jewel(G.bridges, [[...T, 3.1, .72], [...F, 3.1, .72], [...E, 2.58, .62], [...O, 3.1, .8]]);
    // 앵커 브리지(가늘게)
    const q = at(P, aEB - 1.75, 2.3), q2 = at(P, aEB + 1.75, 2.3); add(G.esc, plate(contour(smin(.4, capsule(...P, ...q, .3, .5), capsule(...P, ...q2, .3, .5), circle(...P, .48)), [2, -13, 11, -3], .05), .3, .08, 1.18, 2), [X.glass, X.glassE], O, 0, 0);
    for (const p of [q, q2]) add(G.esc, lathe(rounded(.4, .02, 1.18, .04), 28), X.side, p); screws(G.esc, [[...q, 1.36, .32], [...q2, 1.36, .32]]); jewel(G.esc, [[...P, 1.42, .4]]); }
  /* ---- 와인딩: 래칫 휠, 크라운 휠, 멈춤쇠, 스템, 용두 ---- */
  const ratchet = arbor(G.bridges, U), crownW = arbor(G.bridges, K);
  add(ratchet, plate(wheelShape(48, .15, { spokes: 6, hub: 1.25, rim: .75, arm: .55 }), .42, .07, 3.26, 2), [X.ratchet, X.polish]); add(crownW, plate(wheelShape(30, .15, { spokes: 0 }), .42, .07, 3.26, 2), [X.ratchet, X.polish]);
  screws(ratchet, [[0, 0, 3.62, .95]]); screws(crownW, [[0, 0, 3.62, .8]]);
  const cl = at(U, 2.42, 4.5), click = arbor(G.bridges, cl);
  { const tip = at(O, 0, 0); add(click, plate(contour(smin(.3, circle(0, 0, .5), capsule(0, 0, 1.05, .62, .32, .06), capsule(0, 0, -.6, .3, .3, .16)), [-1.6, -1.2, 1.8, 1.6], .04), .36, .06, 3.28, 2), [X.satin, X.polish]); screws(click, [[0, 0, 3.58, .34]]); click.userData.a = dirTo(cl, U) - .55; click.rotation.z = click.userData.a; }
  add(G.bridges, lathe(rounded(.62, 2.3, 3.28, .05), 24), X.side, cl);
  const stem = new THREE.Group(); G.case.add(stem); stem.position.set(0, 0, 2.15);
  const alongX = g => g.rotateY(Math.PI / 2);
  add(stem, alongX(lathe([[0, 7.4], [.32, 7.4], [.32, 9.4], [.5, 9.4], [.5, 14], [.62, 14], [.62, 20], [0, 20]], 24)), X.steel);
  add(stem, alongX(plate(new THREE.Shape(gearOutline(14, .15)), .9, .05, 7.7)), X.polish);
  { const s = [], n = 32; for (let i = 0; i < n * 8; i++) { const a = i / (n * 8) * TAU, c = Math.cos(a * n); const r = 2.95 - .2 * Math.pow(.5 - .5 * c, 2.2); s.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
    add(stem, alongX(plate(new THREE.Shape(s), 3.0, .28, 20.6, 3)), X.polish); add(stem, alongX(lathe([[0, 23.5], [2.3, 23.5], [2.35, 23.62], [1.6, 23.86], [0, 23.95]], 64, 1)), X.side);
    add(stem, alongX(lathe([[0, 19.4], [2.2, 19.4], [2.2, 20.7], [0, 20.7]], 48)), X.side);
    const moon = add(stem, alongX(plate(contour(cut(circle(0, 0, 1.15), circle(.55, 0, 1.0)), [-2, -2, 2, 2], .05), .1, .02, 23.88)), X.dark); moon.castShadow = false; }

  /* ---- 모션 워크 ---- */
  const cannon = arbor(G.motion, O), minW = arbor(G.motion, M), hourW = arbor(G.motion, O), mMot = wheelMat();
  add(cannon, plate(new THREE.Shape(gearOutline(12, .16)), .5, .05, 3.55), X.polish);
  add(minW, plate(wheelShape(36, .16, { spokes: 4, hub: .9, rim: .5, arm: .4 }), .22, .04, 3.66), [mMot, X.giltP]); add(minW, plate(new THREE.Shape(gearOutline(10, .1536)), .5, .04, 3.86), X.polish); add(minW, lathe(rounded(.2, 3.1, 4.4, .04), 20), X.steel);
  add(hourW, plate(wheelShape(40, .1536, { spokes: 5, hub: 1.0, rim: .5, arm: .36 }), .2, .04, 4.1), [mMot, X.giltP]); add(hourW, lathe([[.55, 4.05], [.85, 4.05], [.85, 4.35], [.68, 4.4], [.68, 5.25], [.55, 5.25], [.55, 4.05]], 32), X.polish);

  /* ---- 다이얼: 그믐달 ---- */
  const C = [4.6, -1.2, 10.9]; const dialU = { uC0: { value: new THREE.Color(DIALS.jujube[1]) }, uC1: { value: new THREE.Color(DIALS.jujube[1]) }, uW: { value: 1 } };
  const mDial = mk({ color: 0xffffff, metalness: .82, roughness: .27, clearcoat: .4, clearcoatRoughness: .05, envMapIntensity: 1.9 }, THREE.MeshPhysicalMaterial);
  mDial.userData.extra = dialU; mDial.userData.pars = 'uniform vec3 uC0,uC1;uniform float uW;'; mDial.userData.key = 'dial';
  mDial.userData.color = `{ float rr=length(vLP.xy-vec2(-13.,-4.)); float k=smoothstep(uW*32.,uW*32.-1.6,rr); diffuseColor.rgb*=mix(uC0,uC1,k); diffuseColor.rgb*=1.-.55*smoothstep(9.,15.2,length(vLP.xy)); diffuseColor.rgb+=.25*k*(1.-k)*4.*step(uW,.999); }`;
  brushed(mDial, 'sun', { spread: .5, freq: 46, amp: .32, tone: .5 });
  const moonS = contour(cut(circle(0, 0, 14.95), circle(...C), .12), [-15.5, -15.5, 15.5, 15.5], .1);
  add(G.dial, plate(moonS, .46, .13, 4.55, 3), [mDial, X.polish]);
  // 챕터링(플랜지)과 인덱스
  add(G.dial, lathe([[15.0, 4.3], [16.95, 4.3], [16.95, 5.9], [16.8, 5.95], [15.12, 5.08], [15.0, 4.98], [15.0, 4.3]], 200), brushed(mk({ color: 0xdfe0e0, roughness: .34 }), 'circ', { spread: .14, freq: 18, amp: .03, tone: .1 }));
  const slope = Math.atan2(.87, 1.68), box = plate(new THREE.Shape([[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(p => new THREE.Vector2(...p))), 1, .08, 0);
  const inkM = mk({ color: 0x1a1c1f, metalness: .2, roughness: .5 });
  inst(G.dial, box, inkM, [...Array(60).keys()].filter(i => i % 5), (o, i) => { const a = i / 60 * TAU; o.rotation.order = 'ZYX'; o.rotation.z = a; o.rotation.y = -slope; o.position.set(Math.cos(a) * 15.75, Math.sin(a) * 15.75, 5.4); o.scale.set(.75, .07, .03); });
  { const s = new THREE.Shape(); s.moveTo(-1.15, .2); s.lineTo(1.1, .34); s.lineTo(1.1, -.34); s.lineTo(-1.15, -.2); s.closePath(); const g = plate(s, .5, .19, 0);
    inst(G.dial, g, X.polish, [...Array(13).keys()], (o, i) => { const k = i === 12 ? 3 : i, a = k / 12 * TAU + (k === 3 ? (i === 12 ? .035 : -.035) : 0); o.rotation.order = 'ZYX'; o.rotation.z = a; o.rotation.y = -slope; o.position.set(Math.cos(a) * 15.6, Math.sin(a) * 15.6, 5.3); o.scale.set(.72, k === 3 ? .8 : 1.1, 1); }); }
  // 스몰 세컨드 링
  const sub = arbor(G.dial, F); add(sub, plate((() => { const s = new THREE.Shape(new THREE.Path().absarc(0, 0, 3.35, 0, TAU).getPoints(120)); s.holes.push(new THREE.Path().absarc(0, 0, 2.55, 0, TAU, true)); return s; })(), .3, .09, 5.0, 2), [brushed(mk({ color: 0xe4e5e5, roughness: .3 }), 'circ', { spread: .2, freq: 20, amp: .05 }), X.polish]);
  inst(sub, box, inkM, [...Array(60).keys()], (o, i) => { const a = i / 60 * TAU, big = i % 15 === 0, mid = i % 5 === 0; o.rotation.z = a; const l = big ? .5 : mid ? .34 : .18; o.position.set(Math.cos(a) * (3.18 - l / 2), Math.sin(a) * (3.18 - l / 2), 5.29); o.scale.set(l, big ? .09 : .05, .025); });
  for (const a of [2.6, 3.9]) add(sub, lathe(rounded(.14, 4.9, 5.05, .02), 16), X.polish, at(O, a, 2.95));
  // 다이얼 인쇄
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const cx2 = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.anisotropy = 8;
  const print = () => { cx2.clearRect(0, 0, 1024, 512); cx2.fillStyle = '#fff'; cx2.textAlign = 'center'; cx2.textBaseline = 'middle'; cx2.font = '500 210px Hahmlet, serif'; cx2.fillText('느루', 512, 190); cx2.font = '400 74px Hahmlet, serif'; cx2.fillText('그믐', 512, 390); tex.needsUpdate = true; }; print();
  const dec = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), new THREE.MeshStandardMaterial({ color: 0xe9e6e2, alphaMap: tex, transparent: true, roughness: .5, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); dec.material.envMap = env; dec.position.set(-10.45, 0.4, 5.025); dec.receiveShadow = true; G.dial.add(dec);
  dec.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('texture2D( alphaMap, vAlphaMapUv ).g', 'texture2D( alphaMap, vAlphaMapUv ).a'); };

  /* ---- 바늘: 반으로 접힌 면 ---- */
  const hand = (L, w, tail, hubR, z, mat) => { // 능선이 있는 랜스형
    const sh = [[-tail, 0, w * .25], [-hubR * .2, 0, w * .42], [L * .62, 0, w * .5], [L, 0, .02]], pos = []; const Zt = .34, Zb = 0; const tri = (...a) => a.forEach(p => pos.push(...p));
    for (let i = 0; i < sh.length - 1; i++) for (const s of [1, -1]) { const [x0, , w0] = sh[i], [x1, , w1] = sh[i + 1]; const a = [x0, 0, Zt], b = [x1, 0, i === sh.length - 2 ? .06 : Zt], c = [x1, s * w1, .1], d = [x0, s * w0, .1], c2 = [x1, s * w1, Zb], d2 = [x0, s * w0, Zb];
      if (s > 0) tri(a, b, c, a, c, d, d, c, c2, d, c2, d2); else tri(a, c, b, a, d, c, d, c2, c, d, d2, c2); }
    { const w0 = sh[0][2]; tri([-tail, w0, .1], [-tail, w0, 0], [-tail, -w0, 0], [-tail, w0, .1], [-tail, -w0, 0], [-tail, -w0, .1], [-tail, 0, Zt], [-tail, w0, .1], [-tail, -w0, .1]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.translate(0, 0, z);
    const o = new THREE.Group(); G.hands.add(o); add(o, g, mat); add(o, lathe(rounded(hubR, z - .02, z + .42, .1), 48), mat); return o; };
  const mHand = mk({ color: 0x2a2d33, roughness: .17, envMapIntensity: 1.5 });
  const mSec = mk({ color: 0xb01226, metalness: .3, roughness: .3 });
  const hHour = hand(8.6, 1.25, 1.9, 1.05, 5.45, mHand), hMin = hand(14.2, .98, 2.6, .85, 6.0, mHand), hSec = hand(3.0, .3, 1.15, .38, 5.5, mSec); hSec.position.set(F[0], F[1], 0);
  add(hMin, lathe([[0, 6.38], [.42, 6.38], [.42, 6.5], [.3, 6.58], [0, 6.6]], 32), X.polish); hMin.scale.z = hHour.scale.z = 1;

  /* ---- 케이스·러그·베젤·글라스 ---- */
  const caseSide = brushed(mk({ color: 0xc6c9cd, roughness: .26 }), 'cyl', { spread: .2, freq: 14, amp: .05, tone: .14 });
  add(G.case, lathe([[17.05, -1.9], [15.6, -1.9], [15.6, -3.5], [18.2, -3.5], [18.5, -3.4], [19.5, -2.1], [19.7, -1.7], [19.7, 3.9], [19.5, 4.2], [17.05, 4.2], [17.05, -1.9]], 220, .35), caseSide);
  add(G.case, lathe([[0, -3.6], [16.2, -3.6], [16.3, -3.5], [16.3, -2.2], [0, -2.2]], 120), X.dark);
  { const s = new THREE.Shape(); s.moveTo(14.5, 3.7); s.bezierCurveTo(19, 3.9, 23.4, 2.4, 25.2, -2.7); s.quadraticCurveTo(25.4, -3.7, 24.4, -3.8); s.bezierCurveTo(22.6, -3.3, 21, -2.6, 14.5, -2.4); s.closePath();
    const g = plate(s, 3.3, .34, -1.65, 3, .4); const L = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    // 로컬 (x,y)=(바깥, z), 압출축=폭 → 월드로
    const mm = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)); g.applyMatrix4(mm);
    const g2 = g.clone().applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI)); for (const [x, y] of L) add(G.case, y > 0 ? g : g2, X.side, [x * 11.3, 0]);
    for (const y of [1, -1]) add(G.case, alongX(lathe(rounded(.6, -10, 10, .1), 20)), X.steel, [0, y * 22.6], -1.3); }
  const mStrap = new THREE.MeshPhysicalMaterial({ color: 0x434140, roughness: .8, metalness: 0, sheen: .2, sheenRoughness: .6, sheenColor: 0x9a9692 }); mStrap.envMap = env; mStrap.envMapRotation = envRot; mats.push(mStrap); mStrap.userData.ei = 1;
  mStrap.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=uv;'); sh.vertexShader = '#define USE_UV\n' + sh.vertexShader;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vQ;float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      vec2 vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y));vec2 d=o+vec2(hh(i+o),hh(i+o+17.))-f;float l=dot(d,d);if(l<a){b=a;a=l;}else if(l<b)b=l;}return sqrt(vec2(a,b));}`)
      .replace('#include <normal_fragment_maps>', `vec2 vv=vor(vQ*vec2(3.1,2.6)); float cr=smoothstep(.0,.28,vv.y-vv.x)*(1.-smoothstep(.4,1.4,length(fwidth(vQ*3.)))); diffuseColor.rgb*=.72+.34*cr; vec3 ddx=dFdx(-vViewPosition),ddy=dFdy(-vViewPosition); vec3 r1=cross(ddy,normal),r2=cross(normal,ddx); float dt=dot(ddx,r1); normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(cr)*r1+dFdy(cr)*r2)*.06);`); };
  for (const y of [1, -1]) { const c = new THREE.CatmullRomCurve3([[21.0, -1.3], [23.4, -.35], [28, -1.0], [34, -2.35], [42, -2.95], [60, -3.0], [120, -3.0]].map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal'); const g = strap(c, 18.6, 16.4, 3.0, 1.9, 120); if (y < 0) g.rotateZ(Math.PI); add(G.case, g, mStrap);
    const st = lathe(rounded(.13, -.42, .42, .1), 8, 2), L = []; const len = c.getLength(); for (let s = 4.2; s < 62; s += 1.25) for (const x of [-1, 1]) L.push([s / len, x]);
    inst(G.case, st, mk({ color: 0xc9c5bd, metalness: 0, roughness: .8 }), L, (o, [u, x]) => { const p = c.getPointAt(u), t = c.getTangentAt(u), w = 18.6 + (16.4 - 18.6) * Math.min(1, u * 1.2), h = (3 + (1.9 - 3) * Math.min(1, u * 2.5)) / 2; const nx = -t.y, ny = t.x; o.position.set(x * (w / 2 - 1.5) * y, (p.x + nx * h * 1.0) * y, p.y + ny * h * 1.0); o.rotation.x = -Math.PI / 2 * y + Math.atan2(t.y, t.x) * y; }); }
  add(G.bezel, lathe([[17.0, 4.2], [19.55, 4.2], [19.75, 4.4], [19.7, 4.9], [18.9, 6.55], [18.6, 6.85], [17.35, 6.95], [17.15, 6.8], [17.0, 6.2], [17.0, 4.2]], 220, .5), X.polish);
  const dome = []; for (let i = 0; i <= 26; i++) { const r = 16.7 * (1 - i / 26); dome.push([r, 6.95 + .75 * (1 - (r / 16.7) ** 2)]); }
  const mGl = mk({ color: 0x000000, metalness: 0, roughness: .02, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 1.5 }, THREE.MeshPhysicalMaterial);
  add(G.crystal, lathe([[16.7, 6.7], ...dome], 128, 2), mGl, O, 0, 0);
  const mGe = mk({ color: 0x7f9299, metalness: 0, roughness: .1, transparent: true, opacity: .42, depthWrite: false }, THREE.MeshPhysicalMaterial);
  add(G.crystal, lathe([[16.1, 5.9], [17.0, 5.9], [17.0, 6.8], [16.7, 7.0], [16.1, 7.0], [16.1, 5.9]], 160), mGe, O, 0, 0);

  /* ---- 구동 ---- */
  const chain = t => { const o = Math.PI / 2 - TAU * t / 3600, b = mesh(o, 12, dirTo(O, U), 84), a3 = mesh(o, 80, dirTo(O, T), 10), a4 = mesh(a3, 75, dirTo(T, F), 10), ae = mesh(a4, 80, dirTo(F, E), 8), mw = mesh(o, 12, dirTo(O, M), 36), hw = mesh(mw, 10, dirTo(M, O), 40); return { o, b, a3, a4, ae, mw, hw }; };
  const c0 = chain(0), offS = Math.PI / 2 - c0.a4, offH = Math.PI / 2 - c0.hw, offE = aEB - Math.PI / 6 - c0.ae;
  const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const st = { beat: 0, ratchet: 0, crown: 0, power: 21 };
  function drive(t, amp) { // t: 자정부터 초, amp: 밸런스 진폭(rad)
    const q = t * 5, k = Math.round(q), x = q - k, dir = 1 - 2 * (((k % 2) + 2) % 2), th = amp * Math.sin(Math.PI * x) * dir; // 밸런스 각
    const w = amp * Math.sin(Math.PI * x) / ENG, s = smooth(-.35, .85, w) - .05 * smooth(-1, -.6, w) * (1 - smooth(-.6, -.3, w)); st.beat = k; st.w = w; st.th = th;
    const Tq = (k - 1 + s) / 5, c = chain(Tq); // 초침까지 모두 이 값에서 나온다
    wc.rotation.z = c.o; barrel.rotation.z = c.b; w3.rotation.z = c.a3; w4.rotation.z = c.a4; we.rotation.z = c.ae; escW.rotation.z = offE;
    const lat = Math.max(-1, Math.min(1, w)) * dir; fork.rotation.z = aEB - Math.asin(PIN * Math.sin(ENG * lat) / FORK);
    bal.rotation.z = aEB + th; hsU.uA.value.y = th;
    cannon.rotation.z = c.o; minW.rotation.z = c.mw; hourW.rotation.z = c.hw; hMin.rotation.z = c.o; hHour.rotation.z = c.hw + offH; hSec.rotation.z = c.a4 + offS;
    const cr = st.crown; stem.rotation.x = cr; ratchet.rotation.z = st.ratchet; barArbor.rotation.z = st.ratchet; crownW.rotation.z = mesh(st.ratchet, 48, dirTo(U, K), 30);
    const f = st.ratchet * 48 / TAU; click.rotation.z = click.userData.a + .10 * (f - Math.floor(f));
    const p = st.power / 45; spU.uS.value.z = 6.5 + 5 * p; spU.uS.value.w = .42 + 1.5 * p; spU.uA.value.x = 1; return c;
  }
  const wheels = [[barrel, mBar], [wc, wc.userData.mat], [w3, w3.userData.mat], [w4, w4.userData.mat], [we, mEsc]];
  const setDial = k => { const c = DIALS[k][1]; dialU.uC0.value.copy(dialU.uC1.value); dialU.uC1.value.set(c); dialU.uW.value = 0; };
  return { root, G, X, mats, drive, st, dialU, setDial, wheels, print, dec, jewels: () => jewels, mGl, mGe };
}
