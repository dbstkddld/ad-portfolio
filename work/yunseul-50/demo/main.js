{
const $=(q,e=document)=>e.querySelector(q),$$=(q,e=document)=>[...e.querySelectorAll(q)],H=document.documentElement;
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=t=>t*t*(3-2*t);
H.classList.add('js');
const cv=$('#c'),g=cv.getContext('2d',{alpha:false}),film=$('#film');
const BG='#060606';let W=0,Hh=0,D=1,P=false,set=null;
const pad=(n,k)=>String(n).padStart(k,'0');
/* 프레임 묶음: 가로 화면용 l, 세로 화면용 p. i는 불이 켜지는 도입부 */
const mk=(dir,n,k,have)=>({n,have:have||Array.from({length:n},(_,i)=>i),im:Array(n).fill(null),src:i=>`${dir}/${pad(i,k)}.webp`});
const SETS={L:{seq:mk('l',151,3,TRACK.have.l),intro:mk('li',TRACK.have.li,3),tr:TRACK.L},P:{seq:mk('p',111,3,TRACK.have.p),intro:mk('pi',TRACK.have.pi,3),tr:TRACK.P}};
const load=(s,i)=>s.im[i]?s.im[i].pr:(()=>{const m=new Image();m.pr=new Promise(r=>{m.onload=()=>{m.ok=1;r()};m.onerror=()=>r()});m.decoding='async';m.src=s.src(i);s.im[i]=m;return m.pr})();
const nearI=(s,i)=>{for(let d=0;d<s.n;d++){const a=s.im[i-d],b=s.im[i+d];if(a&&a.ok)return i-d;if(b&&b.ok)return i+d}return -1},near=(s,i)=>s.im[nearI(s,i)];
/* 스크롤 위치 → 필름 위치 */
const MAP=[[0,0],[.045,.012],[.225,.335],[.375,.40],[.455,.52],[.515,.545],[.575,.635],[.63,.66],[.685,.735],[.738,.76],[.83,.90],[.90,1],[1,1]];
const film_t=s=>{let i=0;while(i<MAP.length-2&&s>MAP[i+1][0])i++;const[a,b]=[MAP[i],MAP[i+1]],k=cl((s-a[0])/(b[0]-a[0]));return mix(a[1],b[1],k)};
const sea=document.createElement('video');Object.assign(sea,{muted:true,loop:true,playsInline:true,preload:'auto'});sea.setAttribute('playsinline','');const poster=new Image();poster.src='v/sea.jpg';
const play=()=>sea.play().catch(()=>{});
const cover=(iw,ih,z=1)=>{const k=Math.max(W/iw,Hh/ih)*z,w=iw*k,h=ih*k;return[(W-w)/2,(Hh-h)/2,w,h]};
/* 렌즈 프레임: 화면 비율이 다르면 조금만 자르고 남는 곳은 배경으로 잇는다 */
const place=(iw,ih,t,z=1)=>{const a=W/iw,b=Hh/ih,k=Math.min(Math.max(a,b),Math.min(a,b)*1.14)*z,w=iw*k,h=ih*k,fx=P||w<W?.5:mix(.9,.5,ss(cl(t/.2)));return[(W-w)*fx,(Hh-h)/2,w,h]};
const edge=(x0,y0,x1,y1,rx,ry,rw,rh)=>{const q=g.createLinearGradient(x0,y0,x1,y1);q.addColorStop(0,BG);q.addColorStop(1,BG+'00');g.fillStyle=q;g.fillRect(rx,ry,rw,rh)};
const water=(c,x,y,w,h)=>{const v=sea.readyState>=2?sea:poster.complete&&poster.naturalWidth?poster:null;if(v)c.drawImage(v,x,y,w,h)};
let pos=0,tgt=0,intro=0,ready=false,dirty=true,last=0,vis=true;
function size(){const r=film.querySelector('.stage').getBoundingClientRect();W=r.width;Hh=RM?innerHeight:r.height;D=Math.min(devicePixelRatio||1,W<860?2:1.75);cv.width=Math.round(W*D);cv.height=Math.round(Hh*D);
 const p=W/Hh<.95;if(!set||p!==P){P=p;set=SETS[P?'P':'L'];if(ready)stream()}dirty=true}
function draw(){
 const s=pos,q=set.seq;g.setTransform(D,0,0,D,0,0);
 const t=film_t(s),f=t*(q.n-1),i=nearI(q,Math.round(f)),fi=intro*(set.intro.n-1),z=cl((s-.90)/.055),im=intro<1?near(set.intro,Math.floor(fi)):q.im[i];
 if(!im)return;
 const zz=1+ss(z)*ss(z)*3.4,[x,y,w,h]=place(im.naturalWidth,im.naturalHeight,intro<1?0:t,zz);
 const a=intro<1?null:set.tr.aper[i],R=a?a[2]*w:0,far=Math.hypot(W,Hh)/2;
 if(z>0&&R>far){g.globalAlpha=1;water(g,...cover(1600,900,1.04));return}
 if(x>0||y>0){g.fillStyle=BG;g.fillRect(0,0,W,Hh)}g.drawImage(im,x,y,w,h);
 if(intro<1){const b=set.intro.im[Math.floor(fi)+1];if(b&&b.ok){g.globalAlpha=fi%1;g.drawImage(b,x,y,w,h);g.globalAlpha=1}}
 if(y>.5){const b=h*.16;edge(0,y,0,y+b,0,y-1,W,b+1);edge(0,y+h,0,y+h-b,0,y+h-b,W,b+1)}if(x>.5){const b=w*.16;edge(x,0,x+b,0,x-1,0,b+1,Hh);edge(x+w,0,x+w-b,0,x+w-b,0,b+1,Hh)}
 if(a){const cx=x+a[0]*w,cy=y+a[1]*h;g.save();g.beginPath();g.arc(cx,cy,R*1.03,0,7);g.clip();
  /* 조리개 안쪽만 바다를 겹친다. 곱하기라서 날개와 반사는 그대로 남는다 */
  g.globalCompositeOperation='multiply';g.globalAlpha=cl((t-.84)/.05);const k=mix(Math.max(R*2.3/900,.34*Hh/900),Math.max(W/1600,Hh/900)*1.04,cl(z*1.4));water(g,cx-800*k,cy-450*k,1600*k,900*k);g.restore()}
}
/* 부품 이름표 */
const PART=[['hood','전면 링','필터 지름 95mm'],['L1','1군 렌즈','빛이 처음 닿는 면'],['helix','황동 헬리코이드','포커스를 미는 나사'],['irisring','조리개 링','클릭 없이 매끄럽게'],['barrel','리어 배럴','알루미늄 절삭'],['mount','PL 마운트','스테인리스']],lab=$('#labels');
lab.innerHTML=PART.map((p,i)=>`<div style="--i:${i}"><b>${p[1]}</b><span>${p[2]}</span></div>`).join('');const LE=[...lab.children];
function labels(){const q=set.seq,im=near(q,0);if(!im)return;const f=film_t(pos)*(q.n-1),i=Math.floor(f),T=set.tr.proj,a=T[i],b=T[i+1]||a;if(!a)return;const[x,y,w,h]=place(im.naturalWidth,im.naturalHeight,.4),k=f-i;
 PART.forEach((p,j)=>{const n=TRACK.names.indexOf(p[0]),px=x+mix(a[n][0],b[n][0],k)*w,py=y+mix(a[n][1],b[n][1],k)*h,e=LE[j];
  if(P){const lx=Math.min(W-90,x+.80*w+22);e.style.setProperty('--w',Math.max(12,lx-(x+.76*w)-6)+'px');e.style.transform=`translate3d(${lx}px,${py-10}px,0)`}
  else{const ly=Math.min(Hh-96,y+.80*h);e.style.setProperty('--h',Math.max(20,ly-(y+.70*h)-12)+'px');e.style.transform=`translate3d(${cl(px,16,W-168)}px,${ly}px,0)`}})}
const ov=$$('[data-s]').map(e=>({e,r:e.dataset.s.split(',').map(Number),on:null}));
const nav=$('#nav');let ly=0;
function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000||.016);last=now;if(document.hidden)return;
 lenis&&lenis.raf(now);
 if(ready&&intro<1){intro=Math.min(1,intro+dt/2.3);dirty=true}
 const d=tgt-pos;if(Math.abs(d)>1e-5){pos+=d*(1-Math.exp(-dt*11));if(Math.abs(d)<2e-5)pos=tgt;dirty=true}
 const inSea=pos>.79&&vis;if(inSea&&sea.paused&&sea.src)play();if(!inSea&&!sea.paused&&!irisVis)sea.pause();
 if(vis&&(dirty||inSea)){draw();if(pos>.2&&pos<.42)labels();dirty=false}
 for(const o of ov){const on=ready&&(o.r[0]===0?intro>.55:true)&&pos>=o.r[0]&&pos<o.r[1];if(on!==o.on){o.on=on;o.e.classList.toggle('on',on)}}
 irisLoop(dt);reel()}
