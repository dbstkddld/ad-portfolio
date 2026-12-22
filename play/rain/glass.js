// 비 오는 창유리: 거리 무대 → 반사 → 초점 흐림 → 유리(물방울 높이장 + 김) → 필름 현상
import { cityAtlas, riverAtlas, yardAtlas, street, alley, river, yard, Geo } from './scenes.js';
import { write } from './strokes.js';

const NOISE = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}`;
const HEAD = '#version 300 es\nprecision highp float;precision highp int;\n';
const FSQ = HEAD + `out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
const LIGHTS = `uniform vec3 uLP[10],uLC[10];uniform vec3 uAmb,uHaze;uniform float uHazeD;uniform vec3 uEye;
vec3 lit(vec3 p,vec3 n){vec3 s=uAmb*(.7+.3*n.y);for(int i=0;i<10;i++){vec3 d=uLP[i]-p;float r=dot(d,d);s+=uLC[i]*max(.12,dot(n,d)/sqrt(r+.01)*.75+.25)/(1.4+r*.55);}return s;}
vec3 hazed(vec3 c,vec3 p){float d=length(p-uEye);return mix(uHaze,c,exp(-d*uHazeD));}`;

const VS_STAGE = HEAD + `layout(location=0)in vec3 aP;layout(location=1)in vec2 aU;layout(location=2)in vec3 aN;layout(location=3)in float aI;layout(location=4)in vec4 aT;
uniform mat4 uVP;uniform float uLv[64];uniform float uMir;out vec3 W,N;out vec2 U;out vec4 T;out float E;
void main(){W=aP;N=aN;U=aU;T=aT;E=aT.w*uLv[int(aI+.5)];vec3 p=aP;if(uMir>.5)p.y=-p.y;gl_Position=uVP*vec4(p,1);}`;
const FS_STAGE = HEAD + `in vec3 W,N;in vec2 U;in vec4 T;in float E;uniform sampler2D uD,uE;uniform float uMir;out vec4 o;` + LIGHTS + `
void main(){if(uMir>.5&&W.y<0.)discard;vec4 d=texture(uD,U);vec3 e=texture(uE,U).rgb;if(max(d.a,max(e.r,e.g))<.42)discard;
vec3 a=pow(d.rgb,vec3(2.2))*T.rgb;e=pow(e,vec3(2.2))*E;o=vec4(hazed(a*lit(W,normalize(N))+e,W),1);}`;
const FS_SKY = HEAD + NOISE + `in vec2 uv;uniform vec3 uSkyT,uSkyH;uniform float uT,uHor,uFlash,uDawn;out vec4 o;
void main(){float y=(uv.y-uHor)*1.6;float c=fbm(vec2(uv.x*2.6+uT*.012,uv.y*5.-uT*.004)+3.);vec3 s=mix(uSkyH,uSkyT,smoothstep(0.,.8,y+(c-.5)*.5));s*=.72+c*.6;
s+=uDawn*(vec3(2.6,1.35,.7)*exp(-pow(length(vec2((uv.x-.52)*1.6,y-.03))*4.2,2.))+vec3(9.,6.,3.6)*smoothstep(.034,.026,length(vec2((uv.x-.54)*1.6,y-.045))));s+=uFlash*vec3(.75,.95,.95)*(.35+pow(c,2.)*2.6);o=vec4(s,1);}`;
const VS_GROUND = HEAD + `uniform mat4 uVP;uniform vec2 uExt;out vec3 W;void main(){vec2 p=vec2(gl_VertexID&1,(gl_VertexID>>1)&1);W=vec3((p.x*2.-1.)*uExt.x,0.,12.-p.y*uExt.y);gl_Position=uVP*vec4(W,1);}`;
const FS_GROUND = HEAD + NOISE + `in vec3 W;uniform sampler2D uRefl;uniform vec2 uRes;uniform float uT,uRain,uWid,uCross,uSpeed;uniform int uKind;uniform vec4 uRip[12];out vec4 o;` + LIGHTS + `
// 빗방울 하나가 만드는 동심원: 칸마다 제 박자로 태어났다가 넓어지며 사라진다
vec2 rings(vec2 p,float rate){vec2 i=floor(p),h=h22(i),d=fract(p)-.5-(h-.5)*.36;float r=length(d)+1e-4,t=uT*rate+h.x*7.,k=fract(t),on=step(h21(i+floor(t)*7.3),uRain),s=(r-k*.31)*46.;return d/r*sin(s)*exp(-s*s*.07)*(1.-k)*(1.-k)*on;}
void main(){vec3 V=uEye-W;float D=length(V);V/=D;vec2 p=W.xz,suv=gl_FragCoord.xy/uRes,n=vec2(0);float near=exp(-D*.06);
bool water=uKind==2,yd=uKind==3;float pud,rough;vec3 alb;float puddleN=fbm(p*vec2(.42,.3)+7.);
if(water){vec2 q=p+vec2(uT*uSpeed,0.);float f=1./(1.+D*.012);n+=vec2(vn(q*.5+uT*.4)-.5,vn(q*.5+9.-uT*.3)-.5)*.5*f+vec2(vn(q*2.1-uT*.7)-.5,vn(q*2.1+31.+uT*.8)-.5)*.42*f;pud=1.;rough=.55;alb=vec3(.012,.03,.032);}
else if(yd){pud=smoothstep(.5,.56,puddleN+.36*exp(-pow((W.z+2.9)*1.05,2.))+.06*exp(-pow((W.z+6.)*.5,2.)));rough=mix(.75,.02,pud);float g=fbm(p*9.);alb=mix(vec3(.17,.135,.1)*(.5+g),vec3(.03,.035,.035),pud);
 vec2 sp=vec2(W.x-1.4+sin(W.z*.6)*.5,W.z);float id=floor(sp.y/1.25);vec2 c=vec2(sp.x+(h11(id)-.5)*.5,(fract(sp.y/1.25)-.5)*1.25);float st=1.-smoothstep(.40,.45,length(c*vec2(.72,1.))+.05*vn(p*6.));if(W.z<-3.9){alb=mix(alb,vec3(.33,.34,.32)*(.6+.6*g),st);rough=mix(rough,.35,st);pud*=1.-st;}}
else{pud=smoothstep(.46,.64,puddleN+(uKind==1?.06:0.));rough=mix(.62,.05,pud);float g=vn(p*34.)*.5+vn(p*13.)*.5;alb=vec3(.05,.056,.056)*(.5+g);
 if(uKind==1){vec2 b=fract(p*vec2(1.6,1.6)+vec2(floor(p.y*1.6)*.5,0.));float j=smoothstep(.0,.05,b.x)*smoothstep(.0,.05,b.y);alb=vec3(.12,.12,.11)*(.55+g*.7)*(.45+.55*j);float dr=smoothstep(.16,.12,abs(W.x-.1));alb*=1.-.5*dr;}
 else{float ax=abs(W.x),sw=step(uWid-2.3,ax);float worn=.55+.45*vn(p*3.);alb=mix(alb,vec3(.5,.47,.4)*worn,smoothstep(.1,.06,abs(W.x))*step(fract(W.z/5.),.6)*step(W.z,-3.)*(1.-sw));
  float cz=1.-smoothstep(1.9,2.,abs(W.z-uCross));alb=mix(alb,vec3(.62,.6,.54)*worn,cz*smoothstep(.22,.27,abs(fract(W.x*.95)-.5))*(1.-sw));alb=mix(alb,vec3(.62,.6,.54)*worn,(1.-smoothstep(.14,.18,abs(W.z-uCross-3.4)))*step(0.,W.x)*(1.-sw));
  vec2 b=fract(p*2.);alb=mix(alb,vec3(.16,.16,.145)*(.5+.6*g)*(.6+.4*smoothstep(0.,.06,b.x)*smoothstep(0.,.06,b.y)),sw);alb=mix(alb,vec3(.3),smoothstep(.1,.05,abs(ax-uWid+2.3)));rough=mix(rough,.5,sw);}}
if(!water){n+=(rings(p*2.6,1.1)+rings(p*4.1+5.3,1.4)*.7)*near*(.35+.65*pud);}
for(int i=0;i<12;i++){vec4 r=uRip[i];if(r.w<=0.)continue;vec2 d=p-r.xy;float l=length(d)+1e-4,s=(l-r.z*.95)*17.;n+=d/l*sin(s)*exp(-s*s*.05)*r.w*exp(-r.z*1.5)*1.5*(.3+.7*pud);}
vec3 rf=vec3(0);float j=h21(gl_FragCoord.xy+fract(uT)*61.),sp=rough*.34*(.35+.65*exp(-D*.03));for(int i=0;i<8;i++){float k=(float(i)+j)/8.-.42;vec2 q=suv+n*vec2(.05,.085)*(water?1.5:1.)+vec2((h11(float(i)*3.1+j)-.5)*rough*.018,k*sp);rf+=min(textureLod(uRefl,clamp(q,.002,.998),rough*4.).rgb,vec3(9.));}rf/=8.;
float F=mix(water?.1:.1,1.,pow(1.-max(V.y,0.),water?3.:2.6));F*=mix(.62,1.,pud);vec3 N=normalize(vec3(n.x,1.,n.y));
vec3 c=alb*lit(W,N)*(1.-F*.6)+rf*F*(water?1.:mix(.85,1.05,pud));c+=near*uRain*pud*.05*dot(abs(n),vec2(1))*uAmb*6.;o=vec4(hazed(c,W),1);}`;
// 거리에 내리는 비: 직전 프레임의 번진 빛을 받아서만 보인다
const FS_STREAK = HEAD + NOISE + `in vec2 uv;uniform sampler2D uBlur;uniform float uT,uAsp,uRain,uWind,uFlash;uniform int uMode;out vec4 o;
float lay(vec2 p,float s,float v,float seed){p.x+=p.y*uWind;p.x*=s;float i=floor(p.x),h=h11(i*1.7+seed);p.y=p.y*(s*.045)+uT*v*(.8+.4*h)+h*17.;float c=floor(p.y),g=h21(vec2(i,c)+seed),x=fract(p.x)-.5-(g-.5)*.6,y=fract(p.y);return step(1.-uRain*.62,g)*smoothstep(.09,.0,abs(x))*smoothstep(0.,.12,y)*smoothstep(.42,.12,y);}
void main(){vec3 L=textureLod(uBlur,uv,1.).rgb*1.15+uFlash*.35;float a=0.;if(uMode==1){vec2 d=vec2((uv.x-.5)*uAsp,uv.y-.62);float r=length(d)+.02,th=atan(d.y,d.x);for(int k=0;k<3;k++){float f=float(k),s=46.+f*30.,q=th*s/6.2832,i=floor(q),h=h11(i+f*9.),z=1./r*.22+uT*(1.1+h*.6)+h*9.,g=h21(vec2(i,floor(z)+f));a+=step(1.-uRain*.6,g)*smoothstep(.16,0.,abs(fract(q)-.5)*r*2.4)*smoothstep(0.,.1,fract(z))*smoothstep(.3,.1,fract(z))*r*1.6;}}
else{vec2 p=vec2(uv.x*uAsp,uv.y);a=lay(p,26.,2.6,1.)*.75+lay(p,48.,2.9,7.)*.6+lay(p,90.,3.1,13.)*.5+lay(p,150.,2.9,29.)*.4;}
o=vec4((L+vec3(.012,.018,.018))*a*.8*uRain,0);}`;
const FS_BOKEH = HEAD + `in vec2 uv;uniform sampler2D uS;uniform vec2 uRad;out vec4 o;
void main(){vec3 s=vec3(0);float w=0.;for(int i=0;i<34;i++){float f=float(i)+.5,r=sqrt(f/34.),a=f*2.39996;vec2 d=vec2(cos(a),sin(a))*r;vec3 c=min(textureLod(uS,clamp(uv+d*uRad,.001,.999),1.).rgb,vec3(14.));float k=1.+dot(c,vec3(.3,.5,.2))*1.6+r*.35;s+=c*k;w+=k;}o=vec4(s/w,1);}`;
const FS_BLUR = HEAD + `in vec2 uv;uniform sampler2D uS;uniform vec2 uDir;out vec4 o;void main(){vec3 s=texture(uS,uv).rgb*.17;float W=.17;for(int i=1;i<9;i++){float w=.166*exp(-float(i*i)*.045);s+=(texture(uS,uv+uDir*float(i)).rgb+texture(uS,uv-uDir*float(i)).rgb)*w;W+=2.*w;}o=vec4(s/W,1);}`;
// 물방울 높이장 (움직이는 방울)
const VS_DROP = HEAD + `layout(location=0)in vec4 aA;layout(location=1)in vec4 aB;uniform float uAsp;out vec2 q;flat out vec4 A,B;void main(){vec2 c=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;A=aA;B=aB;q=c*(1.2+aA.w*2.);vec2 p=aA.xy+q*aA.z;gl_Position=vec4(p.x/uAsp*2.-1.,p.y*2.-1.,0,1);}`;
const FS_DROP = HEAD + `in vec2 q;flat in vec4 A,B;out vec4 o;void main(){vec2 d=B.xy;float s=A.w,a=dot(q,d),b=dot(q,vec2(-d.y,d.x));if(a<0.){a/=1.+1.9*s;b/=1.-.5*min(s,1.)*clamp(-a,0.,1.);}b/=1.-.1*min(s,1.);float t=atan(b,a),w=1.+(.085*sin(t*2.+B.z*6.)+.06*sin(t*3.+B.z*17.))*B.w,r=(a*a+b*b)/(w*w);if(r>1.)discard;o=vec4(A.z*(1.-r),0,0,1);}`;
// 도장: 김 닦기 / 잔방울 지우기 / 잔방울 찍기
const VS_STAMP = HEAD + `layout(location=0)in vec4 aA;uniform float uAsp;out vec2 q;flat out vec4 A;void main(){vec2 c=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;A=aA;q=c;vec2 p=aA.xy+q*aA.z;gl_Position=vec4(p.x/uAsp*2.-1.,p.y*2.-1.,0,1);}`;
const FS_STAMP = HEAD + `in vec2 q;flat in vec4 A;uniform float uBead,uAdd;out vec4 o;void main(){float r=dot(q,q);if(uBead>.5){float t=atan(q.y,q.x);r/=pow(.86+.13*sin(t*2.+A.w*40.)+.05*sin(t*3.+A.w*90.),2.);if(r>1.)discard;o=vec4(A.z*(1.-r));}else{float a=smoothstep(1.,.55,r)*A.w;o=vec4(uAdd,0,0,a);}}`;
const FS_FLAT = HEAD + `uniform vec4 uC;out vec4 o;void main(){o=uC;}`;
const FS_GLASS = HEAD + NOISE + `in vec2 uv;uniform sampler2D uScene,uMid,uBlur,uBead,uDrop,uFog,uPrev,uOver;uniform vec2 uRes,uPx;uniform float uAsp,uT,uFogK,uVeil,uExpo,uSat,uFlash,uPulse,uTr,uUmb,uUmbR,uTrain,uDark,uDawn,uRefr,uDisp;uniform int uTrK;uniform vec4 uHit[8];uniform vec3 uTint;uniform vec4 uBre;uniform float uBreK;out vec4 o;
float H(vec2 p){return textureLod(uBead,p,0.).r+textureLod(uDrop,p,0.).r;}
vec3 film(vec3 x){x=max(x,0.);x*=uExpo;vec3 c=(x*(2.35*x+.055))/(x*(2.2*x+.62)+.11);return c;}
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
vec3 look(vec2 u){vec2 P=vec2(u.x*uAsp,u.y),wob=vec2(0);
 for(int i=0;i<8;i++){vec4 h=uHit[i];if(h.w<=0.)continue;vec2 d=P-h.xy;float l=length(d)+1e-4,s=(l-h.z*.34)*62.;wob+=d/l*sin(s)*exp(-s*s*.06)*h.w*exp(-h.z*3.4)*.011;}
 float ins=1.,rim=0.,rib=0.,ribL=0.,fold=0.;vec2 uc=vec2(uAsp*.5,uUmb>1.5?.66:.57);float ur=0.;
 if(uUmb>.5){vec2 d=P-uc;float r=length(d),a=atan(d.y,d.x)+.18,k=6.28318/8.,m=abs(fract(a/k)-.5)*2.;float R=uUmbR*(1.-.15*(1.-m*m));ur=r/R;ins=1.-smoothstep(.997,1.,ur);rim=smoothstep(.955,.962,ur)*ins;float e=(1.-m)*k*.5*r;rib=(1.-smoothstep(.0035,.0055,e))*ins;ribL=(1.-smoothstep(.0,.0025,abs(e-.0018)))*ins;fold=pow(1.-m,3.)*.5+.5*vn(vec2(a*9.,r*5.));
  float t2=floor(a/k+.5)*k-.18;/*살대*/vec2 A=uc+vec2(cos(t2),sin(t2))*uUmbR*.44,C=uc+vec2(.0,-.05)*uUmbR;}
 vec2 e=uPx*1.1;float hc=H(u),hl=H(u-vec2(e.x,0)),hr=H(u+vec2(e.x,0)),hd=H(u-vec2(0,e.y)),hu=H(u+vec2(0,e.y));vec2 g=vec2((hr-hl)/(2.*e.x*uAsp),(hu-hd)/(2.*e.y));float s=length(g);if(s>2.3)g*=2.3/s;s=min(s,2.3);
 float m=smoothstep(.00025,.0011,hc)*ins,sh=smoothstep(.0,.004,H(u+vec2(-.0022/uAsp,.0042)))*ins*(1.-m);
 float fr=texture(uFog,u).r,fx=texture(uFog,u+vec2(e.x*2.,0)).r-texture(uFog,u-vec2(e.x*2.,0)).r,fy=texture(uFog,u+vec2(0,e.y*2.)).r-texture(uFog,u-vec2(0,e.y*2.)).r;
 float grain=h21(floor(gl_FragCoord.xy)),cloud=fbm(P*3.1+2.);float f=clamp(fr*uFogK*(.8+.32*cloud),0.,1.);f=max(f,uVeil*(.82+.18*cloud))*ins;vec2 bq=(P-uBre.xy)/uBre.zw;float br=uBreK*smoothstep(1.25,.55,length(bq)+(cloud-.5)*.35);
 vec2 wb=wob;vec3 clr=texture(uMid,u+wb).rgb;if(ins<1.)clr=mix(textureLod(uScene,u,.6).rgb,clr,ins);
 vec3 bl=texture(uBlur,u+wb*1.5+vec2(grain-.5,h21(gl_FragCoord.yx)-.5)*.014).rgb,av=textureLod(uBlur,u,3.).rgb;clr+=bl*.16;
 vec3 fogc=(bl*.62+av*.40+uTint)*(.86+.2*cloud)*(.965+.07*grain);fogc=mix(fogc,fogc*.72+(vec3(.055,.082,.078)+av*.45)*(1.+1.4*uDawn),br);clr*=1.-br*.42*(1.-uDawn*.3);vec3 c=mix(clr,fogc,f);
 float edge=length(vec2(fx,fy))*(1.-m)*ins;c+=edge*(bl*.9+uTint)*.55*step(0.,fy+.02);c*=1.-edge*.28;
 if(uUmb>.5){vec3 mem=c*(.9+.12*fold)+(av*.38+uTint*.7)*(.35+.4*fold)*ins;mem=mix(mem,mem*vec3(1.25,.34,.24)+vec3(.1,.012,.004)*(.6+3.*dot(av,vec3(.33))),rim*.8);c=mix(c,mem,ins);}
 c*=1.-sh*.32;
 if(m>.001){vec2 q=u-g/vec2(uAsp,1.)*uRefr*(1.+uPulse*.25*sin(hc*900.+uT*30.));q=1.-abs(1.-mod(q,2.));q=clamp(q,.004,.996);vec3 d;if(uDisp>.5){vec2 ca=g/vec2(uAsp,1.)*.012;d=vec3(textureLod(uScene,q+ca,1.).r,textureLod(uScene,q,1.).g,textureLod(uScene,q-ca,1.).b);}else d=textureLod(uScene,q,1.).rgb;
  float rimd=smoothstep(.95,2.15,s);d=d*1.35+bl*.22;d*=1.-.86*rimd;vec3 N=normalize(vec3(-g*.9,1.));float sp=pow(max(dot(N,normalize(vec3(-.42,.66,.62))),0.),70.),lo=pow(max(dot(N,normalize(vec3(.3,-.8,.5))),0.),14.);d+=sp*(av*3.5+vec3(.45,.5,.48)*(.35+uDawn))+lo*bl*.55+uFlash*.25*sp;c=mix(c,d,m*mix(1.,.72,uVeil));}
 if(uUmb>.5){vec2 d=P-uc;c=mix(c,vec3(.012,.018,.018)+bl*.1,rib*.93);c+=ribL*bl*.5;float a=atan(d.y,d.x)+.18,k=.785398,t2=(floor(a/k)+.5)*k-.18;vec2 A=uc+vec2(cos(t2),sin(t2))*uUmbR*.46;vec2 J=uc+vec2(.012,-.075)*uUmbR;float st=min(1.,(1.-smoothstep(.002,.0038,seg(P,J,A))));c=mix(c,vec3(.03,.04,.04)+bl*.12,st*.85*ins);vec2 E=vec2(uAsp*.5+.11,-.2);float sf=seg(P,uc,E),wd=mix(.007,.021,clamp((uc.y-P.y)/.9,0.,1.));float q=1.-smoothstep(wd-.0015,wd,sf);c=mix(c,mix(vec3(.05,.065,.065),vec3(.42,.46,.44)*(.12+av*1.6),smoothstep(.6,.1,abs(sf/wd-.25))),q);float hub=1.-smoothstep(.026,.028,length(P-uc));c=mix(c,vec3(.02,.028,.028)+bl*.2*smoothstep(.028,.0,length(P-uc-vec2(-.006,.008))),hub);float h2=1.-smoothstep(.019,.021,length(P-J));c=mix(c,vec3(.35,.05,.03)*(.3+av*2.),h2);}
 if(uTrain>.01){vec3 ov=texture(uOver,vec2(u.x,1.-u.y)+vec2(sin(uT*8.7)*.0006,sin(uT*9.3)*.0011)).rgb;c+=pow(ov,vec3(2.2))*uTrain*(1.-m*.8);}
 return c;}
void main(){vec2 u=uv;float t=uTr;vec3 c;vec2 P=vec2(uv.x*uAsp,uv.y);
 if(uTrK==0||t>=1.){c=film(look(u));}
 else if(uTrK==1){ // 와이퍼
  vec2 pv=vec2(uAsp*.5,-.42),d=P-pv;float a=atan(d.x,d.y),r=length(d),e=mix(-1.35,1.45,t),x=(a-e)*r;vec2 dir=vec2(cos(a),-sin(a));
  if(x>0.){float b=exp(-x*26.);vec2 q=u+dir*b*.05/vec2(uAsp,1.);c=texture(uPrev,q).rgb*(1.-.35*b)+b*.05*smoothstep(.03,.0,abs(x-.05));}else{float w=exp(x*9.);c=film(look(u-dir*w*.012*sin(r*90.+x*30.)));c*=1.-.12*w;}
  float bw=.011+.006*r;float bl=1.-smoothstep(bw,bw+.002,abs(x));c=mix(c,vec3(.012,.018,.02)+vec3(.10,.13,.13)*smoothstep(bw*.7,0.,abs(x-bw*.35)),bl);float arm=1.-smoothstep(.006,.008,abs(x+.034-r*.012));c=mix(c,vec3(.03,.045,.045),arm*step(r,1.2));}
 else if(uTrK==2){float cut=step(.09,t);c=cut>.5?film(look(u)):texture(uPrev,u).rgb;}
 else if(uTrK==3){ // 스쳐 가는 기둥
  float k=smoothstep(0.,.5,t),v=sin(t*3.1416);vec3 s=vec3(0);if(t<.5){for(int i=0;i<9;i++)s+=texture(uPrev,vec2(fract(u.x+k*k*.9+float(i)/9.*v*.22),u.y)).rgb;c=s/9.;}else{float q=(1.-t)*2.;c=film(look(vec2(u.x,u.y)));vec3 b=film(texture(uBlur,vec2(fract(u.x+q*q*.8),u.y)).rgb);c=mix(c,b,smoothstep(0.,.55,q));}
  float px=fract(u.x*1.2+t*4.2);float pil=smoothstep(.0,.1,px)*smoothstep(.46,.36,px)*smoothstep(.12,.4,t)*smoothstep(.92,.6,t);c*=1.-pil*.97;c+=vec3(.9,.8,.62)*smoothstep(.02,.0,abs(px-.72))*smoothstep(.12,.4,t)*smoothstep(.9,.6,t)*.35*smoothstep(.5,.8,u.y);}
 else if(uTrK==4){ // 웅덩이 물결
  vec2 d=P-vec2(uAsp*.5,.3);float l=length(d),R=t*t*(3.-2.*t)*(uAsp*.62+.95),x=l-R,w=exp(-x*x*190.)*(1.-t*.7);vec2 of=d/(l+1e-4)*sin(x*66.)*w*.075/vec2(uAsp,1.);vec3 a=texture(uPrev,u+of).rgb,b=x<.03?film(look(u+of)):a;c=mix(b,a,smoothstep(-.012,.012,x));c+=w*.16*max(0.,sin(x*66.+1.))*vec3(.8,.95,.92);}
 else if(uTrK==5){ // 우산이 펴진다
  c=film(look(u));vec2 d=P-vec2(uAsp*.5,uUmb>1.5?.66:.57);float a=atan(d.y,d.x)+.18,m=abs(fract(a/.785398)-.5)*2.,R=uUmbR*(1.-.15*(1.-m*m));c=mix(c,texture(uPrev,u).rgb*(1.-.5*exp(-max(0.,length(d)-R)*9.)),smoothstep(-.002,.002,length(d)-R)*(1.-smoothstep(.55,.95,t)));}
 else{ // 새벽빛이 아래에서 차오른다
  float y=u.y+(fbm(vec2(u.x*3.,uT*.1))-.5)*.35,k=smoothstep(0.,.42,t*1.75-y);vec3 a=texture(uPrev,u).rgb,b=film(look(u));float mid=k*(1.-k)*4.;c=mix(a,b,k)+mid*vec3(.34,.3,.24);}
 float L=dot(c,vec3(.25,.6,.15));c=mix(vec3(L),c,uSat);c=mix(c,c*vec3(.80,1.02,1.03),(1.-smoothstep(0.,.42,L))*.7);c=mix(c,c*vec3(1.05,1.,.93),smoothstep(.35,.95,L));
 vec2 v=uv-.5;c*=1.-dot(v,v)*.72*(1.-uDawn*.55);c*=1.-uDark;c+=uFlash*vec3(.5,.62,.62)*(uTrK==2&&t<1.?1.:.35);c+=(h21(gl_FragCoord.xy+fract(uT*7.3)*311.)-.5)*.024*(1.-L*.5);o=vec4(pow(max(c,0.),vec3(.4545)),1);}`;

