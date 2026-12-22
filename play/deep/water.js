// 물·빛·후처리 셰이더
export const COMMON = /* glsl */`
precision highp float;
uniform float uTime,uSurf,uLamp,uSunAmt,uFogK;
uniform vec3 uTop,uMid,uBot,uLampPos,uLampDir,uSunW,uFwd;
const float AMP=.78;
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn3(p);p=p*2.03+7.1;a*=.5;}return s;}
// 파도: 방향을 황금각으로 돌려 가며 겹친 뾰족한 물결. main.js의 wave()와 같은 식이다.
float H(vec2 p,int n){
 float it=.6,fr=.62,sp=1.05,w=1.,sv=0.,sw=0.;p+=vec2(3.,11.);
 for(int i=0;i<n;i++){vec2 d=vec2(sin(it),cos(it));float x=dot(d,p)*fr+uTime*sp;float e=exp(sin(x)-1.);p-=d*e*cos(x)*w*.30;sv+=e*w;sw+=w;w*=.80;fr*=1.21;sp*=1.075;it+=2.39996;}
 return (sv/sw-.47)*AMP;}
float lensD(vec3 rd){vec3 p=cameraPosition+rd/dot(rd,uFwd);return p.y-H(p.xz,9);}
vec3 column(vec3 rd){float t=rd.y;return t>0.?mix(uMid,uTop,pow(t,.85)):mix(uMid,uBot,pow(-t,.6));}
const vec3 LAMPC=vec3(1.,.95,.84);
float lampAt(vec3 p){vec3 L=p-uLampPos;float d=length(L);float c=dot(L/d,uLampDir);
 return uLamp*(smoothstep(.885,.990,c)+.06*smoothstep(.55,1.,c))/(1.+d*d*.020);}
vec3 lampCol(vec3 p){float d=distance(p,uLampPos);return LAMPC*lampAt(p)*exp(-d*vec3(.085,.03,.026))*5.;}
vec3 fog(vec3 c,vec3 w){vec3 r=w-cameraPosition;float d=length(r),e=exp(-d*uFogK);return c*e+column(r/d)*(1.-e);}
float ext(vec3 w){return exp(-distance(w,cameraPosition)*uFogK);}
`;