function read(){const r=film.offsetHeight-Hh;tgt=cl(scrollY/r);const y=scrollY;nav.classList.toggle('up',y>ly&&y>300);ly=y}
/* 조리개 */
const ic=$('#iris'),ig=ic.getContext('2d'),S=mk('s/i',18,2),ts=$('#ts'),tv=$('#tv'),ST=[1.5,2,2.8,4,5.6,8,11,16,22],small=document.createElement('canvas'),sg=small.getContext('2d');let iv=0,it=0,irisVis=false,touched=false,demo=-1;
$('#ticks').innerHTML=Array.from({length:25},(_,i)=>`<i class="${i%3?'':'b'}" style="left:calc(22px + ${i/24}*(100% - 44px))"></i>`).join('');
ts.addEventListener('input',()=>{touched=true;it=+ts.value});
function stop(v){const x=v*8,i=Math.round(x);return'T'+ST[i]}
function irisDraw(){const im=near(S,Math.round(iv*17));if(!im)return;ig.globalCompositeOperation='source-over';ig.filter='none';ig.drawImage(im,0,0,960,960);const a=TRACK.S[Math.round(iv*17)];ig.save();ig.beginPath();ig.arc(480,480,a[2]*960*1.05,0,7);ig.clip();
 const n=Math.round(mix(26,560,Math.pow(iv,.8)));small.width=n;small.height=Math.round(n*9/16);water(sg,0,0,small.width,small.height);ig.globalCompositeOperation='multiply';ig.imageSmoothingQuality='high';const h=520;ig.drawImage(small,480-h*8/9,480-h/2,h*16/9,h);ig.restore()}