/* ---------- 곡별 비와 빛 ---------- */
export const WEATHER = [
  { set: 'street', spawn: 46, rmin: .0045, rmax: .025, crit: .0135, speed: 1.05, beads: 190, fog: .92, coc: .0095, rain: 1, mode: 0, wind: .1, enter: 2, amb: [.030, .058, .062], sT: [.006, .02, .024], sH: [.05, .1, .1], haze: [.026, .055, .058], hd: .014, expo: 1.5, tint: [.018, .040, .040], sign: 1, refr: .24 },
  { set: 'alley', spawn: 17, rmin: .003, rmax: .0135, crit: .0115, speed: .55, beads: 420, fog: 1, coc: .011, rain: .42, mode: 0, wind: .03, enter: 1, amb: [.034, .058, .056], sT: [.012, .032, .034], sH: [.07, .12, .115], haze: [.045, .078, .074], hd: .024, expo: 1.4, tint: [.028, .050, .046], sign: 1, refr: .22 },
  { set: 'river', spawn: 60, rmin: .0035, rmax: .0165, crit: .006, speed: 2.1, beads: 130, fog: .8, coc: .0058, rain: .5, mode: 0, wind: 1.5, enter: 3, amb: [.03, .055, .06], sT: [.008, .024, .03], sH: [.075, .125, .12], haze: [.055, .1, .1], hd: .0016, expo: 1.45, tint: [.018, .036, .038], sign: 1, refr: .22, side: 1 },
  { set: 'yard', spawn: 2.4, rmin: .004, rmax: .017, crit: .014, speed: .6, beads: 26, fog: .4, coc: .0013, rain: .55, mode: 0, wind: .02, enter: 4, amb: [.034, .058, .058], sT: [.01, .026, .03], sH: [.05, .09, .09], haze: [.03, .056, .056], hd: .012, expo: 1.55, tint: [.018, .034, .032], sign: 1, refr: .24 },
  { set: 'umbrella', spawn: 64, rmin: .004, rmax: .0165, crit: .0105, speed: .8, beads: 300, fog: 0, coc: .0085, rain: .85, mode: 1, wind: 0, enter: 5, amb: [.04, .068, .068], sT: [.010, .026, .029], sH: [.036, .066, .066], haze: [.03, .056, .056], hd: .016, expo: 1.7, tint: [.022, .04, .038], sign: 1, refr: .22, radial: 1 },
  { set: 'street', spawn: 1.6, rmin: .006, rmax: .024, crit: .02, speed: .4, beads: 10, fog: .42, coc: .0058, rain: 0, mode: 0, wind: 0, enter: 6, amb: [.20, .27, .28], sT: [.07, .20, .25], sH: [1.05, .66, .40], haze: [.62, .44, .29], hd: .0062, expo: .98, tint: [.035, .038, .034], sign: .16, refr: .26, dawn: 1 },
];

