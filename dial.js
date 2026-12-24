"use strict";
const $=(q,r=document)=>r.querySelector(q),app=$("#app"),cv=$("#dial"),cx=cv.getContext("2d"),word=$("#word");
const CALM=matchMedia("(prefers-reduced-motion:reduce)").matches;

/* ---------- the dial: one brushstroke that carries through every screen ---------- */
const A0=Math.PI*.75,SP=Math.PI*1.5,TAU=Math.PI*2;
const D={x:0,y:0,r:0,head:0,lit:0,warn:0,band:0,gap:0,a:1,breath:0,hot:0},T={head:0,lit:0,warn:0,band:0,gap:0,a:1};
let mode="open",W=0,H=0,last=0,openAt=0,openT=0,calm=0,opened=false,bandsFn=()=>[],mark=null,inner=null,sweep=-1,track=0,pulses=[],ink=0,inkTo=0;
const ease=t=>t<.5?8*t**4:1-(-2*t+2)**4/2,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),rgba=(c,a)=>`rgba(${c.map(Math.round)},${a})`;
const IVO=[238,239,234],GOLD=[231,196,138];
function fit(){const d=Math.min(3,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0)}
function place(snap){const el=$(".dial",app);if(!el)return;const b=el.getBoundingClientRect(),r=Math.min(b.width/2-30,(b.height-30)/1.76,142);const t={x:b.left+b.width/2,y:b.top+20+r+Math.max(0,(b.height-30-r*1.76)/2),r};if(snap)Object.assign(D,t);Object.assign(T,t);const c=$(".center",el);if(c){c.style.inset="auto 0 auto 0";c.style.top=t.y-b.top-r*.72+"px";c.style.height=r*1.44+"px"}const g=$(".gap",el);if(g)g.style.top=t.y-b.top+r*.79+"px";const p=$(".press",el);if(p)Object.assign(p.style,{left:t.x-b.left+r*.8+"px",top:t.y-b.top+r*.82+"px",width:r*.46+"px"})}
function arc(f0,f1,r,w,col,cap="butt"){if(f1<=f0||r<=0)return;cx.beginPath();cx.arc(D.x,D.y,r,A0+SP*f0,A0+SP*f1);cx.lineWidth=w;cx.lineCap=cap;cx.strokeStyle=col;cx.stroke()}
function glow(x,y,r,col,a){const g=cx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(col,a));g.addColorStop(1,rgba(col,0));cx.fillStyle=g;cx.fillRect(x-r,y-r,2*r,2*r)}

/* The stroke itself is painted once per colour at full size, then uncovered as far as it needs to be:
   74 bristles that load up at the start and run dry towards the end */
const INK={},BR=142,BM=26,BS=(BR+BM)*2;
function rnd(s){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function stroke(col){const id=col.join();if(INK[id])return INK[id];const q=Math.min(3,devicePixelRatio||1),c=document.createElement("canvas");c.width=c.height=BS*q;const g=c.getContext("2d");g.scale(q,q);g.translate(BS/2,BS/2);g.lineCap="butt";g.strokeStyle=rgba(col,1);
 const R=rnd(11),N=74,ST=260,h=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)},vn=x=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return h(i)+(h(i+1)-h(i))*u};
 const wide=s=>(s<.035?.62+.38*Math.sqrt(s/.035):1)*(1.08-.42*s+.22*(vn(s*6+3)-.5))*18,mid=s=>(vn(s*4+40)-.5)*4.5;
 for(let j=0;j<N;j++){const o=(j+.5)/N-.5+(R()-.5)*.012,e=Math.abs(o)*2,ph=R()*900,clump=vn(j*.23+5),load=1.2-.3*e*R()-.42*clump-.1*R(),a=.45+.55*R(),lag=R()*.006*(1+e);
  let on=false;g.globalAlpha=a*.8;g.lineWidth=.12+R()*R()*.95;g.beginPath();
  for(let k=0;k<=ST;k++){const s=k/ST,dry=load-.72*s**1.5+(vn(j*.31+s*11)-.5)*.75*(.2+s)+(vn(ph*2+s*70)-.5)*.22*(.2+s);if(s<lag||dry<.42){on=false;continue}const r=BR+mid(s)+o*wide(s)+(vn(ph*3+s*9)-.5)*.7,t=A0+SP*s,x=Math.cos(t)*r,y=Math.sin(t)*r;on?g.lineTo(x,y):g.moveTo(x,y);on=true}g.stroke()}
 /* the wet body of the stroke, strongest where the brush first lands */
 g.globalAlpha=1;const c0=g.createConicGradient(A0,0,0);for(let k=0;k<=10;k++)c0.addColorStop(k/10*.75,rgba(col,.62*(1-k/10)**1.5));c0.addColorStop(1,rgba(col,0));g.fillStyle=c0;g.beginPath();
 for(const d of[.45,-.45])for(let k=0;k<=ST;k++){const s=(d>0?k:ST-k)/ST,t=A0+SP*s,r=BR+mid(s)+d*wide(s);g.lineTo(Math.cos(t)*r,Math.sin(t)*r)}g.fill();
 return INK[id]=c}