export const CUT = /* glsl */`float dith(){return fract(52.9829189*fract(dot(gl_FragCoord.xy+fract(uTime*7.)*61.,vec2(.06711056,.00583715))));}
// 탐조등 빛이 물속 부유물에 흩어지는 양
vec3 vol(vec3 rd,float dm,int n){float st=dm/float(n),j=dith();vec3 a=vec3(0.);for(int i=0;i<n;i++){float t=(float(i)+j)*st+.2;vec3 p=cameraPosition+rd*t;float d=distance(p,uLampPos);a+=lampCol(p)*(.45+1.1*vn3(p*1.3+vec3(0.,uTime*.12,0.)))*exp(-t*.10)*smoothstep(0.,1.6,d);}return a*st*.0047*vec3(.55,.90,1.);}
void cutAir(vec3 w){if(uSurf>.5){vec3 r=normalize(w-cameraPosition);if(lensD(r)>0.)discard;}}
`;
export const BG_V = `varying vec3 vR;uniform mat4 uInv;void main(){vec4 q=uInv*vec4(position.xy,1.,1.);vR=q.xyz/q.w-cameraPosition;gl_Position=vec4(position.xy,1.,1.);}`;
export const BG_F = COMMON + CUT + /* glsl */`
varying vec3 vR;uniform vec3 uSun;uniform float uRays;uniform int uQ;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 sky(vec3 rd,bool full){
 float y=max(rd.y,0.),s=max(dot(rd,uSun),0.);
 vec3 c=mix(vec3(.60,.74,.79),vec3(.055,.20,.38),pow(y,.50));
 c=mix(c,vec3(1.0,.80,.56),pow(s,9.)*.50*exp(-y*2.));
 c+=vec3(1.,.72,.42)*pow(s,40.)*.35;
 if(full){
  vec2 q=rd.xz/(rd.y+.10);vec3 p=vec3(q*.55+vec2(uTime*.006,0.),uTime*.008);
  float d=fbm3(p*vec3(1.,1.6,1.)+fbm3(p*1.7)*.9),m=smoothstep(.46,.78,d)*smoothstep(.015,.16,rd.y);
  float d2=fbm3((p+vec3(uSun.xz*.12,0.))*vec3(1.,1.6,1.)+.4);
  vec3 cl=mix(vec3(.50,.58,.64),vec3(1.25,1.12,.98),clamp(.55+(d-d2)*2.2,0.,1.))+vec3(1.,.7,.4)*pow(s,8.)*.7;
  c=mix(c,cl,m*.8);
  c+=vec3(1.,.86,.62)*(smoothstep(.99955,.9999,s)*26.+pow(s,900.)*2.2)*(1.-m*.8);
 } else c+=vec3(1.,.86,.62)*pow(s,500.)*11.;
 return c;}
vec3 nrm(vec2 p,float e,int n){float a=H(p,n);return normalize(vec3(a-H(p+vec2(e,0),n),e,a-H(p+vec2(0,e),n)));}
vec3 above(vec3 o,vec3 rd){
 float hi=.42,lo=-.38,t=0.;
 if(o.y>hi&&rd.y>=0.)return sky(rd,true);
 if(o.y>hi)t=(hi-o.y)/rd.y;
 float te=rd.y<0.?(lo-o.y)/rd.y:min((hi-o.y)/max(rd.y,1e-4),60.);te=min(te,260.);bool hit=false;
 float sl=abs(rd.y)+.62*length(rd.xz);
 for(int i=0;i<52;i++){vec3 p=o+rd*t;float d=p.y-H(p.xz,11);if(d<.002+t*.0006){hit=true;break;}t+=d/sl*1.15;if(t>te)break;}
 if(!hit){if(rd.y>=-.0005)return sky(rd,true);t=min(t,te);}
 vec3 p=o+rd*t,n=nrm(p.xz,.006+t*.0022,uQ);float h=p.y;
 n=normalize(mix(n,vec3(0,1,0),clamp(sqrt(t)*.058,0.,.80)));
 float c=max(dot(-rd,n),0.),F=.02+.98*pow(1.-c,5.);
 vec3 r=reflect(rd,n);r.y=abs(r.y)+.10;vec3 R=sky(normalize(r),false);
 float back=pow(max(dot(normalize(rd.xz),normalize(uSun.xz)),0.),3.);
 vec3 body=mix(vec3(.004,.050,.066),vec3(.02,.20,.20),clamp(h*1.1+.35,0.,1.))+vec3(.05,.34,.29)*pow(clamp(h*1.7+.42,0.,1.),3.)*(.35+back)*(.4+c);
 float fo=smoothstep(.20,.34,h+vn2(p.xz*6.)*.10)*smoothstep(.35,.75,vn2(p.xz*13.+uTime*.3))*smoothstep(30.,4.,t);
 vec3 col=mix(body,R,F);col=mix(col,vec3(.80,.88,.88),fo*.55);
 return mix(sky(normalize(vec3(rd.x,.02,rd.z)),false),col,exp(-t*.0105));}
float shafts(vec3 o,vec3 rd,float j){
 float s=0.;vec2 sl=uSunW.xz/uSunW.y;const int N=11;
 for(int i=0;i<N;i++){float t=.5+(float(i)+j)*(2.3);vec3 p=o+rd*t;if(p.y>0.)break;vec2 q=p.xz-sl*p.y;
  float a=vn2(q*.62+vec2(uTime*.16,-uTime*.07)),b=vn2(q*1.7+vec2(-uTime*.13,uTime*.19)+a*2.);
  float v=smoothstep(.34,.95,a*.62+b*.52);s+=v*v*exp(-t*.085)*exp(p.y*.055);}
 return s/float(N);}
vec3 below(vec3 o,vec3 rd,float j){
 vec3 col=column(rd);
 if(cameraPosition.y>-32.&&rd.y>.012&&uSunAmt>.01){
  float t=0.;
  if(uSurf>.5){float sl=rd.y+.62*length(rd.xz);for(int i=0;i<30;i++){vec3 p=o+rd*t;float d=H(p.xz,9)-p.y;if(d<.004)break;t+=d/sl*1.1;if(t>40.)break;}}
  else{t=-o.y/rd.y;if(t<60.)for(int i=0;i<3;i++){t=(H((o+rd*t).xz,7)-o.y)/rd.y;}}
  if(t<60.){vec3 p=o+rd*t;vec3 n=nrm(p.xz,.02+t*.006,14);n=normalize(mix(n,vec3(0,1,0),clamp(t*.012,0.,.6)));
   vec3 r=refract(rd,-n,1.333);vec3 s;
   if(dot(r,r)<.01){vec3 q=reflect(rd,-n);s=column(q)*1.05+uTop*.10*pow(max(n.y,0.),8.);}
   else{float F=pow(1.-max(dot(r,n),0.),5.);vec3 sk=sky(normalize(r),cameraPosition.y>-14.);s=mix(sk*vec3(.62,.96,.98),column(reflect(rd,-n)),F);}
   col=mix(col,s,exp(-t*.105)*smoothstep(0.,.12,uSunAmt));}}
 if(uRays>.003){float ph=.30+1.9*pow(max(dot(rd,uSunW),0.),5.);col+=shafts(o,rd,j)*ph*uRays*mix(uTop,vec3(.55,.95,.90)*max(uTop.g,.02)*1.8,.55);}
 if(uLamp>.003){
  col+=vol(rd,15.,13);}
 return col;}
void main(){
 vec3 rd=normalize(vR);float j=ign(gl_FragCoord.xy+fract(uTime*7.)*61.);vec3 col;
 if(uSurf<.5){col=cameraPosition.y>0.?above(cameraPosition,rd):below(cameraPosition,rd,j);}
 else{
  float k=1./dot(rd,uFwd);vec3 o=cameraPosition+rd*k;float d=o.y-H(o.xz,9);
  if(d>0.){vec3 r=rd;r.y-=.34*exp(-d*26.);r.x+=.05*exp(-d*30.)*sin(o.x*40.);col=above(o,normalize(r));}
  else{vec3 r=rd;r.y+=.22*exp(d*24.);col=below(o,normalize(r),j);col*=1.+.35*exp(d*18.);}
  float m=d/.011;                                                    // 렌즈에 맺힌 물막
  col=mix(col,uMid*.35,exp(-m*m)*.85);col+=vec3(.75,.95,.95)*exp(-pow((d-.017)/.0042,2.))*.55;
 }
 gl_FragColor=vec4(max(col,0.),1.);}`;