function irisLoop(dt){if(!irisVis)return;if(!touched&&demo>=0&&!RM){demo+=dt;const k=demo<.7?0:demo<2.9?ss((demo-.7)/2.2)*.8:demo<3.5?.8:demo<5?mix(.8,.25,ss((demo-3.5)/1.5)):.25;it=k;ts.value=k}
 iv+=(it-iv)*(1-Math.exp(-dt*12));irisDraw();const x=stop(iv);if(tv.textContent!==x){tv.textContent=x;ts.setAttribute('aria-valuetext',x)}}
/* 예시 영상 */
const RE=$$('#reel article').map(e=>({e,v:$('video',e)}));
function reel(){if(RM)return;for(const o of RE){if(!o.vis)continue;const r=o.e.getBoundingClientRect();o.v.style.setProperty('--z',(1.02+.16*cl(r.top/Hh)).toFixed(4))}}
const io=new IntersectionObserver(es=>es.forEach(e=>{const o=RE.find(o=>o.e===e.target);if(o){o.vis=e.isIntersecting;o.vis&&!RM?o.v.play().catch(()=>{}):o.v.pause()}
 else if(e.target===film){vis=e.isIntersecting;dirty=true}else{irisVis=e.isIntersecting;if(irisVis){for(let i=0;i<18;i++)load(S,i);if(!sea.src)sea.src='v/sea.mp4';if(!RM)play();if(demo<0)demo=0}}}),{threshold:0,rootMargin:'0px'});
RE.forEach(o=>io.observe(o.e));io.observe(film);io.observe(ic);
/* 렌즈 세 자루 */
$$('.fam article').forEach(a=>{const f=()=>{$$('.fam article').forEach(b=>b.classList.toggle('on',a===b))};a.addEventListener('pointerenter',f);a.addEventListener('click',f)});
$('#f').addEventListener('submit',e=>{e.preventDefault();$('#msg').textContent='데모 사이트라 예약은 접수되지 않았습니다.'});
/* 불러오기: 도입부 먼저, 나머지는 성긴 간격부터 촘촘하게 */
async function stream(){const q=set.seq,seen=new Set(),o=[];for(const st of[16,8,4,2,1])for(const i of q.have)if(i%st===0&&!seen.has(i)){seen.add(i);o.push(i)}let k=0;const run=async()=>{while(k<o.length){await load(q,o[k++]);dirty=true}};await Promise.all(Array.from({length:6},run))}
let lenis=null;
async function boot(){size();const I=set.intro,q=set.seq;if(RM||scrollY>200){intro=1;await load(q,0);await load(q,Math.round(film_t(cl(scrollY/(film.offsetHeight-Hh)))*(q.n-1)))}
 else{let n=0;const el=$('#pct');await Promise.race([Promise.all(Array.from({length:I.n},(_,i)=>load(I,i).then(()=>{el.textContent=Math.round(++n/I.n*100)}))),new Promise(r=>setTimeout(r,9000))])}
 $('#load').classList.add('off');ready=true;read();pos=tgt;
 if(!RM&&window.Lenis&&matchMedia('(pointer:fine)').matches)lenis=new Lenis({lerp:.11,anchors:{offset:0}});
 requestAnimationFrame(loop);await stream();if(!sea.src){sea.src='v/sea.mp4';sea.load()}}
addEventListener('scroll',read,{passive:true});let rw=innerWidth;addEventListener('resize',()=>{if(matchMedia('(pointer:coarse)').matches&&innerWidth===rw)return;rw=innerWidth;size();read()});
document.fonts&&document.fonts.ready.then(()=>dirty=true);boot();
}