const JAG=Array.from({length:13},(_,i)=>(Math.sin(i*12.9898)*43758.5453%1)*.5);
/* a window onto a stroke from f0 to f1, its ends torn like bristles leaving paper, except the stroke's own start and finish */
function wedge(g,x,y,n,e,f0,f1,tear=.035){g.beginPath();const lead=f1>=1?.12:0,tail=f0<=0?.12:0;
 const edge=(f,rev)=>{for(let i=0;i<=12;i++){const k=rev?12-i:i,R=n+(e-n)*k/12,t=A0+SP*f+(f<=0?-.12:f>=1?.12:JAG[k]*tear);g.lineTo(x+Math.cos(t)*R,y+Math.sin(t)*R)}};
 edge(f0,false);g.arc(x,y,e,A0+SP*f0-tail,A0+SP*f1+lead);edge(f1,true);g.arc(x,y,n,A0+SP*f1+lead,A0+SP*f0-tail,true);g.clip()}
function paintOn(g,x,y,f0,f1,r,a,warm=0){if(f1-f0<.002||a<=0||r<=0)return;const z=r/BR,G=g.globalAlpha,w=BS*z;g.save();wedge(g,x,y,r-BM*z,r+BM*z,f0,f1);
 const put=(c,k)=>{if(k<.01)return;g.globalAlpha=G*a*k;g.drawImage(stroke(c),x-w/2,y-w/2,w,w)};put(IVO,1-warm);put(GOLD,warm);g.restore()}
const paint=(f0,f1,r,a,warm)=>paintOn(cx,D.x,D.y,f0,f1,r,a,warm);

/* ---------- the opening: just under five seconds ----------
   The brush touches down with a ripple, sweeps slowly round and runs dry, flicking ink as it goes.
   The name opens out letter by letter inside it, the whole thing takes one breath, then it becomes the dial. */
const swoosh=new Image(),halo=new Image();swoosh.src="img/swoosh.webp";halo.src="img/swoosh-glow.webp"; /* its circle is 370 across the middle of a 1080 square, a little below centre */
const LAND=.2,GO=.6,LIFT=3,NAME=2.2,BREATH=3.35,END=4.75,HUB={x:0,y:0,r:0},smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const headAt=t=>t<GO?0:.02+.98*smooth((t-GO)/(LIFT-GO)); /* how far round the brush has got */
/* the leading edge: forty bristles across the brush, some trailing behind */
const LAG=Array.from({length:40},(_,i)=>{const n=x=>{const v=Math.sin(x*78.233)*43758.5453;return v-Math.floor(v)};return .55*n(i>>1)+.45*n(i+60)});
function uncover(r,f,t){const toe=A0+.02,z=r*.19*(1-(1-clamp((t-LAND)/.42))**3);cx.beginPath();cx.moveTo(HUB.x+Math.cos(toe)*r+z,HUB.y+Math.sin(toe)*r);cx.arc(HUB.x+Math.cos(toe)*r,HUB.y+Math.sin(toe)*r,z,0,TAU);
 if(f>0)LAG.forEach((l,i)=>{const n=i?r*(.84+i*.008):0,e=i<39?r*(.84+(i+1)*.008)+.4:r*1.75,a=A0+SP*(f-l*.075*Math.min(1,f*6)*(1-f*f)),b=A0-.04;if(a<=b)return;cx.moveTo(HUB.x+Math.cos(b)*n,HUB.y+Math.sin(b)*n);cx.arc(HUB.x,HUB.y,e,b,a);cx.arc(HUB.x,HUB.y,n,a,b,true);cx.closePath()});cx.clip()}
