// 재질과 스튜디오 조명. 연마 결(선버스트·스네일링·제네바 스트라이프·페를라주)은 결 방향으로 환경맵을 여러 번 읽어 만든다.
import * as THREE from 'three';

// 금속은 환경 반사로만 보이기 때문에, 그림자가 반사까지 눌러 주도록 표준 셰이더를 손본다.
{ const C = THREE.ShaderChunk; C.lights_physical_pars_fragment = 'float gShade=1.;\n' + C.lights_physical_pars_fragment
    .replace('vec3 irradiance = dotNL * directLight.color;', `vec3 irradiance = dotNL * directLight.color;
      #if NUM_DIR_LIGHTS > 0
        gShade=dot(directLight.color,vec3(1.))/max(1e-4,dot(directionalLights[0].color,vec3(1.)));
      #endif`)
    .replace('reflectedLight.directSpecular += irradiance * specularBRDF', 'reflectedLight.directSpecular += mix(1.,.16,material.metalness) * irradiance * specularBRDF');
  C.lights_fragment_maps = C.lights_fragment_maps.replace('radiance += iblRadiance;', 'radiance += iblRadiance * mix(.42,1.,gShade);').replace('clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );', 'clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness ) * mix(.5,1.,gShade);'); }

export function studioEnv(renderer) {
  const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1), pl = new THREE.PlaneGeometry(1, 1);
  const room = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;void main(){vec3 d=normalize(p);float u=d.z;
    vec3 c=mix(vec3(.46,.46,.455),vec3(.16,.165,.175),smoothstep(-.75,-.12,u)); c=mix(c,vec3(.035,.038,.045),smoothstep(-.12,.10,u)); c=mix(c,vec3(.20,.21,.23),smoothstep(.18,.9,u)); gl_FragColor=vec4(c,1.);}` })); s.add(room);
  // 소프트박스: 가장자리로 갈수록 어두워지는 발광면
  const soft = (x, y, z, w, h, I, tint = [1, 1, 1], fall = .55) => {
    const m = new THREE.Mesh(pl, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { I: { value: I }, t: { value: new THREE.Vector3(...tint) }, f: { value: fall } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float I,f;uniform vec3 t;void main(){vec2 q=abs(v-.5)*2.;float e=1.-f*smoothstep(.2,1.,length(q));gl_FragColor=vec4(t*I*e,1.);}' }));
    m.position.set(x, y, z); m.scale.set(w, h, 1); m.lookAt(0, 0, 0); s.add(m);
  };
  soft(-13, 12, 17, 15, 19, 5.2, [1, .985, .96]);
  soft(15, 2, 13, 4, 24, 7.5, [.95, .98, 1], .3);
  soft(-22, -7, 7, 3, 20, 6, [1, 1, 1], .3);
  soft(3, -20, 11, 18, 4, 4.2, [1, .98, .95], .4);
  soft(8, 21, 8, 18, 3, 6, [.96, .98, 1], .4);
  const flag = (x, y, z, w, h) => { const m = new THREE.Mesh(pl, new THREE.MeshBasicMaterial({ color: 0x050506, side: THREE.DoubleSide })); m.position.set(x, y, z); m.scale.set(w, h, 1); m.lookAt(0, 0, 0); s.add(m); };
  flag(3, 6, 19, 6, 16); flag(-3, -9, 17, 12, 5);
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, .012, .1, 100, { size: 512 }); pm.dispose();
  s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return rt.texture;
}

const COMMON = `
varying vec3 vLP; varying vec3 vTX; varying vec3 vTY; varying vec3 vTZ;
uniform vec4 uGr; uniform vec4 uGs; 
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h11(i),h11(i+1.),f);}
float gfade(float x){return 1.-smoothstep(.35,1.1,fwidth(x));}
float groove(float c){ // 배율에 따라 굵은 결에서 고운 결로
  float a=0.; a+=(n1(c)-.5)*gfade(c); a+=(n1(c*3.7+9.)-.5)*.8*gfade(c*3.7); a+=(n1(c*13.+4.)-.5)*.6*gfade(c*13.); return a; }