export const POST_F = /* glsl */`
precision highp float;varying vec2 vUv;uniform sampler2D tDiffuse;uniform vec2 uRes;uniform float uTime,uVel,uWet,uDeep,uExp,uDark;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 aces(vec3 x){x*=.72;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec2 drops(vec2 uv,float sc,float seed){ // 떠오른 뒤 렌즈를 타고 흐르는 물방울
 vec2 a=vec2(uRes.x/uRes.y,1.);vec2 p=uv*a*sc;float col=floor(p.x);float r=h21(vec2(col,seed));p.y+=uTime*(.15+r*.5)*step(.45,r)+r*9.;vec2 i=floor(p),f=fract(p)-.5;
 float k=h21(i+seed);if(k>.55*uWet+.02)return vec2(0.);f-=(vec2(h21(i+3.),h21(i+5.))-.5)*.5;f.y*=.8;float s=.10+.24*h21(i+9.);float d=length(f);return d<s?f/s*(d/s)*uWet:vec2(0.);}
void main(){
 vec2 uv=vUv,c=uv-.5;
 if(uWet>.01){vec2 d=drops(uv,7.,1.)+drops(uv,13.,4.)*.7;uv-=d*.10;}
 float r2=dot(c,c);vec2 ca=c*r2*.010;
 vec3 col;
 if(abs(uVel)>.002){col=vec3(0.);float jv=h21(gl_FragCoord.xy+fract(uTime*5.1)*311.);for(int i=0;i<9;i++){vec2 o=vec2(0.,((float(i)+jv)/9.-.5)*uVel);col+=vec3(texture2D(tDiffuse,uv+o+ca).r,texture2D(tDiffuse,uv+o).g,texture2D(tDiffuse,uv+o-ca).b);}col/=9.;}
 else col=vec3(texture2D(tDiffuse,uv+ca).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-ca).b);
 col*=uExp;
 col*=1.-smoothstep(.10,.62,r2)*mix(.45,.85,uDeep);
 col=aces(col);
 float l=dot(col,vec3(.2126,.7152,.0722));
 col=mix(col,col*vec3(.92,1.02,1.05)+vec3(0.,.006,.010)*(1.-l),.8*(1.-uDark));
 col=mix(vec3(l),col,mix(1.06,.94,uDeep));
 col=pow(col,vec3(1./2.2));
 col=mix(col,col*col*(3.-2.*col),.22);
 float g=h21(gl_FragCoord.xy+fract(uTime*3.7)*917.)+h21(gl_FragCoord.yx*1.31+fract(uTime*2.3)*533.)-1.;
 col+=g*mix(.026,.040,uDeep)*(1.-.55*l);
 gl_FragColor=vec4(col,1.);}`;