/* flecks of ink: when each leaves the brush, where from, and where it settles */
const FLECKS=(()=>{const R=rnd(29),o=[];for(let i=0;i<46;i++){const toe=i<9,f=toe?0:i<18?.86+.14*R():.12+.74*R(),side=R()<.68?1:-1,far=.15+.05*R()+R()**2.4*.26;let at=LAND+.1+R()*.06;if(!toe){at=GO;while(headAt(at)<f)at+=.01}
  const a0=A0+SP*f,a1=toe?a0+(R()-.62)*.62:a0+(.04+.2*R())*(i<18?1.5:1),r1=1+(side<0?-Math.min(far,.23):far);o.push({at,x0:Math.cos(a0),y0:Math.sin(a0),x1:Math.cos(a1)*r1,y1:Math.sin(a1)*r1,z:.5+R()**3.4*3,a:.55+.45*R(),d:.45+.35*R(),k:1+R()*.7,w:R()*3})}return o})();
function inked(t,a){if(a<.01||!t||!swoosh.naturalWidth)return;if(mode==="open"||!CALM)HUB.x=D.x,HUB.y=D.y,HUB.r=D.r;
 const f=headAt(t),r=HUB.r,z=r/370,w=1080*z,br=t>BREATH?Math.sin(Math.PI*clamp((t-BREATH)/(END-BREATH+.15))):0,put=c=>cx.drawImage(c,HUB.x-540*z,HUB.y-560*z,w,w);
 glow(HUB.x,HUB.y,r*(1.75+.25*br),[54,122,94],a*(.26*smooth(t/2.4)+.16*br));
 cx.save();if(!CALM){const k=1+.04*br,q=-.16*(1-smooth(t/(LIFT+.3)));cx.translate(HUB.x,HUB.y);cx.rotate(q);cx.scale(k,k);cx.translate(-HUB.x,-HUB.y)}
 const tx=HUB.x+Math.cos(A0)*r,ty=HUB.y+Math.sin(A0)*r;
 if(!CALM)for(const d of[0,.16]){const q=(t-LAND-d)/1.3;if(q>0&&q<1){cx.beginPath();cx.arc(tx,ty,r*(.1+.62*(1-(1-q)**3)),0,TAU);cx.lineWidth=1.6*(1-q)+.3;cx.strokeStyle=rgba(IVO,a*(d?.16:.34)*(1-q)**1.5);cx.stroke()}}
 cx.save();if(f<1)uncover(r,f,t);if(halo.naturalWidth){cx.globalAlpha=a*(.22+.26*br);put(halo)}cx.globalAlpha=a;put(swoosh);cx.restore();
 cx.fillStyle=rgba(IVO,1);for(const p of FLECKS){const q=clamp((t-p.at)/p.d);if(q<=0)continue;const e=CALM?1:1-(1-q)**3,s=p.z*r/150*(CALM?1:.35+.65*e);cx.globalAlpha=a*p.a*Math.min(1,q*(CALM?1:4));cx.beginPath();cx.ellipse(HUB.x+r*(p.x0+(p.x1-p.x0)*e),HUB.y+r*(p.y0+(p.y1-p.y0)*e),s*p.k,s,p.w,0,TAU);cx.fill()}
 cx.restore()}