`;
const MODES = { // t: 결에 수직인(반사가 번지는) 방향, c: 결 좌표, tilt: 밴드 기울기, sh: 음영
  sun: `float r=length(vLP.xy); vec2 e=vLP.xy/max(r,1e-3); t=vec2(-e.y,e.x); c=(atan(vLP.y,vLP.x)+3.1416)*uGr.y;`,
  circ: `float r=length(vLP.xy); t=vLP.xy/max(r,1e-3); c=r*uGr.y;`,
  lin: `t=vec2(-sin(uGr.z),cos(uGr.z)); c=dot(vLP.xy,t)*uGr.y;`,
  cyl: `float r=length(vLP.xy); float up=smoothstep(.75,.9,abs(dot(normal,vTZ))); t=vLP.xy/max(r,1e-3)*up; tz=1.-up; c=mix(vLP.z,r,step(.5,up))*uGr.y;`,
  snail: `float r=length(vLP.xy); vec2 e=vLP.xy/max(r,1e-3); float a=atan(vLP.y,vLP.x); float sp=r*.9+a*.0; t=normalize(e+.55*vec2(-e.y,e.x)); c=(r*1.0+a*1.2)*uGr.y*.6; tilt=t*.10*sin(a*6.+r*2.6);`,
  geneva: `vec2 ax=vec2(cos(uGr.z),sin(uGr.z)),pp=vec2(-ax.y,ax.x); float s=dot(vLP.xy,pp)/uGr.w; float f=fract(s)-.5; float w=fwidth(s);
    float q=dot(vLP.xy,ax)+f*f*uGr.w*1.1*(mod(floor(s),2.)<1.?1.:1.); t=normalize(ax+pp*f*1.6); c=q*uGr.y; tilt=pp*f*.42; sh*=1.-.45*(1.-smoothstep(0.,.03+w,.5-abs(f)));`,
  perl: `float S=uGr.w; vec2 g=vLP.xy/S; vec2 bd=vec2(1.,0.); float br=0.; vec2 b0=floor(g);
    for(int j=-1;j<=2;j++)for(int i=-1;i<=2;i++){ vec2 k=b0+vec2(float(i),float(j)); vec2 cc=k+vec2(mod(k.y,2.)*.5,0.); vec2 d=g-cc; float L=length(d); if(L<.80){bd=d;br=L;} }
    t=bd/max(br,1e-3); c=br*S*uGr.y; sh*=mix(1.,.84,smoothstep(.70,.80,br)); tilt=t*.03;`
};
/* mode: 결 종류, spread: 번짐 폭, freq: 결 밀도, ang/width: 줄무늬 방향·폭, amp: 결 세기 */
export function brushed(mat, mode, { spread = .22, freq = 30, ang = 0, width = 2, amp = .06, tone = .16, flash = null } = {}) {
  const U = { uGr: { value: new THREE.Vector4(spread, freq, ang, width) }, uGs: { value: new THREE.Vector4(amp, tone, 0, 0) } }; mat.userData.U = U;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, mat.userData.extra || {});
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP;varying vec3 vTX;varying vec3 vTY;varying vec3 vTZ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vLP=position; vTX=normalize(normalMatrix*vec3(1.,0.,0.)); vTY=normalize(normalMatrix*vec3(0.,1.,0.)); vTZ=normalize(normalMatrix*vec3(0.,0.,1.));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON + (mat.userData.pars || ''))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 t=vec2(1.,0.),tilt=vec2(0.); float c=0.,sh=1.,tz=0.; { ${MODES[mode]} }
        vec3 tv=normalize(vTX*t.x+vTY*t.y+vTZ*tz); float gv=groove(c);
        normal=normalize(normal+vTX*tilt.x+vTY*tilt.y);`)
      .replace('#include <lights_physical_fragment>', `diffuseColor.rgb*=sh*(1.+gv*uGs.y); ${mat.userData.color || ''}
        #include <lights_physical_fragment>`)
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', `vec3 iblRadiance=vec3(0.); { float W=0.;
        for(int i=-3;i<=3;i++){ float k=float(i)/3.; float w=exp(-k*k*1.6); vec3 nn=normalize(geometryNormal+tv*(k*uGr.x+gv*uGs.x)); iblRadiance+=w*getIBLRadiance(geometryViewDir,nn,material.roughness); W+=w; } iblRadiance/=W; }`));
  };
  mat.customProgramCacheKey = () => 'br-' + mode + (mat.userData.key || ''); return mat;
}

// 나선 스프링 재질. uS: (안반지름, 바깥반지름, 감긴 수, 감긴 정도), uA: (바깥각, 비틀림)
export function springMat(mat, U) {
  mat.side = THREE.DoubleSide; mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute float aU; uniform vec4 uS; uniform vec2 uA;
      vec3 spir(float u){ float a=uA.x-6.2831853*uS.z*(1.-u)+uA.y*(1.-u); float k=mix(uS.x,uS.y,pow(u,uS.w)); k-=uA.y*.16*u*(1.-u)*(uS.y-uS.x)*.55; return vec3(cos(a)*k,sin(a)*k,k); }`)
      .replace('#include <beginnormal_vertex>', `vec3 s0=spir(aU); vec2 er=normalize(s0.xy); vec3 objectNormal=vec3(er*normal.x,normal.z);`)
      .replace('#include <begin_vertex>', `vec3 transformed=vec3(s0.xy+er*position.x,position.z);`);
  };
  mat.customProgramCacheKey = () => 'spring'; return mat;
}

export function stoneMat(bg) { // 석재 바닥: 멀어지면 배경색으로 녹는다
  const m = new THREE.MeshStandardMaterial({ color: 0xcdcfd0, roughness: .8, metalness: 0 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uBg = bg;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; uniform vec3 uBg;
      float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
      float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p)*(1.-smoothstep(.4,1.2,length(fwidth(p))));p=p*2.13+7.1;a*=.52;}return s;}`)
      .replace('#include <normal_fragment_maps>', `vec2 q=vWP.xy; float s1=fb(q*.06+fb(q*.035)*1.6), s2=fb(q*3.1); float pf=length(fwidth(q*2.6)); float pit=smoothstep(.86,.93,vn(q*2.6))*smoothstep(.45,.62,s1)*(1.-smoothstep(.3,1.,pf));
        float vein=smoothstep(.02,.0,abs(fb(q*.021+3.)-.45)); diffuseColor.rgb*=.90+.17*s1+.09*(s2-.4)-.22*pit; diffuseColor.rgb+=vein*.05*vec3(1.,1.,1.);
        float hh=s2*.035-pit*.05; vec3 dx=dFdx(vWP),dy=dFdy(vWP); vec2 gH=vec2(dFdx(hh),dFdy(hh)); normal=perturbN(-vViewPosition,normal,gH);`)
      .replace('void main() {', `vec3 perturbN(vec3 sp,vec3 n,vec2 d){vec3 a=dFdx(sp),b=dFdy(sp);vec3 r1=cross(b,n),r2=cross(n,a);float det=dot(a,r1);vec3 g=sign(det)*(d.x*r1+d.y*r2);return normalize(abs(det)*n-g);}
      void main() {`)
      .replace('#include <opaque_fragment>', `float far=smoothstep(55.,190.,length(vWP.xy)); outgoingLight=mix(outgoingLight,uBg,far);
        #include <opaque_fragment>`);
  }; return m;
}
