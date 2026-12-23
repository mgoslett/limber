"use strict";
const $=(q,r=document)=>r.querySelector(q),app=$("#app"),cv=$("#dial"),cx=cv.getContext("2d"),word=$("#word");
const CALM=matchMedia("(prefers-reduced-motion:reduce)").matches;

/* ---------- the dial: one drawing that carries through every screen ---------- */
const A0=Math.PI*.75,SP=Math.PI*1.5,TAU=Math.PI*2;
const D={x:0,y:0,r:0,head:0,lit:0,warn:0,band:0,gap:0,a:1,breath:0},T={head:0,lit:0,warn:0,band:0,gap:0,a:1};
let mode="open",W=0,H=0,last=0,openAt=0,opened=false,bandsFn=()=>[],mark=null,inner=null,sweep=-1,track=0,pulses=[];
const ease=t=>t<.5?8*t**4:1-(-2*t+2)**4/2,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),rgba=(c,a)=>`rgba(${c.map(Math.round)},${a})`;
const IVO=[238,239,234],GOLD=[231,196,138];
function fit(){const d=Math.min(3,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0)}
function place(snap){const el=$(".dial",app);if(!el)return;const b=el.getBoundingClientRect(),r=Math.min(b.width/2-30,(b.height-30)/1.76,142);const t={x:b.left+b.width/2,y:b.top+20+r+Math.max(0,(b.height-30-r*1.76)/2),r};if(snap)Object.assign(D,t);Object.assign(T,t);const c=$(".center",el);if(c){c.style.inset="auto 0 auto 0";c.style.top=t.y-b.top-r*.72+"px";c.style.height=r*1.44+"px"}}
function arc(f0,f1,r,w,col,cap="butt"){if(f1<=f0||r<=0)return;cx.beginPath();cx.arc(D.x,D.y,r,A0+SP*f0,A0+SP*f1);cx.lineWidth=w;cx.lineCap=cap;cx.strokeStyle=col;cx.stroke()}
function ray(f,r0,r1,w,col){const a=A0+SP*f,c=Math.cos(a),s=Math.sin(a);cx.beginPath();cx.moveTo(D.x+c*r0,D.y+s*r0);cx.lineTo(D.x+c*r1,D.y+s*r1);cx.lineWidth=w;cx.lineCap="round";cx.strokeStyle=col;cx.stroke()}
function glow(x,y,r,col,a){const g=cx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(col,a));g.addColorStop(1,rgba(col,0));cx.fillStyle=g;cx.fillRect(x-r,y-r,2*r,2*r)}
function draw(now){
 const dt=Math.min(.05,(now-last)/1000||.016);last=now;const k=1-Math.exp(-dt*7),k2=1-Math.exp(-dt*(mode==="session"?14:6));
 if(mode==="open")opening((now-openAt)/1000);
 for(const p of["x","y","r","warn","band","gap","a"])D[p]+=(T[p]-D[p])*(CALM?1:k);
 if(mode!=="open"){D.head+=(T.head-D.head)*(CALM?1:k2);D.lit+=(T.lit-D.lit)*(CALM?1:k2)}
 cx.clearRect(0,0,W,H);if(D.r<4)return requestAnimationFrame(draw);
 const on=IVO,hi=mix(IVO,GOLD,D.warn),r=D.r,wide=10+4*D.warn;cx.globalAlpha=D.a;
 if(D.breath>0)glow(D.x,D.y,r*(1.02+.3*D.breath),IVO,.02+.07*D.breath);
 if(track)arc(0,1,r,10,rgba(on,.09),"round");
 for(const b of bandsFn()){const g=b.gap?D.gap*3/r/SP:0;arc(b.f0+g,Math.min(b.f1-g,D.bandTo??1),r,b.w||wide,rgba(hi,b.a*D.band),b.cap)}
 if(sweep>=0&&sweep<=1){const a=A0+SP*sweep;glow(D.x+Math.cos(a)*r,D.y+Math.sin(a)*r,46,IVO,.55*Math.sin(Math.PI*sweep))}
 pulses=pulses.filter(p=>now-p.t<p.d);for(const p of pulses){const q=clamp((now-p.t)/p.d),o=1-(1-q)**3;arc(0,1,r+8+o*46,1+5*(1-q),rgba(p.c,.7*(1-q)))}
 if(inner)for(const s of inner)s.f0+=(s.t0-s.f0)*(CALM?1:k),s.f1+=(s.t1-s.f1)*(CALM?1:k),arc(s.f0+.004,s.f1-.004,r-13,2.6,rgba(on,s.done?.95:.24)),s.p>0&&!s.done&&arc(s.f0+.004,s.f0+.004+(s.f1-s.f0-.008)*s.p,r-13,2.6,rgba(on,.95));
 if(mark!=null)ray(mark,r-9,r+9,2.4,rgba([220,205,188],1));
 if(D.hot>.02){const a=A0+SP*D.head,R0=D.handIn??r-9;glow(D.x+Math.cos(a)*r,D.y+Math.sin(a)*r,34,hi,.5*D.hot);ray(D.head,R0,r+(mode==="open"?22:9),2.4,rgba(hi,D.hot))}
 cx.globalAlpha=1;requestAnimationFrame(draw)}
D.hot=0;
/* A limb lies still, then opens through its range. The track it leaves becomes today's session. */
function opening(t){
 if(CALM)t=t<.9?2.05:9;
 const grow=clamp(t/.45),sw=ease(clamp((t-.4)/1.5));D.hot=clamp(t*4)*(1-clamp((t-2.15)/.5));D.head=D.lit=sw;D.bandTo=sw;D.band=T.band=1;D.gap=T.gap=0;
 const g=1-(1-grow)**4;D.handIn=(D.r-9)*(sw>0?ease(clamp((t-.4)/.9)):0);D.limb=g;if(t<.45)D.handIn=(D.r+22)*(1-g);
 if(t>.95)word.classList.add("in");sweep=t>1.9?(t-1.9)/.7:-1;if(t>2.75)reveal()}
function reveal(){if(opened)return;opened=true;sweep=-1;D.bandTo=undefined;D.handIn=undefined;D.hot=0;D.head=D.lit=1;word.classList.add("in","out");go("today")}
function playOpening(){clearInterval(timer);opened=false;app.innerHTML='<div style="flex:1"></div>';app.className="";mode="open";track=0;pulses=[];mark=inner=null;Object.assign(T,{x:W/2,y:H*.46,r:Math.min(142,W*.36),warn:0,a:1});Object.assign(D,T,{head:0,lit:0,hot:0,breath:0,band:1});bandsFn=()=>[{f0:0,f1:1,a:.92,cap:"round"}];
 word.className="";word.style.top=T.y+"px";word.innerHTML=[..."Limber"].map((c,i)=>`<span style="transition-delay:${i*55}ms">${c}</span>`).join("");void word.offsetWidth;openAt=performance.now();}
