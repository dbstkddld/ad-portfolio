// 후처리: MSAA 장면 → 반해상도 AO → 착란원 기반 DOF → 블룸 → 톤매핑. 풀스크린 삼각형만 쓴다.
import * as THREE from 'three';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEP = `uniform sampler2D tD; uniform vec2 uNF; uniform vec4 uProj; // proj: 1/P00, 1/P11, P20, P21
float lin(vec2 u){float d=texture2D(tD,u).r;return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
vec3 vpos(vec2 u){float z=lin(u);vec2 n=u*2.-1.;return vec3((n.x+uProj.z)*uProj.x*z,(n.y+uProj.w)*uProj.y*z,-z);}`;
export class Post {
  constructor(renderer) {
    this.r = renderer; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad = new THREE.Mesh(g); this.quad.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.Camera();
    const T = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    this.main = T({ samples: 4, depthBuffer: true }); this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.ao = T(); this.ao2 = T(); this.pre = T(); this.dof = T(); this.dof2 = T(); this.b = [T(), T(), T(), T(), T(), T()];
    const M = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    const D = { tD: { value: this.main.depthTexture }, uNF: { value: new THREE.Vector2() }, uProj: { value: new THREE.Vector4() } }; this.D = D;
    const F = { uFoc: { value: new THREE.Vector4(50, 1, 12, 0) } }; this.F = F; // 초점거리, 세기, 최대반경(px), -
    this.mAO = M(`varying vec2 v;${DEP} uniform vec2 px; uniform float R;
      float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      void main(){ vec3 p=vpos(v); vec3 a=vpos(v+vec2(px.x,0.))-p,a2=p-vpos(v-vec2(px.x,0.)),b=vpos(v+vec2(0.,px.y))-p,b2=p-vpos(v-vec2(0.,px.y));
        vec3 n=normalize(cross(abs(a.z)<abs(a2.z)?a:a2,abs(b.z)<abs(b2.z)?b:b2)); float ph=ign(gl_FragCoord.xy)*6.2832,o=0.; vec2 s=vec2(.5/uProj.x,.5/uProj.y)*R/-p.z; s=min(s,vec2(.09));
        for(int i=0;i<14;i++){ float f=(float(i)+.5)/14.; float an=ph+float(i)*2.39996; vec3 q=vpos(v+vec2(cos(an),sin(an))*s*sqrt(f)*sqrt(f))-p; float d2=dot(q,q); o+=max(0.,dot(q,n)-.03*R*.2-.0006*-p.z)/(d2+.02*R)*smoothstep(R*2.2,R*.6,sqrt(d2)); }
        gl_FragColor=vec4(exp(-o*R*.21),-p.z,0.,1.); }`, { ...D, px: { value: new THREE.Vector2() }, R: { value: 1.6 } });
    this.mAB = M(`varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){vec2 c=texture2D(t,v).rg;float s=0.,w=0.;for(int j=-2;j<=1;j++)for(int i=-2;i<=1;i++){vec2 q=texture2D(t,v+(vec2(float(i),float(j))+.5)*px).rg;float k=step(abs(q.y-c.y),c.y*.012)+.001;s+=q.x*k;w+=k;}gl_FragColor=vec4(s/w,c.y,0.,1.);}`, { t: { value: this.ao.texture }, px: { value: new THREE.Vector2() } });
    const COC = `uniform vec4 uFoc; float coc(float z){return clamp((z-uFoc.x)/z*uFoc.y,-1.,1.);}`;
    this.mPre = M(`varying vec2 v;uniform sampler2D t,tA;${DEP}${COC}void main(){vec3 c=min(texture2D(t,v).rgb,vec3(14.));gl_FragColor=vec4(c*texture2D(tA,v).r,coc(lin(v)));}`, { ...D, ...F, t: { value: this.main.texture }, tA: { value: this.ao2.texture } });
    this.mDof = M(`varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform vec4 uFoc;void main(){vec4 c=texture2D(t,v);float cr=abs(c.a);vec3 s=c.rgb;float w=1.,fg=0.;
        for(int i=1;i<=42;i++){float r=sqrt(float(i)/42.);float a=float(i)*2.39996;vec4 q=texture2D(t,v+vec2(cos(a),sin(a))*r*uFoc.z*px);float qr=q.a>c.a?min(abs(q.a),cr*1.6):abs(q.a);float k=smoothstep(r-.12,r+.06,qr);k*=1.+.12*min(dot(q.rgb,vec3(.33)),6.);s+=q.rgb*k;w+=k;fg+=step(q.a,-.05)*smoothstep(r-.1,r,abs(q.a));}
        gl_FragColor=vec4(s/w,clamp(max(smoothstep(.05,.22,cr),fg/16.),0.,1.));}`, { ...F, t: { value: this.pre.texture }, px: { value: new THREE.Vector2() } });
    this.mSm = M(`varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){vec4 c=texture2D(t,v);vec4 s=c*2.;float w=2.;for(int i=0;i<8;i++){float a=float(i)*.7854;vec4 q=texture2D(t,v+vec2(cos(a),sin(a))*px*(mod(float(i),2.)<1.?1.5:2.6));s+=q;w+=1.;}gl_FragColor=mix(c,s/w,smoothstep(.0,.5,c.a));}`, { t: { value: this.dof.texture }, px: { value: new THREE.Vector2() } });
    this.mBr = M(`varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){vec3 s=vec3(0.);for(int j=0;j<2;j++)for(int i=0;i<2;i++){vec3 c=min(texture2D(t,v+(vec2(float(i),float(j))*2.-1.)*px).rgb,vec3(14.));float l=max(c.r,max(c.g,c.b));s+=c*max(0.,l-2.1)/max(l,1e-3);}gl_FragColor=vec4(s*.25,1.);}`, { t: { value: this.pre.texture }, px: { value: new THREE.Vector2() } });
    this.mBl = M(`varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){vec3 s=texture2D(t,v).rgb*.227;s+=(texture2D(t,v+px*1.385).rgb+texture2D(t,v-px*1.385).rgb)*.316;s+=(texture2D(t,v+px*3.23).rgb+texture2D(t,v-px*3.23).rgb)*.0703;gl_FragColor=vec4(s,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.mOut = M(`varying vec2 v;uniform sampler2D t,tA,tF,b0,b1,b2;uniform float uB,uT,uV;uniform vec4 uVe;uniform vec3 uVc;uniform vec2 rs;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec3 c=texture2D(t,v).rgb*texture2D(tA,v).r;vec4 f=texture2D(tF,v);c=mix(c,f.rgb,f.a);
        c+=uB*(texture2D(b0,v).rgb*.5+texture2D(b1,v).rgb*.6+texture2D(b2,v).rgb*.8);
        vec2 q=(v-.5)*vec2(rs.x/rs.y,1.);c*=1.-uV*smoothstep(.35,1.25,length(q));
        float k=uVe.z<.5?(uVe.y>0.?1.-smoothstep(uVe.w*.55,uVe.w,v.x):smoothstep(1.-uVe.w,1.-uVe.w*.55,v.x)):1.-smoothstep(uVe.w*.62,uVe.w,v.y);c=mix(c,uVc,k*uVe.x);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(h(gl_FragCoord.xy+uT)-.5)*.014;}`, { t: { value: this.main.texture }, tA: { value: this.ao2.texture }, tF: { value: this.dof2.texture }, b0: { value: this.b[0].texture }, b1: { value: this.b[2].texture }, b2: { value: this.b[4].texture }, uB: { value: .2 }, uT: { value: 0 }, uV: { value: .2 }, uVe: { value: new THREE.Vector4(0, 1, 0, .5) }, uVc: { value: new THREE.Color(.62, .63, .635) }, rs: { value: new THREE.Vector2(1, 1) } });
  }
  size(w, h) {
    this.w = w; this.h = h; const s = (t, k) => t.setSize(Math.max(2, Math.ceil(w / k)), Math.max(2, Math.ceil(h / k)));
    this.main.setSize(w, h); [this.ao, this.ao2, this.pre, this.dof, this.dof2].forEach(t => s(t, 2)); s(this.b[0], 4); s(this.b[1], 4); s(this.b[2], 8); s(this.b[3], 8); s(this.b[4], 16); s(this.b[5], 16);
    const p = new THREE.Vector2(2 / w, 2 / h);[this.mAO, this.mAB, this.mDof, this.mSm, this.mBr].forEach(m => m.uniforms.px.value.copy(p)); this.mOut.uniforms.rs.value.set(w, h);
  }
  pass(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.scene, this.cam); }
  render(scene, cam, { focus, amp, time, veil }) {
    this.mOut.uniforms.uVe.value.set(...veil);
    const e = cam.projectionMatrix.elements; this.D.uNF.value.set(cam.near, cam.far); this.D.uProj.value.set(1 / e[0], 1 / e[5], e[8], e[9]);
    this.F.uFoc.value.set(focus, amp, Math.min(this.w, this.h * 1.6) * .011, 0); this.mOut.uniforms.uT.value = time % 7;
    this.r.setRenderTarget(this.main); this.r.render(scene, cam);
    this.pass(this.mAO, this.ao); this.pass(this.mAB, this.ao2); this.pass(this.mPre, this.pre); this.pass(this.mDof, this.dof); this.pass(this.mSm, this.dof2); this.pass(this.mBr, this.b[0]);
    for (let i = 0; i < 3; i++) {
      const A = this.b[i * 2], B = this.b[i * 2 + 1], u = this.mBl.uniforms;
      if (i) { u.t.value = this.b[i * 2 - 2].texture; u.px.value.set(1 / A.width, 0); this.pass(this.mBl, A); }
      u.t.value = A.texture; u.px.value.set(1 / A.width, 0); this.pass(this.mBl, B); u.t.value = B.texture; u.px.value.set(0, 1 / A.height); this.pass(this.mBl, A);
    }
    this.pass(this.mOut, null);
  }
}