const persp = (f, a, n, z) => { const t = 1 / Math.tan(f * Math.PI / 360), q = 1 / (n - z); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) * q, -1, 0, 0, 2 * z * n * q, 0]; };
const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
const view = (e, c) => { const f = norm(sub(c, e)), s = norm(cross(f, [0, 1, 0])), u = cross(s, f); return [s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dot(s, e), -dot(u, e), dot(f, e), 1]; };
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };

export class Glass {
  constructor(canvas, { dprMax = 1.75, still = false } = {}) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2'); if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float target');
    this.canvas = canvas; this.dprMax = dprMax; this.still = still; this.q = 1; this.time = 40; this.scene = -1; this.k = 0; this.px = this.py = this.tpx = this.tpy = 0; this.alive = 0; this.aliveT = 0; this.intensity = .55; this.veil = this.veilT = 0; this.dark = this.darkT = 0; this.focus = this.focusT = 1; this.dolly = this.dollyT = 0; this.pulse = 0; this.flash = 0; this.tr = 1; this.trK = 0; this.trDur = 1.4; this.beat = 0; this.bre = [0, 0, 1, 1]; this.breK = this.breT = 0; this.fogs = [];
    this.lv = new Float32Array(64).fill(1); this.boost = new Float32Array(64); this.drops = []; this.wipes = []; this.erase = []; this.newBeads = []; this.hits = []; this.rips = []; this.title = null; this.later = [];
    const P = (v, f) => this.prog(v, f); this.p = { stage: P(VS_STAGE, FS_STAGE), sky: P(FSQ, FS_SKY), ground: P(VS_GROUND, FS_GROUND), streak: P(FSQ, FS_STREAK), bokeh: P(FSQ, FS_BOKEH), blur: P(FSQ, FS_BLUR), drop: P(VS_DROP, FS_DROP), stamp: P(VS_STAMP, FS_STAMP), flat: P(FSQ, FS_FLAT), glass: P(FSQ, FS_GLASS) };
    this.empty = gl.createVertexArray(); this.stat = this.stageVAO(); this.dyn = this.stageVAO(); this.dg = new Geo();
    const inst = n => { const vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let i = 0; i < n; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, n * 16, i * 16); gl.vertexAttribDivisor(i, 1); } return { vao, b }; }; this.iDrop = inst(2); this.iStamp = inst(1);
    this.over = this.tex2d(null); this.sets = {}; this.atl = {}; gl.disable(gl.CULL_FACE);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; document.documentElement.classList.add('nogl'); });
    this.resize();
  }
  prog(v, f) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = [gl.getUniformLocation(p, a.name), a.type]; } return { p, u };
  }
  use(P, vals, tex = {}) {
    const gl = this.gl; gl.useProgram(P.p); let n = 0; for (const k in tex) if (P.u[k]) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, tex[k].t || tex[k]); gl.uniform1i(P.u[k][0], n++); }
    for (const k in vals) { const q = P.u[k]; if (!q) continue; const [l, t] = q, v = vals[k]; t === gl.FLOAT ? (v.length ? gl.uniform1fv(l, v) : gl.uniform1f(l, v)) : t === gl.FLOAT_VEC2 ? gl.uniform2fv(l, v) : t === gl.FLOAT_VEC3 ? gl.uniform3fv(l, v) : t === gl.FLOAT_VEC4 ? gl.uniform4fv(l, v) : t === gl.FLOAT_MAT4 ? gl.uniformMatrix4fv(l, false, v) : gl.uniform1i(l, v); }
  }
  stageVAO() { const gl = this.gl, vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); let o = 0;[3, 2, 3, 1, 4].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 52, o); o += n * 4; }); return { vao, b, n: 0 }; }
  tex2d(cv, mip) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (cv) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); return t; }
  rt(w, h, { fmt = 'RGBA16F', mip = false, depth = false } = {}) {
    const gl = this.gl, t = gl.createTexture(); w = Math.max(4, Math.round(w)); h = Math.max(4, Math.round(h)); gl.bindTexture(gl.TEXTURE_2D, t); const lv = mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1; gl.texStorage2D(gl.TEXTURE_2D, lv, gl[fmt], w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let d; if (depth) { d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); } gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f, w, h, mip, d };
  }
  resize() {
    const gl = this.gl, W = innerWidth, H = this.canvas.clientHeight || innerHeight, dpr = Math.min(devicePixelRatio || 1, this.dprMax) * this.q, w = Math.round(W * dpr), h = Math.round(H * dpr); if (this.canvas.width === w && this.canvas.height === h && this.R) return;
    const oldFog = this.R?.fog, oldBead = this.R?.bead; if (this.R) for (const k in this.R) if (k !== 'fog' && k !== 'bead') { gl.deleteTexture(this.R[k].t); gl.deleteFramebuffer(this.R[k].f); if (this.R[k].d) gl.deleteRenderbuffer(this.R[k].d); }
    const oa = this.asp; this.tr = 1; this.canvas.width = w; this.canvas.height = h; this.w = w; this.h = h; this.cssH = H; this.asp = w / h; const sw = Math.min(1360, w * .82), sh = sw / this.asp;
    this.R = { scene: this.rt(sw, sh, { mip: true, depth: true }), refl: this.rt(sw / 2, sh / 2, { mip: true, depth: true }), mid: this.rt(sw * .6, sh * .6), bA: this.rt(sw / 5, sh / 5), blur: this.rt(sw / 5, sh / 5, { mip: true }), drop: this.rt(w * .86, h * .86, { fmt: 'R16F' }), prev: this.rt(w, h, { fmt: 'RGBA8' }), bead: this.rt(w * .86, h * .86, { fmt: 'R16F' }), fog: this.rt(w * .5, h * .5, { fmt: 'R16F' }) };
    if (oldFog) { for (const [a, b] of [[oldFog, this.R.fog], [oldBead, this.R.bead]]) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, a.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b.f); gl.blitFramebuffer(0, 0, a.w, a.h, 0, 0, b.w, b.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.deleteTexture(a.t); gl.deleteFramebuffer(a.f); } } else { gl.bindFramebuffer(gl.FRAMEBUFFER, this.R.fog.f); gl.clearColor(1, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    if (Math.abs((oa || this.asp) - this.asp) > .02) { this.sets = {}; if (this.scene >= 0) this.load(this.scene); } this.overlay();
  }
  atlas(n) { if (!this.atl[n]) { const A = n === 'city' ? cityAtlas() : n === 'river' ? riverAtlas() : yardAtlas(); this.atl[n] = { t: A.t, d: this.tex2d(A.D, true), e: this.tex2d(A.E, true) }; A.D.width = A.E.width = 1; } return this.atl[n]; }
  load(i) {
    const w = WEATHER[i], key = w.set + (w.dawn ? 'D' : ''), an = w.set === 'river' ? 'river' : w.set === 'yard' ? 'yard' : 'city'; this.at = this.atlas(an);
    this.S = this.sets[key] ||= w.set === 'street' ? street(this.at, this.asp, w.dawn) : w.set === 'alley' ? alley(this.at, this.asp) : w.set === 'umbrella' ? alley(this.at, this.asp, true) : w.set === 'river' ? river(this.at, this.asp) : yard(this.at, this.asp);
    const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.stat.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.S.stat), gl.STATIC_DRAW); this.stat.n = this.S.stat.length / 13; this.scene = i; this.w0 = w;
  }
  // 전철 안쪽이 유리에 비친 모습
  overlay() {
    const c = document.createElement('canvas'), W = c.width = 1024, H = c.height = Math.round(1024 / this.asp > 1400 ? 1400 : 1024 / this.asp), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); const u = H;
    x.filter = 'blur(2px)'; const g = x.createLinearGradient(0, u * .02, 0, u * .1); g.addColorStop(0, 'rgba(235,240,225,0)'); g.addColorStop(.5, 'rgba(235,240,225,.62)'); g.addColorStop(1, 'rgba(235,240,225,0)'); x.fillStyle = g; for (let i = -1; i < 4; i++) x.fillRect(i * W / 2.6 + 20, u * .02, W / 2.6 - 34, u * .08);
    x.strokeStyle = 'rgba(200,215,205,.4)'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, u * .15); x.lineTo(W, u * .15); x.stroke(); const n = Math.max(4, Math.round(W / (u * .15))); for (let i = 0; i < n; i++) { const X = (i + .5) * W / n, s = u * .032; x.lineWidth = u * .006; x.strokeStyle = 'rgba(190,205,196,.32)'; x.beginPath(); x.moveTo(X, u * .15); x.lineTo(X + 3, u * .2); x.stroke(); x.lineWidth = u * .009; x.strokeStyle = i % 5 === 2 ? 'rgba(232,90,60,.55)' : 'rgba(240,236,220,.42)'; x.beginPath(); x.arc(X + 3, u * .2 + s, s, 0, 7); x.stroke(); }
    x.filter = 'blur(5px)'; for (let i = 0; i < 7; i++) { const X = (i + .4) * W / 6.4, k = [1, 0, 1, 1, 0, 1, 0][i]; x.fillStyle = 'rgba(120,150,140,.12)'; x.fillRect(X - u * .07, u * .72, u * .14, u * .3); if (k) { x.fillStyle = `rgba(${i % 2 ? '200,120,95' : '150,175,165'},.2)`; x.beginPath(); x.arc(X, u * .62, u * .042, 0, 7); x.fill(); x.beginPath(); x.roundRect(X - u * .075, u * .675, u * .15, u * .34, u * .05); x.fill(); } } x.filter = 'none';
    const gl = this.gl; gl.deleteTexture(this.over); this.over = this.tex2d(c);
  }

  /* 장면 전환: 지금 화면을 얼려 두고 새 장면이 그 자리를 밀어낸다 */
  go(i, instant) {
    if (i === this.scene) return; if (this.scene >= 0 && !instant && !this.still) { this.composite(this.R.prev); this.trK = WEATHER[i].enter; this.tr = 0; this.trDur = [0, 1.5, 1.0, 1.25, 2.1, 1.5, 2.6][this.trK]; if (this.trK === 2) this.flash = 1.25; } else { this.tr = 1; }
    this.load(i); const w = this.w0, gl = this.gl; this.drops.length = 0; this.wipes.length = this.erase.length = this.newBeads.length = 0; this.title = null; this.breT = this.breK = 0; this.later.length = 0; this.rips.length = 0; if (this.S.fall) this.S.fall.length = 0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.R.bead.f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, this.R.fog.f); gl.clearColor(this.trK === 1 && !instant ? .25 : w.fog, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const seed = instant || this.still ? 1 : .45; for (let n = 0; n < w.beads * 9 * seed * this.asp; n++) this.bead(Math.random() * this.asp, Math.random()); for (let n = 0; n < Math.min(260, w.spawn * 6 * seed * Math.min(1.2, this.asp)); n++) this.spawn(); if (w.dawn) for (let n = 0; n < 120 * Math.min(1.2, this.asp); n++) this.spawn(undefined, undefined, .003 + Math.random() ** 2.4 * .017); for (let n = 0; n < 40 * seed; n++) this.sim(.04);
  }
  bead(x, y, r) { this.newBeads.push(x, y, r || (.0011 + Math.random() ** 3 * .0036), Math.random()); }
  spawn(x, y, r) {
    if (this.drops.length > 420) return; const w = this.w0; if (w.radial && x === undefined) { const a = Math.random() * 6.283, l = Math.sqrt(Math.random()) * 1.02; x = this.asp * .5 + Math.cos(a) * l; y = this.uy() + Math.sin(a) * l; if (x < -.05 || x > this.asp + .05 || y < -.05 || y > 1.05) return; }
    const d = { x: x ?? Math.random() * this.asp, y: y ?? Math.random() * 1.04, r: r ?? w.rmin + (w.rmax - w.rmin) * Math.random() ** (w.set === 'river' ? 2.2 : 3.1), v: 0, dx: 0, dy: -1, s: 0, seed: Math.random(), age: 0, hold: Math.random() * .8, trail: 0, k: .75 + Math.random() * .5, wx: 0 }; this.drops.push(d); if (d.r > .009 && !this.still) for (let i = 0; i < 4; i++) { const a = Math.random() * 6.3, l = d.r * (1.2 + Math.random() * 1.6); this.bead(d.x + Math.cos(a) * l, d.y + Math.sin(a) * l, d.r * (.08 + Math.random() * .12)); } return d;
  }
  uy() { return this.asp < 1 ? .66 : .57; }
  sim(dt) {
    const w = this.w0, D = this.drops, amt = .25 + this.intensity * 1.5, live = .75 + this.alive * .45; let n = w.spawn * amt * live * Math.min(1.3, this.asp) * dt; while (n > 0) { if (Math.random() < n) this.spawn(); n--; } n = w.beads * amt * this.asp * dt; while (n > 0) { if (Math.random() < n) this.bead(Math.random() * this.asp, Math.random()); n--; }
    const C = .055, grid = new Map(), key = (x, y) => Math.floor(x / C) * 512 + Math.floor(y / C); for (const d of D) { const k = key(d.x, d.y); let c = grid.get(k); if (!c) grid.set(k, c = []); c.push(d); }
    const surge = w.side ? .72 + .28 * Math.sin(this.time * .7) + this.pulse * .5 : 1;
    for (const d of D) {
      if (d.dead) continue; d.age += dt; let gx = 0, gy = -1; if (w.side) { gx = -1; gy = -.13; } if (w.radial) { gx = d.x - this.asp * .5; gy = d.y - this.uy(); const l = Math.hypot(gx, gy) + 1e-4; gx /= l; gy /= l; d.pull = Math.min(1, l * 1.5); }
      const over = d.r / (w.crit * d.k); let tv = 0; if (d.hold > 0) d.hold -= dt * (1 + this.pulse * 4); else if (over > 1) { tv = w.speed * Math.min(1.5, .1 + (over - 1) * .75) * surge * (d.pull ?? 1); if (Math.random() < dt * 1.1) d.hold = Math.random() * .42 * (w.side ? .2 : 1); }
      d.v += (tv - d.v) * Math.min(1, dt * (tv > d.v ? 3.2 : 9)); d.wx += ((Math.random() - .5) * 1.5 - d.wx) * Math.min(1, dt * 5);
      if (d.v > .004) {
        const px = -gy, py = gx, wv = d.wx * .5 * Math.min(1, .25 / (d.v + .1)); let vx = gx + px * wv, vy = gy + py * wv; const l = Math.hypot(vx, vy); vx /= l; vy /= l; const st = d.v * dt; d.x += vx * st; d.y += vy * st; d.dx += (vx - d.dx) * .25; d.dy += (vy - d.dy) * .25; const ql = Math.hypot(d.dx, d.dy) || 1; d.dx /= ql; d.dy /= ql;
        const m = Math.ceil(st / (d.r * .3)), B = this.bre, inT = this.breT && Math.abs(d.x - B[0]) < B[2] * .9 && Math.abs(d.y - B[1]) < B[3] * .9; for (let i = 0; i < m; i++) { const k = i / m; this.wipes.push(d.x - vx * st * k, d.y - vy * st * k, d.r * (inT ? .7 : .98), inT ? .13 : w.side ? .22 : .5); this.erase.push(d.x - vx * st * k, d.y - vy * st * k, d.r * 1.08, 1); }
        d.trail -= st; if (d.trail < 0) { d.trail = d.r * (.8 + Math.random() * 2.6); const tr = d.r * (.1 + Math.random() ** 2 * .27); this.later.push({ t: .05 + d.r * 1.6 / (d.v + .05), x: d.x - vx * d.r * 1.3 + (Math.random() - .5) * d.r * .5, y: d.y - vy * d.r * 1.3, r: tr, bead: 1 }); d.r = Math.cbrt(Math.max(1e-9, d.r ** 3 - tr ** 3 * 1.1)); if (d.r < w.crit * d.k * .98) d.hold = .3 + Math.random() * 1.6; }
        const gX = Math.floor(d.x / C), gY = Math.floor(d.y / C); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const c = grid.get((gX + a) * 512 + gY + b); if (c) for (const o of c) { if (o === d || o.dead) continue; const L = Math.hypot(o.x - d.x, o.y - d.y); if (L < (o.r + d.r) * .82) { const M = d.r ** 3 + o.r ** 3; if (o.r > d.r) { d.x += (o.x - d.x) * .5; d.y += (o.y - d.y) * .5; } d.r = Math.min(w.rmax * 1.35, Math.cbrt(M)); o.dead = 1; d.hold = Math.min(d.hold, 0); d.wob = 1; } } }
      } else d.r -= dt * .00011 * (w.dawn ? .2 : 1);
      d.s += (Math.min(1.5, d.v * (w.side ? 1.7 : 1.5)) - d.s) * Math.min(1, dt * 7); if (d.wob) d.wob *= Math.exp(-dt * 6); if (d.x < -.1 || d.x > this.asp + .1 || d.y < -.09 || d.y > 1.12 || d.r < .0018) d.dead = 1; if (w.radial && Math.hypot(d.x - this.asp * .5, d.y - this.uy()) > this.umbR() * 1.0) d.dead = 1;
    }
    for (let i = this.later.length - 1; i >= 0; i--) { const q = this.later[i]; if ((q.t -= dt) < 0) { q.bead ? this.bead(q.x, q.y, q.r) : Object.assign(this.spawn(q.x, q.y, q.r) || {}, { hold: q.hold || 0 }); this.later.splice(i, 1); } } this.drops = D.filter(d => !d.dead);
  }
  umbR() { return this.asp < 1 ? .5 * this.asp * 1.62 : .74; }

  /* 손가락과 글씨 */
  wipe(x0, y0, x1, y1, r = .03) { const H = this.cssH, a = [x0 / H, 1 - y0 / H], b = [x1 / H, 1 - y1 / H], L = Math.hypot(a[0] - b[0], a[1] - b[1]), n = Math.max(1, Math.ceil(L / (r * .3))); for (let i = 1; i <= n; i++) { const k = i / n, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k; this.wipes.push(x, y, r, .9); this.erase.push(x, y, r * .92, 1); } for (const d of this.drops) if (Math.hypot(d.x - b[0], d.y - b[1]) < r + d.r) { d.dead = 1; } this.drops = this.drops.filter(d => !d.dead); if (Math.random() < L * 5) this.later.push({ t: .9 + Math.random() * 2, x: b[0] + (Math.random() - .5) * r, y: b[1] - r * .9, r: .008 + Math.random() * .008, hold: .5 }); }
  writeOn(text, box, o = {}) { const H = this.cssH, { pts, em } = write(text, box, o); const xs = pts.map(p => p.x / H), ys = pts.map(p => 1 - p.y / H), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); this.bre = [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 + em / H * .42, (y1 - y0) / 2 + em / H * .36]; this.breT = o.breath ?? 1; this.title = { p: pts.map(p => ({ x: p.x / H, y: 1 - p.y / H, end: p.end, pen: p.pen })), r: em / H * (o.weight || .088), i: 0, t: -(o.delay || 0), hold: 0, speed: o.speed || Math.max(150, pts.length / 3.2), keep: o.keep !== false, hr: 0 }; if (this.still) { this.stepTitle(99); } }
  release() { if (this.title) this.title.keep = false; this.breT = 0; }
  stepTitle(dt) {
    const T = this.title; if (!T) return; T.t += dt; if (T.t < 0) return; const w = this.w0; let to = Math.min(T.p.length, Math.floor(T.t * T.speed)); const stamp = (p, a, k = 1) => { this.wipes.push(p.x, p.y, T.r * k, a); };
    for (; T.i < to; T.i++) { const p = T.p[T.i], k = .92 + .16 * Math.sin(T.i * .11); stamp(p, .95, k); this.erase.push(p.x, p.y, T.r * .95, 1); if (Math.random() < .12) { const s = Math.random() > .5 ? 1 : -1; this.bead(p.x + s * T.r * 1.02, p.y - Math.random() * T.r * .5, .0014 + Math.random() * .0022); } if (p.end && Math.random() < .62 && !w.radial) this.later.push({ t: .8 + Math.random() * 2.6, x: p.x + (Math.random() - .5) * T.r, y: p.y - T.r * .8, r: Math.max(w.crit * 1.12, .0125) + Math.random() * .004, hold: .2 }); }
    if (T.keep && !this.still) { const B = this.bre; for (let q = 0; q < 7; q++) this.fogs.push(B[0] + (Math.random() * 2 - 1) * B[2], B[1] + (Math.random() * 2 - 1) * B[3], T.r * 3.2, Math.min(.4, dt * 1.5)); }
    if (T.keep && T.i) { const n = Math.min(T.i, Math.ceil(T.p.length * Math.min(1, dt * 2.4))); for (let q = 0; q < n; q++) { const j = (T.hr = (T.hr + 1) % T.i), p = T.p[j]; stamp(p, .7, .95 + .1 * Math.sin(j * .11)); this.erase.push(p.x, p.y, T.r * .9, .8); } }
  }
  get titleDone() { return !this.title || this.title.i >= this.title.p.length; }

  /* 음악에서 오는 신호 */
  hit(x, y, a) { if (this.hits.length > 7) this.hits.shift(); this.hits.push([x, y, 0, a]); }
  ripple(x, z, a) { if (this.rips.length > 11) this.rips.shift(); this.rips.push([x, z, 0, a]); }
  note(m, v) {
    const x = Math.max(.05, Math.min(.95, (m - 46) / 46 + (Math.random() - .5) * .06)) * this.asp, y = .5 + Math.random() * .4, n = Math.max(1, this.S.ids - 1), id = 1 + Math.abs(m * 5) % n; this.boost[id] = Math.min(2.6, this.boost[id] + .7 + v * 2.2); this.hit(x, y, .3 + v * 1.1); if (!this.w0.dawn || Math.random() < .3) this.spawn(x, y, Math.min(this.w0.rmax, .007 + v * .012)); if (this.w0.set === 'yard') { this.boost[1] = Math.min(.5, this.boost[1] + v * .3); if (m >= 58) this.ripple((Math.random() - .5) * 5, -4 - Math.random() * 4, .3 + v * .5); } else if (this.w0.set !== 'river') this.ripple((Math.random() - .5) * this.S.W * 1.3, -2 - Math.random() * 14, .25 + v * .7);
  }
  drip(x, v) { if (this.S.drop) this.S.drop(x % 9, .5 + v * 1.6); else { const X = (.08 + x / 9 * .84) * this.asp; this.spawn(X, .6 + Math.random() * .3, .008 + v * .02); this.hit(X, .7, v * 2); } }
  kick(v) { this.pulse = Math.min(1, this.pulse + v * .8); for (let i = 0; i < 4; i++) this.ripple((Math.random() - .5) * 8, -3 - Math.random() * 9, v * .5); for (const d of this.drops) if (d.r > this.w0.crit * .8 && Math.random() < .25 * v) d.hold = 0; }
  thunder(v) { this.flash = Math.max(this.flash, v); this.later2 = .13; }

  frame(dt) {
    if (this.lost || this.scene < 0) return; dt = Math.min(dt, .25); this.time += dt * (this.still ? 0 : 1); const w = this.w0, e = (r) => 1 - Math.exp(-dt * r); this.alive += (this.aliveT - this.alive) * e(1.3); this.veil += (this.veilT - this.veil) * e(2.6); this.dark += (this.darkT - this.dark) * e(3); this.focus += (this.focusT - this.focus) * e(1.6); this.dolly += (this.dollyT - this.dolly) * e(2.4); this.px += (this.tpx - this.px) * e(2.2); this.py += (this.tpy - this.py) * e(2.2);
    this.breK += (this.breT - this.breK) * e(this.still ? 99 : 1.5); this.pulse *= Math.exp(-dt * 5.5); this.flash *= Math.exp(-dt * 5); if (this.later2 > 0 && (this.later2 -= dt) <= 0) { this.flash = Math.max(this.flash, .9); } if (this.tr < 1) this.tr = Math.min(1, this.tr + Math.min(dt, .09) / this.trDur);
    for (const h of this.hits) h[2] += dt; for (const h of this.rips) h[2] += dt; this.hits = this.hits.filter(h => h[2] < 1.4); this.rips = this.rips.filter(h => h[2] < 3);
    for (let i = 0; i < 58; i++) { this.boost[i] *= Math.exp(-dt * 3.4); const fl = i % 11 === 5 ? (Math.sin(this.time * 31 + i) * Math.sin(this.time * 7.3 + i) > .72 ? .25 : 1) : .96 + .04 * Math.sin(this.time * 2 + i * 1.7); this.lv[i] = w.sign * (i ? (.62 + .3 * this.alive) * fl + this.boost[i] * .8 : .8 + this.alive * .2 + this.pulse * .3); } this.lv[59] = 10; this.lv[58] = w.dawn ? .1 : 1 + this.pulse * .5;
    if (!this.still) { const n = Math.min(5, Math.max(1, Math.round(dt / .025))); for (let i = 0; i < n; i++) this.sim(Math.min(dt / n, .05)); if (this.w0.set === 'yard' && Math.random() < dt * (1.6 + this.intensity * 3)) this.S.drop(Math.floor(Math.random() * 9), .35); }
    this.stepTitle(this.still ? 0 : dt); this.glassState(dt); this.stage(dt); this.composite(null);
  }
  draw(target, clear) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null); gl.viewport(0, 0, target ? target.w : this.w, target ? target.h : this.h); if (clear) { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); } }
  fsq() { const gl = this.gl; gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  mip(r) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, r.t); gl.generateMipmap(gl.TEXTURE_2D); }
  stamps(arr, bead) { if (!arr.length) return; const gl = this.gl; gl.bindVertexArray(this.iStamp.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.iStamp.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STREAM_DRAW); this.use(this.p.stamp, { uAsp: this.asp, uBead: bead ? 1 : 0, uAdd: this.stampMode || 0 }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, arr.length / 4); }
  glassState(dt) {
    const gl = this.gl, w = this.w0; gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    this.draw(this.R.fog); if (!this.still) { gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); this.use(this.p.flat, { uC: [Math.max(w.fog, this.veilT > .4 ? 1 : 0), 0, 0, 1 - Math.exp(-dt / 15)] }); this.fsq(); } this.stampMode = 1; this.stamps(this.fogs, false); this.stampMode = 0; this.fogs.length = 0; gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); this.stamps(this.wipes, false);
    this.draw(this.R.bead); if (!this.still) { this.use(this.p.flat, { uC: [0, 0, 0, 1 - Math.exp(-dt / 11)] }); this.fsq(); } this.stamps(this.erase, false); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); this.stamps(this.newBeads, true); this.wipes.length = this.erase.length = this.newBeads.length = 0;
    this.draw(this.R.drop, true); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE); const D = this.drops, a = new Float32Array(D.length * 8); D.forEach((d, i) => { const g = Math.min(1, .35 + d.age * 9), ov = 1 + (d.age < .5 ? Math.sin(d.age * 26) * .22 * Math.exp(-d.age * 8) : 0) + (d.wob ? Math.sin(d.age * 34) * .1 * d.wob : 0); a.set([d.x, d.y, d.r * g * ov, d.s, d.dx, d.dy, d.seed, 1 - Math.min(.7, d.s)], i * 8); });
    if (D.length) { gl.bindVertexArray(this.iDrop.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.iDrop.b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STREAM_DRAW); this.use(this.p.drop, { uAsp: this.asp }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, D.length); } gl.disable(gl.BLEND);
  }
  stage(dt) {
    const gl = this.gl, w = this.w0, S = this.S, R = this.R, c = S.cam(this.time, this.px, this.py, this.dolly), P = persp(c.fov, this.asp, .2, 900), VP = mul(P, view(c.eye, c.at)); this.dg.a.length = 0; S.dyn(this.dg, this.time, this.lv, this.pulse, dt, (x, z, v) => { this.ripple(x, z, v); });
    gl.bindBuffer(gl.ARRAY_BUFFER, this.dyn.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.dg.a), gl.STREAM_DRAW); this.dyn.n = this.dg.a.length / 13;
    const Ls = S.lights.slice().sort((a, b) => Math.abs(b.p[2] - c.eye[2] + 12) < Math.abs(a.p[2] - c.eye[2] + 12) ? 1 : -1).slice(0, 10), lp = new Float32Array(30), lc = new Float32Array(30); Ls.forEach((l, i) => { lp.set(l.p, i * 3); lc.set(l.c.map(v => v * l.k * (w.dawn ? .1 : 1) * this.lv[l.id]), i * 3); });
    const fl = this.flash, com = { uVP: VP, uLv: this.lv, uLP: lp, uLC: lc, uAmb: w.amb.map((v, i) => v + fl * [.35, .46, .46][i]), uHaze: w.haze.map((v, i) => v + fl * [.12, .16, .16][i]), uHazeD: w.hd, uEye: c.eye }, hor = .5 + Math.tan(-Math.atan2(c.at[1] - c.eye[1], Math.hypot(c.at[2] - c.eye[2], c.at[0] - c.eye[0]))) / Math.tan(c.fov * Math.PI / 360) / 2;
    const world = (m) => { this.use(this.p.stage, { ...com, uMir: m }, { uD: this.at.d, uE: this.at.e }); for (const v of [this.stat, this.dyn]) if (v.n) { gl.bindVertexArray(v.vao); gl.drawArrays(gl.TRIANGLES, 0, v.n); } }, sky = (flip) => { gl.disable(gl.DEPTH_TEST); this.use(this.p.sky, { uSkyT: w.sT, uSkyH: w.sH, uT: this.time, uHor: w.radial ? -.7 : hor, uFlash: fl, uDawn: w.dawn ? 1 : 0 }); this.fsq(); gl.enable(gl.DEPTH_TEST); };
    if (!w.radial) { this.draw(R.refl, true); // 거꾸로 세운 하늘
      gl.disable(gl.DEPTH_TEST); this.use(this.p.sky, { uSkyT: w.sH.map((v, i) => v * .35 + w.sT[i] * .65), uSkyH: w.sH, uT: this.time, uHor: -.2, uFlash: fl, uDawn: w.dawn ? .8 : 0 }); this.fsq(); gl.enable(gl.DEPTH_TEST); world(1); this.mip(R.refl); }
    this.draw(R.scene, true); sky(); world(0); const rip = new Float32Array(48); this.rips.forEach((r, i) => rip.set(r, i * 4));
    if (!w.radial) { this.use(this.p.ground, { ...com, uExt: S.ground === 2 ? [900, 800] : [80, 135], uRes: [R.scene.w, R.scene.h], uT: this.time, uRain: w.rain * (.45 + this.intensity), uWid: S.W, uCross: S.cross, uSpeed: 24, uKind: S.ground, uRip: rip }, { uRefl: R.refl }); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.disable(gl.DEPTH_TEST); if (w.rain) { gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE); this.use(this.p.streak, { uT: this.time, uAsp: this.asp, uRain: Math.min(1, w.rain * (.35 + this.intensity * 1.2)), uWind: w.wind, uFlash: fl, uMode: w.mode }, { uBlur: R.blur }); this.fsq(); gl.disable(gl.BLEND); } this.mip(R.scene);
    const rad = w.coc * (this.focus * (1 - .25 * this.alive)); this.draw(R.mid); this.use(this.p.bokeh, { uRad: [rad / this.asp, rad] }, { uS: R.scene }); this.fsq();
    this.draw(R.blur); this.use(this.p.bokeh, { uRad: [.03 / this.asp, .03] }, { uS: R.scene }); this.fsq(); for (let k = 0; k < 2; k++) { const s = k ? .0075 : .004; this.draw(R.bA); this.use(this.p.blur, { uDir: [s / this.asp, 0] }, { uS: R.blur }); this.fsq(); this.draw(R.blur); this.use(this.p.blur, { uDir: [0, s] }, { uS: R.bA }); this.fsq(); } this.mip(R.blur);
  }
  composite(target) {
    const gl = this.gl, w = this.w0, R = this.R; gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); this.draw(target); const hits = new Float32Array(32); this.hits.forEach((h, i) => hits.set(h, i * 4)); const op = this.trK === 5 && this.tr < 1 ? (t => { t = Math.min(1, t * 1.7); return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2); })(this.tr) : 1;
    this.use(this.p.glass, { uRes: [this.w, this.h], uPx: [1 / this.w, 1 / this.h], uAsp: this.asp, uT: this.time, uFogK: .93 - .13 * this.alive, uVeil: this.veil, uExpo: w.expo * (.86 + .34 * this.alive) * (1 + this.pulse * .1), uSat: (.8 + .38 * this.alive) * (w.radial ? .86 : 1), uFlash: this.flash, uPulse: this.pulse, uTr: this.tr, uTrK: this.tr < 1 ? this.trK : 0, uUmb: w.radial ? (this.asp < 1 ? 2 : 1) : 0, uUmbR: this.umbR() * op, uTrain: w.set === 'river' ? .3 : 0, uDark: this.dark, uDawn: w.dawn ? 1 : 0, uRefr: w.refr, uDisp: this.q > .7 ? 1 : 0, uHit: hits, uTint: w.tint, uBre: this.bre, uBreK: this.breK },
      { uScene: R.scene, uMid: R.mid, uBlur: R.blur, uBead: R.bead, uDrop: R.drop, uFog: R.fog, uPrev: target ? R.bA : R.prev, uOver: this.over }); this.fsq();
  }
}
