"use strict";
let SPEED=Number(new URLSearchParams(location.search).get("speed"))||1; // testing only
const LAST=10,COUNT=3;
const cap=s=>s[0].toUpperCase()+s.slice(1),both=a=>a.length>1?a.slice(0,-1).join(", ")+" and "+a[a.length-1]:a[0];
const mins=s=>s/60+" min",each=k=>EX[k].sides>1?" each side":"";
const clock=s=>{s=Math.ceil(s);const t=s>=60?Math.floor(s/60)+":"+String(s%60).padStart(2,"0"):String(s);return [...t].map(c=>`<i${c===":"?' class="c"':""}>${c}</i>`).join("")};
const I={play:'<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',pause:'<path d="M9 6v12M15 6v12"/>',prev:'<path d="M18 6.5v11L9.5 12zM6.5 6.5v11"/>',next:'<path d="M6 6.5v11l8.5-5.5zM17.5 6.5v11"/>',x:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',less:'<path d="M6.5 12h11"/>',more:'<path d="M6.5 12h11M12 6.5v11"/>',up:'<path d="M6.5 14.5L12 9l5.5 5.5"/>',swap:'<path d="M5 9h13M14.5 5.5L18 9l-3.5 3.5M19 15.5H6M9.5 12L6 15.5 9.5 19"/>'};
const ic=(n,s=24)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

/* ---------- clips: saved on the phone, played from there ---------- */
const CLIPS="limber-clips",saved=new Set(),urls={},href=k=>new URL(`clips/${EX[k].clip}.mp4`,location.href).href;
let saving="",tries=0;
const have=()=>navigator.onLine?null:k=>saved.has(k);
async function store(){try{return await caches.open(CLIPS)}catch{return null}}
async function saveClips(){const c=await store();if(!c)return;const keys=Object.keys(EX);
 try{const want=new Set(keys.map(href));for(const r of await c.keys()){if(want.has(r.url))saved.add(keys.find(k=>href(k)===r.url));else await c.delete(r)}}catch{}
 const todo=keys.filter(k=>!saved.has(k));note();if(!todo.length)return;
 const run=async()=>{for(let k;k=todo.shift();){try{const r=await fetch(href(k));if(!r.ok)throw 0;await c.put(href(k),r);saved.add(k);note()}catch{}}};
 await Promise.all([run(),run(),run()]);note();if(saved.size<keys.length&&navigator.onLine&&tries++<3)setTimeout(saveClips,4000)}
function note(){const n=Object.keys(EX).length;saving=saved.size>=n?"":navigator.onLine?`Saving exercises to this phone, ${saved.size} of ${n}`:`Offline, with ${saved.size} of ${n} exercises saved`;const e=$(".saving",app);if(e)e.textContent=saving}
function clipUrl(k){return urls[k]||(urls[k]=(async()=>{const c=await store(),r=c&&await c.match(href(k))||await fetch(href(k));if(!r.ok)throw 0;return URL.createObjectURL(new Blob([await r.arrayBuffer()],{type:"video/mp4"}))})().catch(()=>{delete urls[k];return null}))}
function dropClips(){for(const k in urls){urls[k].then(u=>u&&URL.revokeObjectURL(u));delete urls[k]}}

/* ---------- sound ---------- */
let ac=null;
function unlock(){try{if(navigator.audioSession)navigator.audioSession.type="transient";ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state!=="running")ac.resume()}catch{}}
function note1(f,at,vol,len,rise=.02){const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+rise);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len+.05)}
/* two-note chimes for start, ten seconds and end; each of the last three seconds is one low, soft note that swells in */
function sound(kind){if(!ac)return;try{if(ac.state!=="running")ac.resume();
 if(kind==="count"){note1(392,0,.13,.6,.05);return note1(784,0,.018,.35,.05)}
 ({go:[[523,0],[784,.12]],ten:[[659,0],[659,.28]],end:[[784,0],[523,.16]],done:[[523,0],[659,.18],[784,.36]]})[kind].forEach(([f,at])=>note1(f,at,kind==="ten"?.12:.18,.7))}catch{}}
let lock=null;
async function awake(){try{lock=await navigator.wakeLock.request("screen")}catch{}}
function sleep(){lock?.release().catch(()=>{});lock=null}