function draw(now){
 const dt=Math.min(.05,(now-last)/1000||.016);last=now;const k=1-Math.exp(-dt*7),k2=1-Math.exp(-dt*(mode==="session"?14:6));
 if(mode==="open"&&ready(now))opening(openT+=dt);
 else if(mode!=="open")ink*=Math.exp(-dt*(CALM?9:6));
 for(const p of["x","y","r","warn","band","gap","a"])D[p]+=(T[p]-D[p])*(CALM?1:k);
 if(mode!=="open"){D.head+=(T.head-D.head)*(CALM?1:k2);D.lit+=(T.lit-D.lit)*(CALM?1:k2)}
 cx.clearRect(0,0,W,H);if(D.r<4)return requestAnimationFrame(draw);
 inked(inkTo,ink);cx.globalAlpha=1;
 const on=IVO,hi=mix(IVO,GOLD,D.warn),r=D.r;cx.globalAlpha=D.a;
 if(D.breath>0)glow(D.x,D.y,r*(1.02+.3*D.breath),IVO,.02+.07*D.breath);
 if(track)paint(0,1,r,.13);
 for(const b of bandsFn()){const g=b.gap?D.gap*3/r/SP:0;paint(b.f0+(b.gap?g:0),b.f1-g,r,b.a*D.band,D.warn)}
 if(sweep>=0&&sweep<=1){const a=A0+SP*sweep;glow(D.x+Math.cos(a)*r,D.y+Math.sin(a)*r,46,IVO,.55*Math.sin(Math.PI*sweep))}
 pulses=pulses.filter(p=>now-p.t<p.d);for(const p of pulses){const q=clamp((now-p.t)/p.d),o=1-(1-q)**3;arc(0,1,r+8+o*46,1+5*(1-q),rgba(p.c,.7*(1-q)))}
 if(inner&&inner.length>1)for(const s of inner)s.f0+=(s.t0-s.f0)*(CALM?1:k),s.f1+=(s.t1-s.f1)*(CALM?1:k),arc(s.f0+.004,s.f1-.004,r-15,2.4,rgba(on,s.done?.95:.24)),s.p>0&&!s.done&&arc(s.f0+.004,s.f0+.004+(s.f1-s.f0-.008)*s.p,r-15,2.4,rgba(on,.95));
 if(mark!=null){const a=A0+SP*mark;cx.beginPath();cx.arc(D.x+Math.cos(a)*(r-17),D.y+Math.sin(a)*(r-17),3.4,0,TAU);cx.fillStyle="#d2543f";cx.fill()}
 if(D.hot>.02){const a=A0+SP*D.head;glow(D.x+Math.cos(a)*r,D.y+Math.sin(a)*r,24,hi,.18*D.hot)}
 cx.globalAlpha=1;requestAnimationFrame(draw)}
/* The intro runs on frames actually shown, not on the clock, so a slow start can't eat the beginning of it.
   It waits for the page to be on screen, the swoosh to be loaded and drawing to be steady, for up to a second or so. */
function ready(now){if(openT)return true;if(document.hidden||W<50){openAt=now;return false}calm=now-(ready.was||now)<40?calm+1:0;ready.was=now;const t=now-openAt;return t>350&&calm>5&&swoosh.complete||t>1800}
/* where the intro sits; worked out again if the screen changes size while it plays, as an iPhone does on launch */
function spot(){const t={x:W/2,y:H*.45,r:Math.min(150,W*.36)};Object.assign(T,t);Object.assign(D,t);word.style.top=t.y+"px"}
function opening(t){ink=1;inkTo=t;if(t>NAME)word.classList.add("in");if(t>END)reveal()}
/* a tap skips straight here, so whatever hasn't been painted yet is finished off first */
function reveal(){if(opened)return;opened=true;inkTo=Math.max(inkTo,LIFT+.6);D.head=D.lit=0;word.classList.add("out");land();shown()}
function playOpening(){clearInterval(timer);opened=false;app.innerHTML='<div style="flex:1"></div>';app.className="";mode="open";track=0;pulses=[];mark=inner=null;sweep=-1;openT=calm=ink=inkTo=0;ready.was=0;Object.assign(T,{warn:0,a:1,band:0});spot();Object.assign(D,T,{head:0,lit:0,hot:0,breath:0});bandsFn=()=>[];
 word.className="";void word.offsetWidth;openAt=performance.now()}
