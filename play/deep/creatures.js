import * as T from 'three';
import M from './models.js';
import { COMMON, CUT } from './water.js';

const PI2 = Math.PI * 2, rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4821), mix = (a, b, t) => a + (b - a) * t;
export const floorH = (x, z) => .20 * Math.sin(x * .7 + 1) * Math.cos(z * .6) + .06 * Math.sin(x * 2.1 + z * 1.7);
export const FLOOR = -141.2;
const TRAIL = 14;

export function makeCreatures(U, { small }) {
  const mat = (vert, frag, o = {}) => {
    const { uniforms = {}, ...rest } = o;
    return new T.ShaderMaterial({ uniforms: { ...U, ...uniforms }, vertexShader: COMMON + vert, fragmentShader: COMMON + CUT + frag, ...rest });
  };
  const GLASS = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
  const GLOW = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor };
  const list = [], root = new T.Group();
  const add = (o, y0, y1, up) => { o.traverse(q => q.frustumCulled = false); o.visible = false; root.add(o); list.push({ o, y0, y1, up }); return o; };

  /* ── 구운 모형 불러오기 ── */
  const geo = k => {
    const m = M[k], b = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), B = b(m.v), I = b(m.i), d = new DataView(B.buffer), n = m.n, p = new Float32Array(n * 3), N = new Float32Array(n * 3), a = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let q = 0; q < 3; q++) { p[i * 3 + q] = m.lo[q] + d.getUint16(i * 14 + q * 2, true) / 65535 * (m.hi[q] - m.lo[q]); N[i * 3 + q] = d.getInt8(i * 14 + 6 + q) / 127; } for (let q = 0; q < 4; q++)a[i * 4 + q] = B[i * 14 + 10 + q]; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('aD', new T.BufferAttribute(a, 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(I.buffer), 1)); return g;
  };
  const SKINV = def => /* glsl */`
    attribute vec4 aD;varying vec3 vW,vN,vO;varying vec4 vD;uniform float uPh;
    void main(){vec3 p=position,n=normal;vD=aD;vO=p;float part=aD.y*255.;${def}
     vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;
  const SKINF = body => /* glsl */`
    varying vec3 vW,vN,vO;varying vec4 vD;
    vec3 bump(vec3 n,vec3 q,float f,float a){float e=.02/f*8.;float b=fbm3(q*f);return normalize(n-a*(vec3(fbm3((q+vec3(e,0,0))*f),fbm3((q+vec3(0,e,0))*f),fbm3((q+vec3(0,0,e))*f))-b)/e*.1);}
    void main(){cutAir(vW);vec3 n=normalize(vN),v=normalize(cameraPosition-vW);if(dot(n,v)<0.)n=-n;float ao=vD.x,part=vD.y*255.;vec3 L=normalize(uLampPos-vW),lc=lampCol(vW),c;
     vec3 amb=mix(uBot,uTop,n.y*.5+.5);float rim=pow(1.-max(dot(n,v),0.),3.);${body}
     c=fog(c,vW);if(uLamp>.003){vec3 r=vW-cameraPosition;float d=length(r);c+=vol(r/d,min(d,15.),6);}
     gl_FragColor=vec4(c,1.);}`;

  /* ── 정어리 떼 ── */
  const NF = small ? 520 : 1150; let sardine;
  {
    const V = [], N = [], A = [], I = [], prof = [[-.5, .012, .022], [-.4, .03, .034], [-.2, .062, .085], [.05, .078, .122], [.25, .072, .115], [.4, .05, .075], [.48, .024, .034], [.5, .004, .006]], S = 8;
    prof.forEach(([x, w, h], i) => { for (let j = 0; j < S; j++) { const a = j / S * PI2; V.push(x, Math.sin(a) * h, Math.cos(a) * w); N.push(0, Math.sin(a) * .8, Math.cos(a)); A.push(0, Math.sin(a)); if (i) { const b = (i - 1) * S, c = i * S, k = (j + 1) % S; I.push(b + j, c + j, c + k, b + j, c + k, b + k); } } });
    const tri = (P, u = 1) => { const b = V.length / 3; P.forEach(q => { V.push(...q, 0); N.push(0, .2, 1); A.push(u, 0); }); I.push(b, b + 1, b + 2); };
    tri([[-.48, .015], [-.5, -.01], [-.68, .15]]); tri([[-.48, -.015], [-.5, .01], [-.68, -.15]]); tri([[.06, .115], [-.12, .09], [-.05, .185]]); tri([[-.02, -.115], [-.14, -.08], [-.13, -.15]]);
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aF', new T.Float32BufferAttribute(A, 2)); g.setIndex(I);
    const P = new Float32Array(NF * 3), D = new Float32Array(NF * 3), S3 = new Float32Array(NF * 3), par = [];
    const cx = small ? .6 : 3.1, cz = small ? -10 : -8.6, cy = -13.2, NU = NF * .16 | 0;
    for (let i = 0; i < NF; i++) { const h = (rnd() + rnd() - 1) * 5.4, r = .55 + .45 * Math.sqrt(rnd()), a = rnd() * PI2; par.push(i < NU ? [h * .2, .75 + r * .6, .75 + rnd() * .3, rnd() * 9, -2.7, small ? .4 : 2.4, small ? -7.5 : -8.8] : [h, r, .8 + rnd() * .4, rnd() * 9, cy, cx, cz]); const R = 2.4 * r; P.set([par[i][5] + Math.cos(a) * R, par[i][4] + par[i][0], par[i][6] + Math.sin(a) * R], i * 3); D.set([-Math.sin(a), 0, Math.cos(a)], i * 3); S3.set([rnd() * PI2, .40 + rnd() * .22, rnd()], i * 3); }
    const ap = new T.InstancedBufferAttribute(P, 3), ad = new T.InstancedBufferAttribute(D, 3); ap.setUsage(T.DynamicDrawUsage); ad.setUsage(T.DynamicDrawUsage); g.setAttribute('iP', ap); g.setAttribute('iD', ad); g.setAttribute('iS', new T.InstancedBufferAttribute(S3, 3));
    const m = new T.Mesh(g, mat(/* glsl */`
      attribute vec3 iP,iD,iS;attribute vec2 aF;varying vec3 vW,vN;varying vec2 vF;varying vec3 vS;varying float vX;
      void main(){vec3 f=normalize(iD),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);float x=position.x,t=1.-smoothstep(-.6,.35,x);
       float s=sin(iS.x+x*6.+uTime*(11.+iS.z*4.))*.10*t;vec3 p=(f*x+u*position.y+r*(position.z+s))*iS.y*1.35;
       vW=iP+p;vN=normalize(u*normal.y+r*(normal.z)+f*normal.x+f*cos(iS.x+x*6.+uTime*(11.+iS.z*4.))*.5*t);vF=aF;vS=iS;vX=x;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`, /* glsl */`
      varying vec3 vW,vN;varying vec2 vF;varying vec3 vS;varying float vX;
      void main(){cutAir(vW);vec3 n=normalize(vN),v=normalize(cameraPosition-vW);if(dot(n,v)<0.)n=-n;
       float side=smoothstep(.62,.25,vF.y),bel=smoothstep(-.4,-.9,vF.y);vec3 rf=reflect(-v,n);
       vec3 env=column(normalize(rf+vec3(0.,.25,0.)));float sc=.75+.25*sin(vX*150.)*sin(vF.y*26.);
       vec3 back=vec3(.03,.13,.17)*(uTop*1.1+uMid),silver=mix(env,vec3(dot(env,vec3(.36))),.42)*1.45*sc+vec3(.55,.70,.70)*uTop.g*.34;
       float dots=smoothstep(.045,.02,length(vec2(fract(vX*9.)-.5,(vF.y-.38)*1.2)*.35))*step(-.25,vX)*step(vX,.3);
       vec3 c=mix(back,silver,side*(1.-vF.x));c*=1.-dots*.75;c+=bel*uTop*.12;
       float g=pow(max(dot(rf,uSunW),0.),14.);c+=vec3(1.,.97,.88)*g*side*uSunAmt*2.6*(.35+vS.z);
       float e=length(vec2(vX-.41,(vF.y-.22)*.10));c=mix(c,vec3(.6,.75,.75)*uTop,smoothstep(.026,.02,e));c=mix(c,vec3(.003),smoothstep(.016,.011,e));
       c=mix(c,uTop*.35,vF.x*.8);c+=lampCol(vW)*.25*side;gl_FragColor=vec4(fog(c,vW),1.);}`, { side: T.DoubleSide }));
    add(m, -26, 2);
    const o = new T.Vector3(), d = new T.Vector3();
    sardine = (t, dt, cam, ray) => {
      dt = Math.min(dt, .05); o.copy(cam); d.copy(ray); const dx = d.x, dy = d.y, dz = d.z;
      for (let i = 0; i < NF; i++) {
        const j = i * 3, q = par[i], x = P[j], y = P[j + 1], z = P[j + 2], h = q[0], X = x - q[5], Z = z - q[6], r = Math.hypot(X, Z) + 1e-4;
        const R = (1.55 + .85 * Math.sin(h * .55 + t * .28) + .5 * Math.cos(h * 1.1 - t * .2)) * (.35 + q[1]) + .3, sp = 2.1 * q[2];
        let vx = -Z / r * sp + X / r * (R - r) * 1.5, vz = X / r * sp + Z / r * (R - r) * 1.5, vy = (q[4] + h * (1 + .12 * Math.sin(t * .35)) - y) * .55 + .5 * Math.sin(q[3] + t * .9 + X);
        vx += .45 * Math.sin(y * 1.1 + t * .7); vz += .45 * Math.cos(y * .9 - t * .6);
        const ex = x - o.x, ey = y - o.y, ez = z - o.z, a = ex * dx + ey * dy + ez * dz, px = ex - dx * a, py = ey - dy * a, pz = ez - dz * a, l = Math.hypot(px, py, pz) + 1e-4;
        let k = 2.6; if (l < 2.1 && a > 0) { const f = (2.1 - l) * (2.1 - l) * 5.2 / l; vx += px * f; vy += py * f; vz += pz * f; k = 7; }
        const e = 1 - Math.exp(-dt * k), s = Math.hypot(D[j], D[j + 1], D[j + 2]);
        D[j] += (vx - D[j]) * e; D[j + 1] += (vy - D[j + 1]) * e; D[j + 2] += (vz - D[j + 2]) * e;
        P[j] = x + D[j] * dt; P[j + 1] = Math.min(-1.1, y + D[j + 1] * dt); P[j + 2] = z + D[j + 2] * dt;
      }
      ap.needsUpdate = ad.needsUpdate = true;
    };
    for (let i = 0; i < 90; i++) sardine(i * .05, .05, new T.Vector3(0, 60, 0), new T.Vector3(0, 1, 0));
    list.at(-1).up = c => sardine(c.t, c.dt, c.cam.position, c.ray);
  }

  /* ── 해파리 ── */
  const BELL = /* glsl */`
    uniform float uPh,uPer,uFlat,uLap,uScal;
    float pulse(float t){float s=fract(t/uPer+uPh);return smoothstep(0.,.2,s)*(1.-smoothstep(.2,.96,s));}
    vec3 bell(float u,float v){float q=v<=1.?v:2.-v,c=pulse(uTime-q*uPer*.13),a=q*1.78;
     float r=sin(a)*(1.-c*.36*smoothstep(.12,1.,q))*(1.+uScal*cos(u*uLap)*pow(q,7.)),y=cos(a)*uFlat*(1.+c*.24)+.02*sin(u*3.+uTime)*q;
     y-=uScal*1.6*(.5+.5*cos(u*uLap))*pow(q,9.);if(v>1.){r*=.93;y=y*.66-.03;}return vec3(cos(u)*r,y,sin(u)*r);}`;
  const bellG = (() => { const nu = 72, nv = 40, P = [], I = []; for (let j = 0; j <= nv; j++)for (let i = 0; i <= nu; i++)P.push(i / nu * PI2, j / nv * 1.86, 0); for (let j = 0; j < nv; j++)for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; I.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; })();
  // 리본: aA=(각도, 0..1 길이, 좌우, 난수)  aB=(길이배율, 폭, 종류, 0)
  const ribbons = (defs, seg) => { const A = [], B = [], I = []; for (const d of defs) { const b = A.length / 4; for (let i = 0; i <= seg; i++)for (const s of [-1, 1]) { A.push(d.u, i / seg, s, d.r); B.push(d.l, d.w, d.k || 0, d.x || 0); } for (let i = 0; i < seg; i++) { const q = b + i * 2; I.push(q, q + 1, q + 3, q, q + 3, q + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(A.length / 4 * 3), 3)); g.setAttribute('aA', new T.Float32BufferAttribute(A, 4)); g.setAttribute('aB', new T.Float32BufferAttribute(B, 4)); g.setIndex(I); return g; };
  const jellyTent = n => ribbons([...Array.from({ length: n }, (_, i) => ({ u: (i + .5) / n * PI2, r: rnd(), l: 1.6 + rnd() * 2.0, w: .011 })), ...Array.from({ length: 4 }, (_, i) => ({ u: (i + .5) / 4 * PI2, r: rnd(), l: 1.7 + rnd() * .5, w: .17, k: 1 }))], 30);
  const tentA = jellyTent(small ? 30 : 46), tentB = jellyTent(20);
  const jelly = ({ p, s, per = 3.2, flat = .82, lap = 16, scal = .02, col = [.62, .74, .80], gon = [.92, .55, .42], gain = 1, tent = tentA, ring = 0, tilt = .2, drift = .5 }, y0, y1) => {
    const g = new T.Group(), un = { uPh: { value: rnd() }, uPer: { value: per }, uFlat: { value: flat }, uLap: { value: lap }, uScal: { value: scal }, uCol: { value: new T.Color(...col) }, uGon: { value: new T.Color(...gon) }, uGain: { value: gain }, uRing: { value: ring } };
    const b = new T.Mesh(bellG, mat(BELL + /* glsl */`
      varying vec3 vW,vN;varying vec2 vU;void main(){float u=position.x,v=position.y;vec3 p=bell(u,v),a=bell(u+.03,v)-p,b=bell(u,v+.02)-p;vec3 n=v<.03?vec3(0,1,0):normalize(cross(b,a)+1e-5);
      vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=mat3(modelMatrix)*n;vU=vec2(u,v);gl_Position=projectionMatrix*viewMatrix*w;}`, /* glsl */`
      varying vec3 vW,vN;varying vec2 vU;uniform vec3 uCol,uGon;uniform float uGain,uLap,uRing,uPh;
      void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float nd=abs(dot(n,v)),f=pow(1.-nd,2.4),q=vU.y<=1.?vU.y:2.-vU.y,inn=step(1.,vU.y);
       vec3 amb=uMid*1.2+uTop*(.55+.7*max(n.y*sign(dot(n,v)),0.)),lc=lampCol(vW);
       float can=pow(.5+.5*cos(vU.x*uLap),26.)*smoothstep(.12,.5,q)*(1.-smoothstep(.9,1.,q)),fine=pow(.5+.5*cos(vU.x*uLap*4.),8.)*smoothstep(.45,.95,q)*.35;
       float gd=abs(q-.36-.11*cos(vU.x*4.)),go=smoothstep(.085,.03,gd)*smoothstep(-.75,.1,cos(vU.x*4.))*inn;
       float mot=.8+.4*vn3(vec3(cos(vU.x),sin(vU.x),q*2.)*5.);
       vec3 c=uCol*(f*1.5+.10*mot+can*.35+fine*.4+.35*smoothstep(.93,1.,q)*(1.-inn))*(amb*1.7+lc*.5);
       c+=uGon*go*(amb*1.4+lc*.7);float a=clamp(.07+f*.42+can*.10+go*.55+fine*.08,0.,.9);
       if(uRing>0.){float k=pow(.5+.5*cos(vU.x*uLap),10.),sp=pow(.5+.5*cos(vU.x-uTime*3.4),5.)+pow(.5+.5*cos(vU.x+2.1-uTime*3.4),9.)*.6,rr=exp(-pow((q-.80)/.055,2.));c+=vec3(.05,.42,.95)*rr*k*sp*uRing*(1.-inn)*4.;c+=vec3(.02,.16,.42)*exp(-pow((q-.8)/.2,2.))*sp*uRing*.35;}
       float e=ext(vW);gl_FragColor=vec4(c*uGain*e,a*e*min(uGain,1.));}`, { ...GLASS, uniforms: un }));
    const tn = new T.Mesh(tent, mat(BELL + /* glsl */`
      attribute vec4 aA,aB;varying vec3 vW;varying vec4 vA;varying float vK;
      vec3 path(float s){float u=aA.x,k=aB.z,q=s*aB.x;float c=pulse(uTime-s*1.5);vec3 m=bell(u,1.);vec2 d=vec2(cos(u),sin(u));
       if(k>.5){float r=.13+.16*s+.05*sin(s*9.-uTime*1.5+aA.w*6.);u+=.7*sin(s*3.-uTime*.7+aA.w*5.);return vec3(cos(u)*r,.18-q*(1.+c*.10),sin(u)*r)+vec3(sin(s*4.-uTime*.8+aA.w*3.),0.,cos(s*3.6-uTime*.7))*.12*s;}
       float r=length(m.xz)*(1.-.42*smoothstep(0.,.8,s))*(1.-c*.16*(1.-s));vec3 p=vec3(d*r,m.y-q).xzy;
       p.xz+=vec2(sin(s*5.2-uTime*1.25+aA.w*2.+u),cos(s*4.6-uTime*1.05+aA.w*4.))*.17*s*(1.+s)+vec2(sin(uTime*.31),cos(uTime*.27))*.35*s*s;return p;}
      void main(){float s=aA.y;vec3 a=path(s),b=path(min(s+.03,1.03));vec4 w=modelMatrix*vec4(a,1.),w2=modelMatrix*vec4(b,1.);vec3 t=normalize(w2.xyz-w.xyz+1e-5),v=normalize(cameraPosition-w.xyz),sd=normalize(cross(t,v));
       float wd=aB.y*(aB.z>.5?(1.-.75*s)*(.75+.35*sin(s*46.+aA.w*9.+aA.z*1.7-uTime*2.)):1.-.6*s);w.xyz+=sd*aA.z*wd*length(modelMatrix[0].xyz);vW=w.xyz;vA=aA;vK=aB.z;gl_Position=projectionMatrix*viewMatrix*w;}`, /* glsl */`
      varying vec3 vW;varying vec4 vA;varying float vK;uniform vec3 uCol,uGon;uniform float uGain,uRing;
      void main(){vec3 l=uMid*1.2+uTop*.9+lampCol(vW)*.45;float e=ext(vW),s=vA.y,ed=1.-abs(vA.z);
       float a=vK>.5?(.16+.30*pow(abs(vA.z),3.)+.14*sin(vA.z*9.+s*40.))*(1.-s*s):.55*(1.-s)*smoothstep(0.,.5,ed+.2);
       vec3 c=mix(uCol,uGon,vK*.45)*l*1.5;if(uRing>0.)c+=vec3(.03,.2,.5)*.35*uRing*(1.-s)*step(vK,.5);gl_FragColor=vec4(c*a*uGain*e,a*.6*e*min(uGain,1.));}`, { ...GLASS, uniforms: un }));
    tn.renderOrder = 2; b.renderOrder = 3; g.add(tn, b); g.scale.setScalar(s); const xs = small ? .42 : 1, ph = rnd() * 9; let vy = 0, oy = 0;
    add(g, y0, y1, c => {
      const st = (c.t / per + un.uPh.value) % 1, k = c.reduce ? 0 : 1; vy += ((st < .22 ? 1.1 : -.12) * drift - vy) * Math.min(1, c.dt * 2.4); oy = (oy + vy * c.dt * k) * Math.exp(-c.dt * .32);
      g.position.set(p[0] * xs + Math.sin(c.t * .13 + ph) * .5, p[1] + oy, p[2]); g.rotation.set(tilt * Math.sin(c.t * .23 + ph) + .12, c.t * .05 + ph, tilt * Math.cos(c.t * .19 + ph * 2) - tilt * .5);
    });
    return { g, un };
  };
  const J = [[-3.1, -32.3, -6.2, 1.5, 3.4], [.9, -29.6, -12, 1.35, 3], [5.2, -35.2, -14, 1.5, 3.7], [-7.5, -28.5, -16, 1.5, 3.3], [2.4, -38.5, -9.5, .85, 2.4], [-6.4, -38, -12.5, 1.15, 2.9], [8.4, -29.4, -20, 1.9, 3.8], [-1.6, -26.4, -19, 1.4, 3.1]];
  J.slice(0, small ? 5 : 8).forEach(([x, y, z, s, per], i) => jelly({ p: [x, y, z], s: s * (small ? .82 : 1), per, tilt: .22 }, y - 12, y + 13));
  jelly({ p: small ? [-1.2, -95.2, -7.5] : [-3.4, -95.4, -7], s: small ? .8 : 1.15, per: 2.6, flat: .42, lap: 20, scal: .06, col: [.5, .10, .09], gon: [.5, .08, .06], tent: tentB, ring: 1.15, tilt: .3 }, -108, -84);

  /* ── 빗해파리 ── */
  {
    const g = new T.Group(), sg = new T.SphereGeometry(1, 128, 96), un = { uPh: { value: 0 } };
    const body = new T.Mesh(sg, mat(/* glsl */`
      varying vec3 vW,vN;varying vec2 vU;vec3 S(vec3 q){float a=atan(q.z,q.x),k=.5+.5*cos(a*8.),l=smoothstep(1.,.35,abs(q.y));vec3 p=vec3(q.x,q.y,q.z);p.xz*=.80*(1.+.055*k*l)*(1.+.10*smoothstep(.2,-.9,q.y));p.y*=1.18;p.y-=.10*smoothstep(.45,0.,length(q.xz))*step(0.,q.y);p.xz*=1.+.03*sin(uTime*1.3+q.y*3.);return p;}
      void main(){vec3 q=position,p=S(q),t=normalize(cross(q,vec3(0,1,.001))),b=cross(q,t);vec3 n=normalize(cross(S(normalize(q+b*.02))-p,S(normalize(q+t*.02))-p));if(dot(n,q)<0.)n=-n;
       vU=vec2(atan(q.z,q.x),q.y);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*w;}`, /* glsl */`
      varying vec3 vW,vN;varying vec2 vU;
      vec3 spec(float x){x=fract(x);return clamp(vec3(1.5-abs(4.*x-3.2)-.0,1.45-abs(4.*x-2.),1.5-abs(4.*x-.9)),0.,1.)+vec3(clamp(1.-abs(4.*x-.1)*1.6,0.,1.)*.45,0.,0.);}
      void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float back=step(dot(n,v),0.);if(back>.5)n=-n;float nd=dot(n,v),f=pow(1.-nd,2.6);
       float k=vU.x*8./6.28318,d=abs(fract(k+.5)-.5),id=floor(k+.5),y=vU.y;float rg=smoothstep(-.80,-.62,y)*smoothstep(.93,.80,y);
       float wd=.115*sqrt(max(1.-y*y,.05))+.05,row=smoothstep(wd,wd*.55,d)*rg,pl=y*34.;float w=sin(y*15.+uTime*4.6+id*.9);
       float plate=smoothstep(.08,.35,fract(pl))*smoothstep(1.,.6,fract(pl))*(.55+.45*vn2(vec2(d*60.,floor(pl)+id*7.)));
       vec3 lc=lampCol(vW),amb=uMid+uTop*.8;float li=dot(lc,vec3(.33))*.9+dot(amb,vec3(.33))*3.;
       vec3 rb=spec(y*1.15+w*.13+nd*.55-uTime*.10+id*.045+d*1.1);
       float r=row*plate*(.22+.95*pow(.5+.5*w,2.));
       vec3 c=vec3(.66,.80,.84)*(f*1.25+.035)*(amb*1.6+lc*.42)+vec3(.8,.9,.95)*row*.05*(lc+amb);
       vec3 h=normalize(v+normalize(uLampPos-vW));c+=lc*pow(max(dot(n,h),0.),120.)*.9;
       c+=rb*r*li*1.25*(back>.5?.40:1.);float a=clamp(.05+f*.42+r*.35*min(li,1.),0.,.9),e=ext(vW);gl_FragColor=vec4(c*e,a*e);}`, { ...GLASS, uniforms: un }));
    const gut = new T.Mesh(new T.SphereGeometry(1, 40, 40), mat(/* glsl */`varying vec3 vW,vN;varying float vY;void main(){vec3 p=position;float y=p.y;p.xz*=mix(.10,.30,smoothstep(.4,-1.,y))*(1.+.08*sin(y*9.-uTime*1.5));p.x*=1.5;p.z*=.55;p.y=p.y*.78-.22;vY=y;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=mat3(modelMatrix)*normalize(vec3(normal.x,normal.y*.3,normal.z));gl_Position=projectionMatrix*viewMatrix*w;}`, /* glsl */`
      varying vec3 vW,vN;varying float vY;void main(){vec3 v=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(normalize(vN),v)),1.5);vec3 c=mix(vec3(.85,.42,.34),vec3(.9,.72,.6),f)*(.12+f*.6)*(uMid+uTop+lampCol(vW)*.13);float e=ext(vW),a=.16+.25*f;gl_FragColor=vec4(c*e,a*e);}`, GLASS));
    const defs = []; for (const k of [0, 1]) { defs.push({ u: k, r: 0, l: 4.4, w: .013, k: 0 }); for (let i = 0; i < 46; i++)defs.push({ u: k, r: rnd(), l: .35 + rnd() * .55, w: .0042, k: 1, x: .10 + i / 46 * .88 }); }
    const tent = new T.Mesh(ribbons(defs, 26), mat(/* glsl */`
      attribute vec4 aA,aB;varying vec3 vW;varying vec2 vA;
      vec3 main_(float s,float k){float g=k*2.-1.;return vec3(g*(.55+.5*s)+.35*sin(s*4.-uTime*.6+k*2.)*s,-.15-4.4*s*(.75+.25*sin(uTime*.35+k*2.)),.45*cos(s*3.4-uTime*.5+k)*s);}
      vec3 P(float s){if(aB.z<.5)return main_(s,aA.x);vec3 b=main_(aB.w,aA.x);float q=s*aB.x;return b+vec3((aA.x*2.-1.)*q*.55+.10*sin(q*8.-uTime*1.4+aA.w*6.),-q*.8,.12*cos(q*7.-uTime+aA.w*9.));}
      void main(){vec4 a=modelMatrix*vec4(P(aA.y),1.),b=modelMatrix*vec4(P(aA.y+.03),1.);vec3 t=normalize(b.xyz-a.xyz+1e-5),v=normalize(cameraPosition-a.xyz);a.xyz+=normalize(cross(t,v))*aA.z*aB.y;vW=a.xyz;vA=vec2(aA.y,aB.z);gl_Position=projectionMatrix*viewMatrix*a;}`, /* glsl */`
      varying vec3 vW;varying vec2 vA;void main(){float e=ext(vW),a=.6*(1.-vA.x*.7);vec3 c=vec3(.85,.80,.78)*(uMid*1.3+uTop+lampCol(vW)*.45)*a;gl_FragColor=vec4(c*e,a*.5*e);}`, GLASS));
    body.renderOrder = 4; gut.renderOrder = 3; tent.renderOrder = 2; g.add(tent, gut, body); g.scale.setScalar(small ? 1.0 : 1.35);
    add(g, -54, -31, c => { const k = Math.sin(c.t * .21); g.position.set((small ? .1 : 2.35) + .3 * Math.sin(c.t * .17), -41.7 + .3 * k, small ? -6 : -5.4); g.rotation.set(.25 + .12 * k, c.t * .11, -.35 + .12 * Math.sin(c.t * .16)); });
  }

  /* ── 향유고래 ── */
  {
    const gw = geo('whale'), un = s => ({ uPh: { value: s } });
    const whale = (z, s, dy, ph, sp) => {
      const m = new T.Mesh(gw, mat(SKINV(/* glsl */`float k=1.-smoothstep(0.,7.,p.x),q=uTime*1.05+uPh;float a=.62*k*k*sin(q-(7.-p.x)*.28);p.y+=a*1.25;n=normalize(n+vec3(cos(q-(7.-p.x)*.28)*k*.35,0,0));p.y-=.02*max(p.x-6.,0.)*sin(q);`), SKINF(/* glsl */`
        n=bump(n,vO,2.6,.30);float scar=smoothstep(.70,.80,vn3(vec3(vO.x*.7+vO.y*2.,vO.y*7.,vO.z*3.)))*.5;vec3 al=vec3(.055,.062,.070)*(1.+scar);al=mix(al,vec3(.16),smoothstep(.95,1.1,-vO.y)*step(6.6,vO.x)*.6);
        float ed=smoothstep(.0,.55,n.y);c=al*(amb*2.0+uTop*ed*4.)*ao+uTop*(rim*1.3+.16)*smoothstep(-.2,.8,n.y)+al*lc*max(dot(n,L),0.)*ao;`), { side: T.DoubleSide, uniforms: un(ph) }));
      const g = new T.Group(); m.position.set(-5, 0, 0); g.add(m); g.scale.setScalar(s);
      add(g, -66, -36, c => { const k = c.prog(-43, -61), x = mix(-19, 15, k) * sp * (small ? .55 : 1) + (c.reduce ? 0 : Math.sin(c.t * .11 + ph) * 1.2); g.position.set(x, -47.3 + dy + k * 1.6, z); g.rotation.set(.16 * Math.sin(c.t * .24 + ph) + .1, -.34 + .1 * Math.sin(c.t * .13 + ph), .10 + .07 * Math.sin(c.t * .2 + ph)); });
    };
    whale(small ? -21 : -18, small ? .95 : 1.42, 0, 0, 1); whale(small ? -33 : -31, small ? .7 : .95, 5.2, 2.2, .82); if (!small) whale(-38, .6, -1.6, 4.1, 1.12);
  }

  /* ── 초롱아귀 ── */
  {
    const uE = { value: new T.Vector3() }, uI = { value: 0 }, uJ = { value: 0 }, uV = { value: 0 }; const g = new T.Group();
    const m = new T.Mesh(geo('angler'), mat('uniform float uJ;' + SKINV(/* glsl */`
      float j=aD.z*uJ,ca=cos(-j),sa=sin(-j);vec2 hq=p.xy-vec2(.16,-.12);p.xy=vec2(ca*hq.x-sa*hq.y,sa*hq.x+ca*hq.y)+vec2(.16,-.12);n.xy=vec2(ca*n.x-sa*n.y,sa*n.x+ca*n.y);
      float k=smoothstep(-.2,-1.9,p.x);p.z+=sin(uTime*2.1+p.x*2.2)*.24*k;
      if(part>150.&&part<170.)p.z+=.05*aD.w*sin(uTime*3.+aD.z*9.+p.y*3.);
      if(part>190.){float r=part>230.?aD.w:1.;p.z+=.10*r*r*sin(uTime*1.3);p.y+=.05*r*r*sin(uTime*1.9+.6);}`), /* glsl */`uniform vec3 uE;uniform float uI;` + SKINF(/* glsl */`
      vec3 al,q=vO;vec3 el=uE-vW;float d2=dot(el,el);el/=sqrt(d2);vec3 ec=vec3(.42,1.,.86)*uI/(d2*1.15+.16);float sp=.35,gl=22.,tr=0.;
      float f1=fbm3(q*5.);al=mix(vec3(.050,.034,.028),vec3(.17,.105,.075),smoothstep(.3,.75,f1));al=mix(al,vec3(.24,.16,.12),smoothstep(.62,.75,vn3(q*17.))*.6);
      if(part>30.&&part<50.){al=mix(vec3(.20,.045,.045),vec3(.10,.02,.025),f1);sp=1.1;gl=40.;}
      if(part<50.)n=bump(n,q,7.,.55);
      if(part>70.&&part<90.){al=mix(vec3(.26,.20,.13),vec3(.60,.56,.46),vD.w);sp=.8;gl=60.;tr=.3;}
      if(part>110.&&part<130.){al=vec3(.01,.02,.025);sp=5.;gl=90.;}
      if(part>150.&&part<170.){float ry=pow(abs(sin(vD.z*3.14159*9.)),6.);al=mix(vec3(.045,.03,.025),vec3(.20,.13,.10),ry);tr=.7;}
      float wr=.22+tr;vec3 h1=normalize(L+v),h2=normalize(el+v);
      vec3 dl=max((dot(n,L)+wr)/(1.+wr),0.)*lc,de=(max((dot(n,el)+wr)/(1.+wr),0.)+tr*.25)*ec;
      c=al*(dl*1.25+de*1.5)*mix(.35,1.,ao)*ao+sp*(pow(max(dot(n,h1),0.),gl)*lc*.16+pow(max(dot(n,h2),0.),gl)*ec*.30)*ao+al*rim*lc*.6;
      if(part>190.&&part<210.){float b=.55+.45*max(dot(n,v),0.);c=vec3(.40,1.,.84)*uI*mix(.35,1.5,b*b*b);}
      if(part>230.)c+=vec3(.2,.6,.5)*uI*.5*smoothstep(.75,1.,vD.w);`), { side: T.DoubleSide, uniforms: { uE, uI, uJ, uPh: uV } }));
    g.add(m); const esc = new T.Vector3(), xs = small ? .28 : 1;
    // 등불 후광
    const halo = new T.Mesh(new T.PlaneGeometry(1, 1), mat(/* glsl */`uniform vec3 uE;varying vec2 q;void main(){q=position.xy*2.;vec4 p=viewMatrix*vec4(uE,1.);p.xy+=position.xy*5.2;gl_Position=projectionMatrix*p;}`, /* glsl */`varying vec2 q;uniform float uI;uniform vec3 uE;void main(){float d=length(q);float a=exp(-d*17.)*.34+exp(-d*5.)*.07;a*=smoothstep(1.,.6,d);gl_FragColor=vec4(vec3(.24,.95,.80)*a*uI*ext(uE)*1.4,1.);}`, { ...GLOW, depthTest: false, uniforms: { uE, uI } }));
    halo.renderOrder = 6; g.userData.halo = halo; const G = new T.Group(); G.add(g, halo);
    add(G, -82, -62, c => {
      const k = c.prog(-64.8, -76.6), a = Math.min(1, k / .62), e = a * a * (3 - 2 * a), out = Math.max(0, small ? (k - .73) / .2 : (k - .86) / .14), bite = Math.exp(-(((k - .80) / .028) ** 2));
      g.scale.setScalar(small ? .80 : 1.28);
      g.position.set(mix(1.6, -1.75, e) * xs - (small ? .12 : 0), c.cam.position.y + mix(1.0, small ? .12 : -.42, e) + .10 * Math.sin(c.t * .6) + out * 5, mix(-21, small ? -5.0 : -4.7, e) + bite * .5);
      g.rotation.set(.05 * Math.sin(c.t * .5), mix(-.3, -1.02, e) - c.look.x * .28 - bite * .2, .06 * Math.sin(c.t * .43) + c.look.y * .12);
      uJ.value = .10 + .05 * Math.sin(c.t * .9) + .16 * Math.max(0, Math.sin(k * 9)) - bite * .30; uI.value = (.55 + 1.05 * e) * (.86 + .14 * Math.sin(c.t * 2.3) * Math.sin(c.t * 1.1)) * Math.min(1, k * 14) * (1 - out);
      g.updateMatrixWorld(); const r = 1; esc.set(1.62, .97 + .05 * Math.sin(c.t * 1.9 + .6), .10 * Math.sin(c.t * 1.3) * r); g.localToWorld(esc); uE.value.copy(esc);
    });
  }

  /* ── 관해파리 ── */
  {
    const SP = /* glsl */`uniform float uExc;uniform vec2 uPt;varying float vG;
      vec3 sp(float s){float a=s*11.6+1.1+uTime*.045,R=.45+s*3.7;return vec3(cos(a)*R,sin(a)*R*.80,sin(s*9.+uTime*.25)*.55-s*.9)+vec3(sin(s*16.-uTime*.5),cos(s*14.-uTime*.4),0.)*.14;}
      float gl(float s,vec4 cl){vec2 n=cl.xy/cl.w;float w=pow(.5+.5*sin(s*17.-uTime*1.9),5.);float d=length((n-uPt)*vec2(1.5,1.));return .16+.85*w+1.5*uExc*exp(-d*d*9.);}`;
    const G = new T.Group(), sc = small ? .56 : 1, un = { uExc: U.uExc, uPt: U.uPt };
    const col = 'vec3 B=mix(vec3(.04,.34,.78),vec3(.16,.78,.88),clamp(vG*.45,0.,1.));';
    const st = ribbons([{ u: 0, r: 0, l: 1, w: .022 }], 360);
    const stem = new T.Mesh(st, mat(SP + /* glsl */`attribute vec4 aA,aB;varying float vS;void main(){vec4 a=modelMatrix*vec4(sp(aA.y),1.),b=modelMatrix*vec4(sp(aA.y+.003),1.);vec3 t=normalize(b.xyz-a.xyz),v=normalize(cameraPosition-a.xyz);vG=gl(aA.y,projectionMatrix*viewMatrix*a);a.xyz+=normalize(cross(t,v))*aA.z*aB.y;vS=aA.z;gl_Position=projectionMatrix*viewMatrix*a;}`, SP + `varying float vS;void main(){${col}gl_FragColor=vec4(B*vG*.55*(1.-abs(vS)),1.);}`, { ...GLOW, uniforms: un }));
    const nT = small ? 300 : 560, sg = 9, A = []; for (let i = 0; i < nT; i++) { const s = .05 + .95 * (i + rnd()) / nT, l = .5 + rnd() * .95, r = rnd(); for (let j = 0; j < sg; j++) { A.push(s, j / sg, l, r, s, (j + 1) / sg, l, r); } }
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(A.length / 4 * 3), 3)); lg.setAttribute('aA', new T.Float32BufferAttribute(A, 4));
    const lines = new T.LineSegments(lg, mat(SP + /* glsl */`attribute vec4 aA;varying float vS;void main(){float s=aA.x,q=aA.y;vec3 p=sp(s),t=normalize(sp(s+.004)-p),o=normalize(vec3(t.y,-t.x,0.));p+=(o*1.1+vec3(0.,-.35,.25*sin(aA.w*20.)))*q*aA.z+(t*sin(q*5.-uTime*1.3+aA.w*6.)+vec3(0,0,1)*cos(q*4.-uTime+aA.w*9.))*.13*q;vec4 w=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);vG=gl(s,w);vS=q;gl_Position=w;}`, SP + `varying float vS;void main(){${col}float a=pow(1.-vS,1.4)*.42+.25*smoothstep(.93,1.,1.-abs(vS-.72));gl_FragColor=vec4(B*vG*a,1.);}`, { ...GLOW, uniforms: un }));
    const nb = small ? 170 : 300, ig = new T.InstancedBufferGeometry().copy(new T.SphereGeometry(1, 10, 8)); const iA = new Float32Array(nb * 2); for (let i = 0; i < nb; i++) { iA[i * 2] = i / nb; iA[i * 2 + 1] = rnd(); } ig.setAttribute('iA', new T.InstancedBufferAttribute(iA, 2)); ig.instanceCount = nb;
    const bells = new T.Mesh(ig, mat(SP + /* glsl */`attribute vec2 iA;varying vec3 vN,vV;void main(){float s=iA.x;vec3 c=sp(s),t=normalize(sp(s+.004)-c),o=normalize(vec3(t.y,-t.x,0.)),z=cross(t,o);float k=(.045+.05*(1.-s))*(.8+.5*iA.y)*(1.+.14*sin(uTime*3.+iA.y*30.));vec3 q=position;vec3 p=c+(t*q.x*.8+o*(q.y*1.45-1.05)*(iA.y>.5?1.:-.6)+z*q.z*.8)*k;vec4 w=modelMatrix*vec4(p,1.);vN=normalize(mat3(modelMatrix)*(t*normal.x+o*normal.y+z*normal.z));vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;vG=gl(s,gl_Position);}`, SP + `varying vec3 vN,vV;void main(){${col}float f=pow(1.-abs(dot(normalize(vN),vV)),1.6);gl_FragColor=vec4(B*vG*(f*.75+.05),1.);}`, { ...GLOW, uniforms: un }));
    G.add(stem, lines, bells); G.scale.setScalar(sc); G.position.set(small ? 0 : 1.9, -90.2, small ? -7.5 : -8.2); G.rotation.set(-.28, small ? 0 : -.30, .1); add(G, -103, -78);
  }

  /* ── 해구의 벽과 바닥 ── */
  {
    const nu = small ? 200 : 300, nz = small ? 90 : 130, P = [], I = [];
    for (let j = 0; j <= nz; j++)for (let i = 0; i <= nu; i++)P.push(i / nu, j / nz, 0); for (let j = 0; j < nz; j++)for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; I.push(a, a + nu + 2, a + 1, a, a + nu + 1, a + nu + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const m = new T.Mesh(g, mat(/* glsl */`
      uniform float uNar;varying vec3 vW,vN;
      vec3 S(vec2 q){float s=(q.x-.5)*2.,g=sign(s),a=abs(s),z=mix(5.,-38.,q.y);vec3 p,n;
       if(a<.26){float k=a/.26;p=vec3(g*k*4.6,${FLOOR.toFixed(2)},z);float fl=.20*sin(p.x*.7+1.)*cos(z*.6)+.06*sin(p.x*2.1+z*1.7);p.y+=fl;p.y+=2.2*pow(k,6.);}
       else{float k=(a-.26)/.74;float y=${FLOOR.toFixed(2)}+2.2+27.5*min(k,.86)/.86+1.5*smoothstep(.80,1.,k);p=vec3(g*(4.6+3.8*pow(k,.6)+k*3.0+22.*pow(max(k-.84,0.)/.16,1.5)),y,z);}
       n=normalize(mix(vec3(0,1,0),vec3(-g,.28,0.),smoothstep(.15,.34,a)*(1.-smoothstep(.84,.90,a))));
       p.x*=uNar;float w=smoothstep(.2,.34,a);vec3 r=p*vec3(.20,.13,.20);float f=fbm3(r+4.);float rd=1.-abs(fbm3(p*vec3(.42,.17,.5)+9.)*2.-1.);float led=abs(fract(p.y*.23+f*1.4)-.5);
       p+=n*w*((f-.5)*5.2+rd*rd*1.5+led*1.0+(fbm3(p*1.3)-.5)*.75);p.z+=w*(f-.5)*2.;return p;}
      void main(){vec2 q=position.xy;vec3 p=S(q),a=S(q+vec2(.0022,0.))-p,b=S(q+vec2(0.,.005))-p;vN=normalize(cross(a,b));vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, /* glsl */`
      varying vec3 vW,vN;void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;vec3 lc=lampCol(vW);vec3 c=vec3(0.);
       if(max(lc.r,lc.b)>.0015){float up=smoothstep(.35,.8,n.y),e=.05;vec3 q=vW*2.3;
        float b=fbm3(q);vec3 g=vec3(fbm3(q+vec3(e*2.3,0,0)),fbm3(q+vec3(0,e*2.3,0)),fbm3(q+vec3(0,0,e*2.3)))-b;
        vec3 q2=vW*11.;float b2=vn3(q2);g+=(vec3(vn3(q2+vec3(.3,0,0)),vn3(q2+vec3(0,.3,0)),vn3(q2+vec3(0,0,.3)))-b2)*.10;n=normalize(n-g/e*mix(.42,.20,up));
        float str=.5+.5*sin(vW.y*5.+b*9.);vec3 rock=mix(vec3(.060,.055,.052),vec3(.17,.145,.12),b*.8+str*.25);vec3 sed=mix(vec3(.30,.255,.19),vec3(.42,.37,.29),b);sed*=.86+.14*sin(vW.x*3.+b*7.+vW.z*1.4);
        float tr=smoothstep(.09,.03,abs(vW.x-sin(vW.z*.55+1.)*1.6-.9))*(.6+.4*sin(vW.z*26.))*step(vW.y,${(FLOOR + .6).toFixed(2)});sed*=1.-tr*.35;
        vec3 al=mix(rock,sed,up)*1.15;vec3 L=normalize(uLampPos-vW);float d=max(dot(n,L),0.)*.92+.08;c=al*lc*d*1.55;c+=lc*pow(max(dot(n,normalize(L+v)),0.),18.)*.05*(1.-up);}
       vec3 r=vW-cameraPosition;float dd=length(r);gl_FragColor=vec4(fog(c,vW)+(uLamp>.003?vol(r/dd,min(dd,15.),9):vec3(0.)),1.);}`, { side: T.DoubleSide, uniforms: { uNar: { value: small ? .62 : 1 } } }));
    add(m, -150, -103);
  }

  /* ── 꼼치 ── */
  {
    const gs = geo('snail'), mk = (c0, s, ph) => {
      const m = new T.Mesh(gs, mat(SKINV(/* glsl */`float k=smoothstep(.55,-1.8,p.x),q=uTime*2.5+uPh;p.z+=.30*k*sin(q+p.x*2.5);n=normalize(n+vec3(.4*k*cos(q+p.x*2.5),0,0));if(part>150.&&part<170.)p.z+=.05*aD.w*sin(uTime*4.+aD.z*16.);`), SKINF(/* glsl */`
        float fn=step(150.,part)*step(part,170.),ey=step(110.,part)*step(part,130.);vec3 al=mix(vec3(.90,.54,.52),vec3(.94,.70,.65),vn3(vO*4.));
        float bel=smoothstep(.42,.05,length((vO-vec3(.14,-.14,0.))*vec3(1.,1.5,1.)));al=mix(al,vec3(.62,.22,.20),bel*.55);al=mix(al,vec3(.72,.42,.44),smoothstep(-.4,-1.5,vO.x)*.35);
        float w=.5;vec3 df=max((dot(n,L)+w)/(1.+w),0.)*lc;lc=min(lc,vec3(2.6));c=al*df*(.13+.30*ao)+al*lc*rim*.36+lc*pow(max(dot(n,normalize(L+v)),0.),50.)*.35;
        if(fn>.5)c=vec3(.85,.66,.66)*lc*(.18+.30*pow(abs(sin(vD.z*3.14159*18.)),5.))*(1.-vD.w*.4);if(ey>.5)c=vec3(.004)+lc*pow(max(dot(n,normalize(L+v)),0.),60.)*.8;`), { side: T.DoubleSide, uniforms: { uPh: { value: ph } } }));
      add(m, c0[1] - 11, c0[1] + 11, c => { const a = c.t * .16 + ph, xs = small ? .3 : 1; m.scale.setScalar(s * (small ? .72 : 1)); m.position.set(c0[0] * xs + Math.sin(a) * 1.1 * xs, c0[1] + .22 * Math.sin(a * 2.3), c0[2] + Math.cos(a) * .7); m.rotation.set(.1 * Math.sin(a * 2), -.42 + .42 * Math.sin(a + 1.2), .08 * Math.sin(a * 1.7)); });
    };
    mk([-1.9, -124.8, -5.5], 1.45, 0); mk([2.6, -127.8, -7.6], 1.15, 2.4); if (!small) mk([-4.2, -121.4, -8.6], 1.05, 4.2);
  }

  /* ── 해삼 ── */
  {
    const gc = geo('cuke'), xs = small ? .5 : 1;[[-1.35, -4.6, .62, .5], [1.9, -6.0, .72, 2.6], [-3.1, -8.2, .75, 1.2], [.35, -8.9, .6, -.6], [3.6, -9.5, .7, 3.5], [.9, -3.7, .42, 4.0]].forEach(([x, z, s, ry], i) => {
      const m = new T.Mesh(gc, mat(SKINV(/* glsl */`float q=uTime*1.1+uPh;p.y+=.025*sin(p.x*5.-q*1.5)*smoothstep(.1,.4,p.y);p.x+=.05*sin(p.x*8.-q*2.)*smoothstep(.2,0.,p.y);p.z+=.07*sin(q+p.y*3.)*smoothstep(.6,1.1,p.y);`), SKINF(/* glsl */`
        vec3 al=mix(vec3(.80,.34,.46),vec3(.92,.58,.60),vn3(vO*5.));al=mix(al,vec3(.40,.24,.26),smoothstep(.2,.0,length((vO.yz-vec2(.32,0.))*vec2(1.,1.)))*.5);float w=.45;c=al*max((dot(n,L)+w)/(1.+w),0.)*lc*(.12+.42*ao)+al*rim*lc*.35+lc*pow(max(dot(n,normalize(L+v)),0.),40.)*.25;`), { uniforms: { uPh: { value: i * 1.7 } } }));
      m.scale.setScalar(s); add(m, -150, -126, c => { const d = (c.reduce ? 0 : (c.t * .016 + i * .3) % 1.2 - .6), X = x * xs + Math.cos(ry) * d, Z = z - Math.sin(ry) * d; m.position.set(X, FLOOR + floorH(X, Z) - .02, Z); m.rotation.y = ry + .1 * Math.sin(c.t * .2 + i); });
    });
  }

  /* ── 단각류 떼 ── */
  {
    const n = small ? 26 : 54, g = new T.InstancedBufferGeometry().copy(geo('amph')), A = new Float32Array(n * 4); for (let i = 0; i < n; i++)A.set([rnd() * PI2, .8 + rnd() * 3.4, rnd(), rnd()], i * 4); g.setAttribute('iA', new T.InstancedBufferAttribute(A, 4)); g.instanceCount = n;
    add(new T.Mesh(g, mat(/* glsl */`attribute vec4 aD,iA;varying vec3 vW,vN,vO;varying vec4 vD;
      vec3 C(float t){float a=iA.x+t*(.35+.5*iA.z)*(iA.w>.5?1.:-1.);return vec3(cos(a)*iA.y*${small ? '.55' : '1.1'},${(FLOOR + .5).toFixed(2)}+iA.z*2.6+.35*sin(t*1.3+iA.w*20.),-6.2+sin(a)*iA.y*.8);}
      void main(){vec3 c=C(uTime),f=normalize(C(uTime+.08)-c+1e-4),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);float s=.13+.10*iA.w;vec3 p=position;p.y+=.05*sin(uTime*16.+iA.x*9.+p.x*6.)*smoothstep(-.05,-.35,p.y);
       vW=c+(f*p.x+u*p.y+r*p.z)*s;vN=f*normal.x+u*normal.y+r*normal.z;vO=position;vD=aD;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`, SKINF(/* glsl */`c=mix(vec3(.88,.74,.60),vec3(.80,.45,.32),vn3(vO*3.)*.7)*min(lc,vec3(1.5))*(max(dot(n,L)*.7+.3,0.)*(.3+.7*ao)+rim*.5);if(part>110.)c*=.05;`))), -150, -129);
  }

  /* ── 떠다니는 것들 ── */
  const pts = (n, f) => { const A = new Float32Array(n * 3), B = new Float32Array(n * 2); for (let i = 0; i < n; i++) { A.set([rnd(), rnd(), rnd()], i * 3); B.set([rnd(), rnd()], i * 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(A, 3)); g.setAttribute('aR', new T.BufferAttribute(B, 2)); return f(g); };
  const WRAP = /* glsl */`attribute vec2 aR;uniform float uPx;vec3 wrap(vec3 p,vec3 b,vec3 dr){vec3 q=p*b+dr;return cameraPosition+mod(q-cameraPosition,b)-b*.5+vec3(0.,0.,-b.z*.5+.6);}`;
  add(pts(small ? 1500 : 3200, g => new T.Points(g, mat(WRAP + /* glsl */`
    uniform float uSnow;varying vec3 vC;varying vec2 vS;void main(){vec3 d=vec3(sin(uTime*.11+aR.x*6.)*.6,-uTime*(.10+.16*aR.y),cos(uTime*.09+aR.y*6.)*.5);vec3 p=wrap(position,vec3(17.,13.,15.),d);
     vec4 m=viewMatrix*vec4(p,1.);float z=-m.z;float s=mix(.010,.034,pow(aR.x,5.))*1.6;gl_Position=projectionMatrix*m;float px=s*uPx*projectionMatrix[1][1]/z;float bl=smoothstep(1.7,.5,z);px*=1.+bl*2.6;gl_PointSize=clamp(px,1.3,46.);
     vC=(min(lampCol(p)*.62,vec3(1.1))+(uMid*.7+uTop*.25)*.55*uSnow)*min(1.,px/1.3)*(1.-bl*.80)*smoothstep(.25,.7,z)*step(p.y,-.35)*exp(-z*.09);vS=vec2(aR.x*40.,bl);}`, /* glsl */`
    varying vec3 vC;varying vec2 vS;void main(){vec2 q=gl_PointCoord*2.-1.;float a=atan(q.y,q.x),r=length(q)*(1.+.13*sin(a*3.+vS.x)+.15*sin(a*5.+vS.x*2.)+.10*sin(a*2.-vS.x));float m=smoothstep(1.,mix(.15,.72,vS.y),r);if(m<.01)discard;gl_FragColor=vec4(vC*m,1.);}`, GLOW))), -999, -.2);
  add(pts(small ? 150 : 320, g => new T.Points(g, mat(WRAP + /* glsl */`
    uniform float uBub;varying float vB;varying vec3 vP;void main(){float sp=1.6+aR.y*2.2;vec3 d=vec3(sin(uTime*3.+aR.x*40.)*.10,uTime*sp,0.);vec3 p=wrap(position,vec3(9.,8.,8.),d);p.xz+=.05*sin(uTime*6.+aR.x*30.+p.y*3.);vP=p;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float px=mix(.02,.11,aR.x*aR.x)*uPx*projectionMatrix[1][1]/-m.z;gl_PointSize=clamp(px,2.,90.);vB=smoothstep(aR.y*.9,aR.y*.9+.1,uBub)*step(p.y,-.12);}`, /* glsl */`
    varying float vB;varying vec3 vP;void main(){if(vB<.01)discard;cutAir(vP);vec2 q=gl_PointCoord*2.-1.;q.y*=1.18;float r=length(q);if(r>1.)discard;vec3 n=vec3(q.x,-q.y,sqrt(1.-r*r));float rim=smoothstep(.55,.98,r);vec3 c=uTop*(rim*1.1+.10)+uTop*smoothstep(.2,.9,n.y)*.5+vec3(1.)*smoothstep(.93,.99,dot(n,normalize(vec3(-.35,.62,.7))))*(uTop.g+.05)*1.6;float a=rim*.55+.06;float e=ext(vP);gl_FragColor=vec4(c*vB*e*a*1.6,a*vB*e);}`, GLASS))), -999, 1);
  add(pts(small ? 1200 : 2800, g => new T.Points(g, mat(WRAP + /* glsl */`
    uniform float uBio;uniform vec4 uTr[${TRAIL}];varying vec3 vC;varying float vK;void main(){vec3 d=vec3(sin(uTime*.2+aR.x*6.)*.4,uTime*.05*(aR.y-.5),cos(uTime*.17+aR.y*6.)*.4);vec3 p=wrap(position,vec3(17.,11.,14.),d);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;vec2 n=gl_Position.xy/gl_Position.w;float asp=projectionMatrix[1][1]/projectionMatrix[0][0],b=0.;
     for(int i=0;i<${TRAIL};i++){float a=uTime-uTr[i].z;if(a<0.||a>4.6)continue;float l=length((n-uTr[i].xy)*vec2(asp,1.));float dl=a-l*.9-aR.x*.25;b+=uTr[i].w*exp(-l*l*15.)*smoothstep(0.,.08,dl)*exp(-dl*(.85+aR.y*.9));}
     float tw=pow(max(sin(uTime*(.3+aR.x*.5)+aR.y*60.),0.),60.)*.5;b=min(b,1.6)+tw;float z=-m.z,px=mix(.018,.060,pow(aR.y,3.))*2.8*uPx*projectionMatrix[1][1]/z;gl_PointSize=clamp(px,2.,60.);vK=aR.x;
     vC=mix(vec3(.03,.30,.82),vec3(.14,.78,.80),aR.x*aR.x)*b*uBio*exp(-z*.04)*6.;if(b*uBio<.004)gl_Position=vec4(9.,9.,9.,1.);}`, /* glsl */`
    varying vec3 vC;varying float vK;void main(){float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;float m=exp(-r*r*16.)*1.6+exp(-r*3.4)*.30*(1.-r);gl_FragColor=vec4(vC*m,1.);}`, GLOW))), -112, -58);
  // 착저할 때 이는 먼지
  add(pts(small ? 260 : 520, g => new T.Points(g, mat(/* glsl */`attribute vec2 aR;uniform float uPx,uDust;varying vec3 vC;void main(){float t=uDust,a=position.x*6.2832,k=1.-exp(-t*(.5+aR.x));float r=(.3+k*(2.2+3.4*position.y));vec3 p=vec3(cos(a)*r,${(FLOOR + .1).toFixed(2)}+k*(1.5*aR.y*aR.y+.15)-t*.03,-3.2+sin(a)*r*.75);p.xz+=.2*sin(uTime*.4+position.zx*20.);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float s=mix(.12,.62,aR.x)*(.5+k);gl_PointSize=clamp(s*uPx*projectionMatrix[1][1]/-m.z,2.,190.);vC=vec3(.42,.36,.27)*lampCol(p)*.055*exp(-t*.22)*smoothstep(0.,.25,t)*step(.5,-m.z);}`, `varying vec3 vC;void main(){float r=length(gl_PointCoord*2.-1.);float m=pow(max(1.-r,0.),1.6);gl_FragColor=vec4(vC*m,1.);}`, GLOW))), -150, -133);

  return { root, list, TRAIL };
}