/* ---------- today ---------- */
let plan=[];
function newPlan(){plan=build(M.len,M.style,have())||[];M.plan={day:today(),items:plan};save()}
function getPlan(){if(M.plan&&M.plan.day===today()&&M.plan.items.length&&M.plan.items.every(x=>EX[x[0]]))plan=M.plan.items;else newPlan()}
const thumb=k=>`<img src="thumbs/${EX[k].clip}.jpg" alt="">`;
const btn=(act,icon,off,name,n,cls="")=>`<button class="step ${cls}" data-act="${act}" data-n="${n}" ${off?"disabled":""} aria-label="${name}">${ic(icon,22)}</button>`;
const seg=(k,o,u,l)=>`<div class="seg" role="group" aria-label="${l}" style="--at:${o.indexOf(M[k])};--i:${k==="len"?2:3}">${o.map(v=>`<button data-set="${k}" data-v="${v}" aria-pressed="${M[k]===v}">${v}${u}</button>`).join("")}</div>`;
const peek=()=>`<span class="pics">${plan.slice(0,3).map(x=>thumb(x[0])).join("")}</span><span>${plan.length} exercises</span>${ic("up")}`;
const row=([k,s],n)=>`<li>${thumb(k)}<div><b>${EX[k].n}</b><span>${mins(s)}${each(k)}</span></div>${btn("swap","swap",0,`Swap ${EX[k].n}`,n,"bare")}${btn("less","less",s<=MIN,`${EX[k].n}, one minute shorter`,n)}${btn("more","more",s>=MAX,`${EX[k].n}, one minute longer`,n)}</li>`;
const lead=()=>{const s=stiff(),f=focus().names.map(x=>x.replace(" and legs","").toLowerCase());return(s.length?"Looking after your ":"Extra time on ")+both(f)};
const going=()=>M.going&&M.going.day===today()&&M.going.turns.every(t=>EX[t.k])?M.going:null;
const leftOf=g=>Math.max(1,Math.round((g.left+g.turns.slice(g.i+1).reduce((s,x)=>s+x.s+x.gap,0))/60));
const hello=()=>{const h=new Date().getHours();return h<12?"Good morning":h<18?"Good afternoon":"Good evening"};
const stiffName=()=>stiff().length?both(stiff().map(x=>STIFF[x])):"Stiff today?";
const starts=()=>{const g=going();return g?`<div class="start two" style="--i:5"><button class="pill" data-act="resume"><span>Carry on<small>${leftOf(g)} min left</small></span></button><button class="pill ghost" data-act="start">Start new</button></div>`:`<div class="start" style="--i:5"><button class="pill" data-act="start" ${plan.length?"":"disabled"}>${ic("play")}Start</button></div>`};
const V={
 today:()=>`<div class="today rise"><header style="--i:0"><h1>${hello()}</h1><p class="soft lead">${lead()}</p></header><div class="dial" style="--i:1"><div class="center"><b class="num">${total(turnsOf(plan))}</b><span class="soft">minutes</span></div></div>
  ${seg("len",[8,15,22]," min","Length")}${seg("style",["Calm","Standard","Dynamic"],"","Style")}<button class="peek" data-act="list" style="--i:4" aria-label="See today's exercises">${peek()}</button>${starts()}
  <div class="more" style="--i:6"><button data-act="stiff" class="${stiff().length?"set":""}">${stiffName()}</button><button data-act="rescue">Just 2 minutes</button></div><p class="saving" role="status">${saving}</p></div>
  <div class="scrim" data-act="shut"></div>
  <section class="sheet list" role="dialog" aria-label="Today's exercises"><header><div><h2>Today's exercises</h2><p class="soft sum" role="status"></p></div><button class="icon" data-act="shut" aria-label="Close">${ic("x")}</button></header><ol></ol></section>
  <section class="sheet stiff" role="dialog" aria-label="Stiff today?"><header><h2>Where are you stiff?</h2><button class="icon" data-act="shut" aria-label="Close">${ic("x")}</button></header><p class="soft">Pick one or two. It only changes today.</p><div class="chips" role="group" aria-label="Stiff areas">${Object.entries(STIFF).map(([k,n])=>`<button class="ghost" data-stiff="${k}" aria-pressed="${stiff().includes(k)}">${n}</button>`).join("")}</div><button class="pill" data-act="shut">Done</button></section>`,
 session:()=>`<div class="session"><div class="stage"><video muted playsinline></video><video muted playsinline></video></div><div class="panel"><div class="top"><div class="ttl"></div><button class="icon swapper" data-act="swap" data-n="" aria-label="Swap this exercise">${ic("swap",24)}</button><button class="icon" data-act="quit" aria-label="Stop for now">${ic("x")}</button></div><div class="dial"><div class="center"><b class="num" role="timer"></b><span class="say"></span></div></div><div class="adjust">${btn("less","less",0,"One minute shorter","")}<p class="next" aria-live="polite"></p>${btn("more","more",0,"One minute longer","")}</div>
  <div class="ctl"><button data-act="back" aria-label="Previous exercise">${ic("prev",26)}</button><button class="main" data-act="pause" aria-label="Pause">${ic("pause",34)}</button><button data-act="skip" aria-label="Next exercise">${ic("next",26)}</button></div></div></div>`,
 finish:()=>{const r=result,rows=r.rows.map(([a,m])=>`<p><b>${m} min</b><span>${a}</span></p>`).join(""),h=r.ask;
  return `<div class="pad finish rise"><h1 style="--i:0">${r.full?"Beautifully done":"Good, that counts"}</h1><p class="soft" style="--i:0">${r.week>1?r.week+" sessions in the past week":"First session this week"}</p><div class="dial"><div class="center"><b class="num">${r.min}</b><span class="soft">minute${r.min===1?"":"s"}</span></div></div><div class="worked" style="--i:2;grid-template-columns:repeat(${r.rows.length},1fr)">${rows}</div>
  ${h?`<div class="habit" style="--i:3"><p>You've made ${EX[h.k].n.toLowerCase()} ${h.d<0?"shorter":"longer"} three times running. Keep it at ${mins(h.s)}${each(h.k)}?</p><div><button class="ghost" data-act="keep">Yes, keep it</button><button class="ghost" data-act="forget">No, thanks</button></div></div>`:""}
  <div style="--i:3"><p>How did it feel?</p><div class="felt" role="group" aria-label="How did it feel?">${["Too easy","About right","Too hard"].map(k=>`<button class="ghost" data-felt="${k}" aria-pressed="false">${k}</button>`).join("")}</div><p class="soft reply" role="status"></p></div><button class="pill push" style="--i:4" data-act="home">Done</button></div>`}};
function bands(t=turnsOf(plan)){const F=focus(),tot=t.reduce((s,x)=>s+x.s,0);let f=0;return t.map(x=>{const f0=f,f1=f+=x.s/tot;return{f0,f1,t0:f0,t1:f1,a:F.has(x.k)?.95:.42,gap:1}})}
function redraw(flash){const n=bands();bandsFn=()=>n;const m=total(turnsOf(plan));$(".num",app).textContent=m;$(".peek",app).innerHTML=peek();$(".sum",app).textContent=m+" minutes in all";$(".sheet.list ol",app).innerHTML=plan.map(row).join("");$(".lead",app).textContent=lead();const s=$("[data-act=stiff]",app);s.textContent=stiffName();s.classList.toggle("set",stiff().length>0);const b=$(".start [data-act=start]",app);b.disabled=!plan.length;
 if(flash&&!CALM){D.band=.2;D.gap=0;const t0=performance.now(),f=()=>{if(mode!=="today")return sweep=-1;sweep=(performance.now()-t0)/600;sweep<1.1?requestAnimationFrame(f):sweep=-1};f()}}
function setDial(s){mark=inner=null;D.breath=0;T.warn=0;pulses=[];track=s==="today"?0:1;T.a=1;T.gap=1;T.hot=0;D.hot=0;T.band=1;
 if(s==="today"){T.head=T.lit=0;redraw()}
 if(s==="session"){D.band=0;bandsFn=()=>[{f0:0,f1:D.head,a:phase==="ready"?.45:.95,cap:"round"}];D.hot=1}
 if(s==="finish"){bandsFn=()=>[{f0:0,f1:D.head,a:.95,cap:"round"}];D.head=D.lit=0;T.head=T.lit=1}}
function go(s){clearInterval(timer);if(s==="today")getPlan();app.className=s;app.innerHTML=V[s]();mode=s;setDial(s);place();
 if(s==="finish"&&!CALM){const t0=performance.now(),f=()=>{if(mode!=="finish")return sweep=-1;const t=(performance.now()-t0-900)/1100;sweep=t<0?-1:t;D.breath=clamp(1-Math.abs(t-.5)*1.4);t<1.3?requestAnimationFrame(f):(sweep=-1,D.breath=0)};f()}}

/* ---------- session ---------- */
let turns=[],i=0,phase="ready",left=0,paused=false,timer=null,vid=0,half=0,breathT=0,said=false,noteT=0,whole=0,spent={},carry=0,kept=0,result=null,before=null;
const pulse=(c,d=1100)=>{if(!CALM)pulses.push({t:performance.now(),d,c})};
function begin(t,at=0,rest=0,sp={}){unlock();awake();turns=t;spent=sp;carry=rest;paused=false;vid=0;go("session");inner=bands(turns);enter(at,"ready");let l=performance.now();
 timer=setInterval(()=>{const n=performance.now(),d=Math.min((n-l)/1000,1);l=n;if(paused)return;const s=d*SPEED,t=turns[i],a=EX[t.k].a;left-=s;breathT+=d;spent[a]=(spent[a]||0)+s;if(phase==="work"){t.did=(t.did||0)+s;if(left<t.s/2)half+=d}
  if(left<=0)return step(1);const w=Math.ceil(left);if(w!==whole){whole=w;if(w<=COUNT)count()}if(n-kept>2000)keep();frame()},50)}
/* three, two, one: a soft note, a kick of the number and a ring */
function count(){sound("count");pulse(phase==="ready"?IVO:GOLD,650);const n=$(".num",app);n.classList.remove("tick");void n.offsetWidth;n.classList.add("tick")}
function keep(){if(mode!=="session")return;kept=performance.now();M.going={day:today(),turns,i,left:phase==="work"?left:carry||turns[i].s,spent};save()}
function enter(n,ph){i=n;phase=ph;const t=turns[i],e=EX[t.k];left=ph==="ready"?t.gap:t.s;if(ph==="work"&&carry){left=Math.max(5,Math.min(carry,t.s));carry=0}whole=Math.ceil(left);half=0;breathT=0;said=left<=LAST;T.warn=0;
 const ready=ph==="ready";app.classList.toggle("ready",ready);
 if(ready){if(n>0)sound("end")}else{pulse(IVO);sound("go")}
 if(ready)$(".ttl",app).innerHTML=`<div class="swap"><h1>${e.n}</h1><p class="soft">${e.c}</p></div>`;
 noteT=0;label();show(t);for(const x of turns.slice(i+1,i+3))clipUrl(x.k);keep();frame()}
function show(t){const e=EX[t.k],vs=app.querySelectorAll("video"),key=t.k+t.side;let v=vs[vid];
 if(v.dataset.key!==key){v.pause();v.classList.remove("on");vid=1-vid;v=vs[vid];v.dataset.key=key;v.classList.toggle("flip",t.side===2);clipUrl(t.k).then(u=>{if(!u||v.dataset.key!==key)return;v.src=u;v.classList.add("on");if(!paused)v.play().catch(()=>{})})}
 else if(e.hold)v.currentTime=0;
 v.loop=!e.hold&&!e.from;v.onended=e.from?()=>{v.currentTime=e.from;if(!paused)v.play().catch(()=>{})}:null;v.ontimeupdate=typeof e.hold==="number"?()=>{if(v.currentTime>=e.hold)v.pause()}:null;if(!paused&&v.src)v.play().catch(()=>{});place()}
function frame(){const t=turns[i],e=EX[t.k],tot=phase==="ready"?t.gap:t.s,c=clock(left),n=$(".num",app);if(n.dataset.c!==c){n.innerHTML=c;n.dataset.c=c}
 T.head=T.lit=phase==="ready"?1-left/tot:left/tot;let w="";
 if(phase==="work"&&!said&&left<=LAST){said=true;T.warn=1;pulse(GOLD);sound("ten")}
 if(noteT&&performance.now()>noteT){noteT=0;label()}
 if(phase==="ready")w=t.side===2?"Swap sides":"Get ready";
 else if(said)w=left<=COUNT?"":"10 seconds left",T.warn=1;
 else if(e.k==="s"){const p=breathT%10,b=p<4?ease(p/4):1-ease((p-4)/6);D.breath=CALM?0:b;w=t.s>=120&&half>0&&half<5?"Halfway, ease deeper":p<4?"Breathe in":"Breathe out"}
 if(phase==="ready"||said||e.k!=="s")D.breath*=.9;
 const s=$(".say",app);if(s.textContent!==w)s.textContent=w;
 inner.forEach((x,k)=>{x.done=k<i;x.p=k===i&&phase==="work"?1-left/tot:0})}
function step(d){if(d<0){carry=0;return enter(phase==="ready"?Math.max(0,i-1):i,"ready")}if(phase==="ready"&&d===1)return enter(i,"work");carry=0;if(i===turns.length-1)return finish();enter(i+1,"ready")}
/* what this exercise lasts and what follows it; after a change, how long the session has become */
function label(note){const t=turns[i],nx=turns[i+1];
 const time=mins(t.s)+(t.side?(turns.filter(x=>x.e===t.e).every(x=>x.s===t.s)?" each side":" this side"):"");
 $(".next",app).innerHTML=`<b>${time}</b><span class="soft">${note||(nx?"Next: "+(nx.e===t.e?"other side":EX[nx.k].n):"Last one")}</span>`;
 $("[data-act=less]",app).disabled=t.s<=MIN||(phase==="work"&&left-60<LAST);$("[data-act=more]",app).disabled=t.s>=MAX}
function changed(){const b=bands(turns);if(b.length===inner.length)inner.forEach((x,k)=>{x.t0=b[k].f0;x.t1=b[k].f1});else inner=b;noteT=performance.now()+2600;label(`Session is now ${total(turns)} min`);keep();frame()}
/* a minute on or off. On the first side both sides change together; on the second only that side does. */
function adjust(d){const t=turns[i],s=t.s+d*60;if(s<MIN||s>MAX||(d<0&&phase==="work"&&left-60<LAST))return;
 turns.forEach((x,k)=>{if(x.e===t.e&&k>=i)x.s=s});if(phase==="work"){left+=d*60;whole=Math.ceil(left);if(left>LAST){said=false;T.warn=0}}changed()}
function swapNow(){const t=turns[i],first=turns.findIndex(x=>x.e===t.e),items=turns.filter((x,k)=>turns.findIndex(y=>y.e===x.e)===k).map(x=>[x.k,x.s]),k=another(t.k,items,have());if(!k)return;
 M.passed[t.k]=(M.passed[t.k]||0)+1;const s=M.pref[k]||60;turns=[...turns.slice(0,first),...turnsOf([[k,s,s]]).map(x=>({...x,e:t.e,gap:x.side===2?SWAP:first?GAP:FIRST})),...turns.filter((x,n)=>n>=first&&x.e!==t.e)];carry=0;enter(first,"ready");changed()}
function pause(p){paused=p;const b=$("[data-act=pause]",app);if(!b)return;b.innerHTML=ic(p?"play":"pause",34);b.setAttribute("aria-label",p?"Resume":"Pause");const v=app.querySelectorAll("video")[vid];if(p){v.pause();keep()}else{unlock();if(!v.ended&&!(typeof EX[turns[i].k].hold==="number"&&v.currentTime>=EX[turns[i].k].hold))v.play().catch(()=>{})}}
function stop(){clearInterval(timer);sleep();setTimeout(()=>{if(mode!=="session")dropClips()},800)}
/* Writes a session down, finished or not, if there was at least a minute of it. What's logged is time done, not time planned. */
function bank(g){const all=Object.values(g.spent).reduce((a,b)=>a+b,0);if(all<60)return;M.log.push({at:Date.now(),day:today(),secs:Math.round(all),areas:g.spent,keys:[...new Set(g.turns.filter(t=>t.did>=30).map(t=>t.k))]});M.log=M.log.slice(-400)}
function finish(){const planned=secs(turns),all=Object.values(spent).reduce((a,b)=>a+b,0),min=Math.max(1,Math.round(all/60));
 let rows=Object.entries(spent).map(([a,s])=>[AREA[a],Math.round(s/60)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);if(rows.length>3)rows=rows.slice(0,2);const rest=min-rows.reduce((s,x)=>s+x[1],0);if(rows.length&&rest>0)rows.length>2?rows[2][1]+=rest:rows.push(["Everything else",rest]);if(rows.length>1&&rest<0)rows[0][1]+=rest;
 const ask=learn(turns.filter((t,k)=>t.did>=30&&turns.findIndex(x=>x.e===t.e)===k));bank({spent,turns});M.going=null;M.plan=null;M.stiff=null;before={level:M.level,ease:M.ease};
 result={min,rows,ask,full:all>=planned*.8,week:M.log.filter(l=>l.at>Date.now()-7*864e5).length};save();stop();sound("done");go("finish")}
function fresh(items){if(M.going){bank(M.going);M.going=null}another.seen.clear();begin(turnsOf(items))}

/* ---------- taps ---------- */
app.addEventListener("click",ev=>{const b=ev.target.closest("[data-set],[data-act],[data-stiff],[data-felt]");if(!b||b.disabled)return;const{set,v,act,n}=b.dataset;
 if(set){M[set]=set==="len"?+v:v;const g=b.parentElement;g.style.setProperty("--at",[...g.children].indexOf(b));[...g.children].forEach(x=>x.setAttribute("aria-pressed",x===b));newPlan();return redraw(true)}
 if(b.dataset.stiff){let a=[...stiff()];const k=b.dataset.stiff;a=a.includes(k)?a.filter(x=>x!==k):[...a,k].slice(-2);M.stiff=a.length?{day:today(),at:a}:null;app.querySelectorAll("[data-stiff]").forEach(x=>x.setAttribute("aria-pressed",a.includes(x.dataset.stiff)));newPlan();return redraw(true)}
 if(b.dataset.felt){Object.assign(M,before);const f=b.dataset.felt,d=feel(f);save();[...b.parentElement.children].forEach(x=>x.setAttribute("aria-pressed",x===b));
  $(".reply",app).textContent=f==="About right"?"Good. It stays at this level.":f==="Too easy"?(d>0?"Harder exercises come in from next time.":M.level===3?"You're already on the hardest level. Try longer holds.":"Noted. Say it a couple more times and it gets harder."):(d<0?"It gets gentler from next time.":M.level===1?"You're on the gentlest level. Use the minus button to shorten any exercise.":"Noted. Say it once more and it gets gentler.");return}
 if(act==="list"||act==="stiff"){app.dataset.sheet=act;app.classList.add("open");$(`.sheet.${act} .icon`,app).focus({preventScroll:true})}
 if(act==="shut"){app.classList.remove("open");$(".peek",app).focus({preventScroll:true})}
 if(act==="start"&&plan.length)fresh(plan);
 if(act==="rescue"){const r=rescue(have());if(r[0][0])fresh(r)}
 if(act==="resume"){const g=going();if(g)begin(g.turns,g.i,g.left,g.spent)}
 if(act==="less"||act==="more"){const d=act==="more"?1:-1;if(n==="")adjust(d);else{const x=plan[+n],s=x[1]+d*60;if(s>=MIN&&s<=MAX){x[1]=s;save();redraw();$(`.sheet.list li:nth-child(${+n+1}) [data-act=${act}]`,app).focus({preventScroll:true})}}}
 if(act==="swap"){if(n==="")swapNow();else{const k=another(plan[+n][0],plan,have());if(k){M.passed[plan[+n][0]]=(M.passed[plan[+n][0]]||0)+1;const s=M.pref[k]||Math.min(plan[+n][1],EX[k].k==="s"?120:60);plan[+n]=[k,s,s];save();redraw();$(`.sheet.list li:nth-child(${+n+1}) [data-act=swap]`,app).focus({preventScroll:true})}}}
 if(act==="pause")pause(!paused);if(act==="skip"){step(2)}if(act==="back")step(-1);
 if(act==="quit"){keep();if(Object.values(spent).reduce((a,b)=>a+b,0)<20)M.going=null;save();stop();go("today")}
 if(act==="keep"||act==="forget"){const h=result.ask;if(act==="keep")M.pref[h.k]=h.s;delete M.habit[h.k];save();$(".habit",app).innerHTML=`<p>${act==="keep"?`Done. ${EX[h.k].n} is now ${mins(h.s)}${each(h.k)}.`:"No problem, nothing changes."}</p>`}
 if(act==="home")go("today")});
addEventListener("keydown",e=>{if(e.key==="Escape")app.classList.remove("open")});
addEventListener("pointerdown",()=>{if(mode==="open"&&!opened&&performance.now()-openAt>250)reveal()});
addEventListener("resize",()=>{fit();place(true)});
addEventListener("online",()=>{tries=0;saveClips()});addEventListener("offline",note);
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(mode==="session"){pause(true);keep()}}else if(mode==="session")awake();else if(mode==="today"&&M.plan&&M.plan.day!==today())go("today")});

fit();playOpening();requestAnimationFrame(t=>{last=t;draw(t)});saveClips();
// Registering also checks for updates. Skip that when offline and already installed: on iPhone it may be
// what triggers the "Turn Off Airplane Mode" prompt.
if("serviceWorker"in navigator&&(navigator.onLine||!navigator.serviceWorker.controller))navigator.serviceWorker.register("sw.js").catch(()=>{});
// A new version has arrived: show it now, unless a session is running
if(navigator.serviceWorker?.controller)navigator.serviceWorker.addEventListener("controllerchange",()=>{if(mode!=="session"&&mode!=="finish")location.reload()});
navigator.storage?.persist?.().catch(()=>{});
