"use strict";
let SPEED=Number(new URLSearchParams(location.search).get("speed"))||1; // testing only
const LAST=10,COUNT=3;
const cap=s=>s[0].toUpperCase()+s.slice(1),both=a=>a.length>1?a.slice(0,-1).join(", ")+" and "+a[a.length-1]:a[0];
const tidy=t=>/[.?] /.test(t)?t:t.replace(/\.$/,"");
const mins=s=>s/60+" min",each=k=>EX[k].sides>1?" each side":"";
const clock=s=>{s=Math.ceil(s);const t=s>=60?Math.floor(s/60)+":"+String(s%60).padStart(2,"0"):String(s);return [...t].map(c=>`<i${c===":"?' class="c"':""}>${c}</i>`).join("")};
const I={play:'<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',pause:'<path d="M7.6 6h2.9v12H7.6zM13.5 6h2.9v12h-2.9z" fill="currentColor" stroke="none"/>',prev:'<path d="M18 6.5v11L9.5 12zM6.5 6.5v11"/>',next:'<path d="M6 6.5v11l8.5-5.5zM17.5 6.5v11"/>',x:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',less:'<path d="M6.5 12h11"/>',more:'<path d="M6.5 12h11M12 6.5v11"/>',back:'<path d="M14.5 6l-6 6 6 6"/>',down:'<path d="M6.5 9.5L12 15l5.5-5.5"/>',up:'<path d="M6.5 14.5L12 9l5.5 5.5"/>',swap:'<path d="M5 9h13M14.5 5.5L18 9l-3.5 3.5M19 15.5H6M9.5 12L6 15.5 9.5 19"/>',keep:'<path d="M12 5v9.5M8 11l4 4 4-4M5.5 19h13"/>'};
const ic=(n,s=24)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${42/s}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

/* ---------- clips: saved on the phone, played from there ---------- */
const CLIPS="limber-clips",saved=new Set(),urls={},href=k=>new URL(`clips/${clip(k)}.mp4`,location.href).href;
let saving="",tries=0;
const have=()=>navigator.onLine?null:k=>saved.has(k);
async function store(){try{return await caches.open(CLIPS)}catch{return null}}
async function saveClips(){const c=await store();if(!c)return;const keys=[...new Set([...TEST.map(c=>c.k),...plan.map(x=>ver(x[0])),...Object.keys(EX)])];
 try{const want=new Set(keys.map(href));for(const r of await c.keys()){if(want.has(r.url))saved.add(keys.find(k=>href(k)===r.url));else await c.delete(r)}}catch{}
 const todo=keys.filter(k=>!saved.has(k));note();if(!todo.length)return;
 const run=async()=>{for(let k;k=todo.shift();){try{const r=await fetch(href(k));if(!r.ok)throw 0;await c.put(href(k),r);saved.add(k);note()}catch{}}};
 await Promise.all([run(),run(),run()]);note();if(saved.size<keys.length&&navigator.onLine&&tries++<3)setTimeout(saveClips,4000)}
function note(){const n=Object.keys(EX).length;saving=saved.size>=n?"":navigator.onLine?`Saving exercises to this phone, ${saved.size} of ${n}`:`Offline, with ${saved.size} of ${n} exercises saved`;const e=$(".saving",app);if(e)e.textContent=saving}
function clipUrl(k){return urls[k]||(urls[k]=(async()=>{const c=await store(),r=c&&await c.match(href(k))||await fetch(href(k));if(!r.ok)throw 0;return URL.createObjectURL(new Blob([await r.arrayBuffer()],{type:"video/mp4"}))})().catch(()=>{delete urls[k];return null}))}
function dropClips(){for(const k in urls){urls[k].then(u=>u&&URL.revokeObjectURL(u));delete urls[k]}}

/* ---------- sound: fetched once the app is open, unpacked at the first tap, so each cue is ready before it's needed ---------- */
let ac=null,lock=null;const RAW={},BUF={};
function fetchCues(){for(const f of["go","ten","count","end","done"])RAW[f]=RAW[f]||fetch(`audio/${f}.m4a`).then(r=>r.ok?r.arrayBuffer():null).catch(()=>{delete RAW[f];return null})}
function buf(f){return BUF[f]||(BUF[f]=(async()=>{const a=await RAW[f];return a?ac.decodeAudioData(a.slice(0)):null})().catch(()=>null).then(b=>{if(!b)delete BUF[f];return b}))}
function unlock(){try{if(navigator.audioSession)navigator.audioSession.type="transient";ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state!=="running")ac.resume();fetchCues();for(const f in RAW)buf(f)}catch{}}
async function sound(f){if(!ac)return;try{if(ac.state!=="running")ac.resume();const b=await buf(f);if(!b)return;const s=ac.createBufferSource(),g=ac.createGain();g.gain.value=.9;s.buffer=b;s.connect(g).connect(ac.destination);s.start()}catch{}}
async function awake(){try{lock=await navigator.wakeLock.request("screen")}catch{}}
function sleep(){lock?.release().catch(()=>{});lock=null}

/* ---------- today's session ---------- */
function newPlan(){row1=-1;plan=build(M.len,M.style,have())||[];M.plan={day:today(),goal:M.goal,items:plan};save()}
function getPlan(){if(M.plan&&M.plan.day===today()&&M.plan.goal===M.goal&&M.plan.items.length&&M.plan.items.every(x=>EX[x[0]]&&!EX[x[0]].of))plan=M.plan.items;else newPlan()}
/* two exercises can share an easier version, so after a change nothing should appear twice */
function untwin(keep=-1){const seen=new Set(keep>=0?[ver(plan[keep][0])]:[]);plan.forEach((x,n)=>{if(n===keep)return;if(seen.has(ver(x[0]))){const k=another(x[0],plan,have());if(k)x[0]=k}seen.add(ver(x[0]))})}
const small=a=>a.replace(/^neck and /i,"").toLowerCase(),gone=k=>ver(k)!==k;
const GEAR={wall:"a wall",chair:"a chair",cushion:"a cushion",towel:"a towel"},needs=()=>[...new Set(plan.map(x=>EX[ver(x[0])].g).filter(Boolean))].map(g=>GEAR[g]);
const thumb=k=>`<img src="thumbs/${k}.jpg" alt="">`;
const btn=(act,icon,off,name,n,cls="")=>`<button class="step ${cls}" data-act="${act}" data-n="${n}" ${off?"disabled":""} aria-label="${name}">${ic(icon)}</button>`;
const seg=(k,o,at,l,f=v=>v)=>`<div class="seg" role="group" aria-label="${l}" style="--at:${o.indexOf(at)};--i:2">${o.map(v=>`<button data-set="${k}" data-v="${v}" aria-pressed="${at===v}">${f(v)}</button>`).join("")}</div>`;
const peek=()=>{const e=plan.filter(x=>gone(x[0])).length;return`<span class="pics">${plan.slice(0,3).map(x=>thumb(ver(x[0]))).join("")}</span><span>${plan.length} exercises${e?`<small>${e===plan.length?"All":e} made easier</small>`:""}</span>${ic("up")}`};
/* each row opens to show its controls */
let plan=[],row1=-1;
const row=([k,s],n)=>{const v=ver(k),e=EX[v],on=row1===n;return`<li class="${on?"on":""}"><button class="item" data-act="row" data-n="${n}" aria-expanded="${on}">${thumb(v)}<span><b>${e.n}</b><span>${mins(s)}${each(v)}${v!==k?"<em>Easier</em>":M.opened.includes(k)?"<em>New for you</em>":""}</span></span>${ic("down",20)}</button>${on?`<div class="tools">${btn("less","less",s<=MIN,`${e.n}, one minute shorter`,n)}${btn("more","more",s>=MAX,`${e.n}, one minute longer`,n)}<button class="chip" data-act="swap" data-n="${n}">Swap</button>${EX[k].easy?`<button class="chip" data-act="ver" data-n="${n}">${v===k?"Easier version":"Full version"}</button>`:""}</div>`:""}</li>`};
const lead=()=>{const g=M.goal,nu=plan.map(x=>x[0]).find(k=>M.opened.includes(k)&&!gone(k));if(nu)return`New today: ${EX[nu].n.toLowerCase()}`;
 return g==="journey"?`Extra time on your ${both(focus().names.map(small))}`:g==="all"?"A little of everything, head to toe":g==="desk"?"For hips, back and shoulders that sit all day":`Mostly your ${GOALS[g].n.toLowerCase()}, and a little for the rest`};
const going=()=>M.going&&M.going.day===today()&&M.going.turns.every(t=>EX[t.v]&&EX[t.k])?M.going:null;
const leftOf=g=>Math.max(1,Math.round((g.left+g.turns.slice(g.i+1).reduce((s,x)=>s+x.s+x.gap,0))/60));
const stretched=()=>M.log.some(x=>dayNo(x.at)===dayNo());
const run=n=>`${n}-day streak`,inDays=n=>n===0?"today":n===1?"tomorrow":`in ${n} days`;
/* the week's card: a red tick for every day stretched */
const TILT=[-4,3,-1,5,-3,2,-5];
const stamps=(w=1)=>{const c=card(w),n=c.filter(x=>x.on).length;return`<div class="card${w>1?" many":""}" role="img" aria-label="${n} day${n===1?"":"s"} stretched ${w>1?`in the last ${w} weeks`:"this week"}">${"MTWTFSS".split("").map(l=>`<b>${l}</b>`).join("")}${c.map((x,i)=>`<i class="${x.now?"now ":""}${x.later?"later ":""}${x.before&&!x.now?"before":""}">${x.on?`<img src="img/tick.webp" alt="" style="--r:${TILT[(i*3+(i/7|0))%7]}deg">`:""}</i>`).join("")}</div>`};
const V={
 /* where every visit starts: the streak, and what to work on */
 home:()=>{const s=streak(),g=going(),t=M.tests.length;return`<div class="home rise"><header style="--i:0"><h1>What are we focusing on today?</h1><p class="soft">${s.risk?`Stretch today to keep your streak. Two minutes will do.`:s.done?"Today is ticked off. Anything more is a bonus.":s.n?"Today’s tick is waiting":"Your first tick is waiting"}</p></header>
  <button class="dial" style="--i:1" data-act="streak" aria-label="${s.n?run(s.n):"No streak yet"}, see your ticks"><span class="center">${s.n?`<b class="num">${s.n}</b><span class="soft">day streak</span>`:`<b class="num words">Day one</b><span class="soft">starts today</span>`}</span></button>
  <div style="--i:2">${stamps()}</div>
  <div class="goals" style="--i:3">${g?`<button class="pill" data-act="resume"><span>Carry on<small>${leftOf(g)} min left of your last session</small></span></button>`:""}<button class="pill${g?" ghost":""}" data-goal="journey"><span>My journey<small>${t?`Extra time on your ${both(inOrder(neglected()).map(a=>small(AREA[a])))}`:"Starts with a short flexibility check"}</small></span></button>
  <div class="grid">${Object.entries(GOALS).filter(x=>x[1].pic).map(([k,x])=>`<button data-goal="${k}">${thumb(x.pic)}<span>${x.n}</span></button>`).join("")}</div></div>
  <div class="more" style="--i:4"><button data-act="rescue">Just 2 minutes</button><button data-act="check" class="${t&&!daysToTest()?"set":""}">${t?daysToTest()?"Retest":"Retest due":"Flexibility check"}</button><button data-act="journey">Progress</button></div><p class="saving" role="status" style="--i:5">${saving}</p></div>`},
 today:()=>`<div class="today rise"><header style="--i:0"><button class="icon" data-act="home" aria-label="Change what to focus on">${ic("back")}</button><h1>${GOALS[M.goal].n}</h1><p class="soft lead">${lead()}</p></header><div class="dial" style="--i:1"><div class="center"><b class="num">${total(turnsOf(plan))}</b><span class="soft">minutes</span></div></div>
  ${seg("len",[8,15,22],M.len,"Length",v=>v+" min")}${seg("style",Object.keys(STYLES),M.style,"Style")}<p class="soft how" style="--i:3">${STYLES[M.style]}</p><button class="peek" data-act="list" style="--i:4" aria-label="See today’s exercises">${peek()}</button><div class="start" style="--i:5"><button class="pill" data-act="start" ${plan.length?"":"disabled"}>${ic("play")}Start</button></div></div>
  <div class="scrim" data-act="shut"></div>
  <section class="sheet list" role="dialog" aria-label="Today’s exercises"><header><div><h2>Today’s exercises</h2><p class="soft sum" role="status"></p></div><button class="icon" data-act="shut" aria-label="Close">${ic("x")}</button></header><button class="switch" role="switch" data-act="easy" aria-checked="${M.easy}"><span><b>Easy mode</b><small>Swaps anything beyond you for an easier version</small></span><i></i></button><ol></ol></section>`,
 session:()=>`<div class="session"><div class="stage"><video muted playsinline></video><video muted playsinline></video><span class="gear"></span><button class="chip easier" data-act="ver" data-n=""></button></div><div class="panel"><div class="top"><div class="ttl"></div><button class="icon swapper" data-act="swap" data-n="" aria-label="Swap this exercise">${ic("swap")}</button><button class="icon" data-act="quit" aria-label="Stop for now">${ic("x")}</button></div><div class="dial"><div class="center"><b class="num" role="timer"></b><span class="say"></span></div></div><div class="adjust">${btn("less","less",0,"One minute shorter","")}<p class="next" aria-live="polite"></p>${btn("more","more",0,"One minute longer","")}</div>
  <div class="ctl"><button data-act="back" aria-label="Previous exercise">${ic("prev")}</button><button class="main" data-act="pause" aria-label="Pause">${ic("pause",32)}</button><button data-act="skip" aria-label="Next exercise">${ic("next")}</button></div></div></div>`,
 finish:()=>{const r=result,rows=r.rows.map(([a,m])=>`<p><b>${m} min</b><span>${a}</span></p>`).join(""),h=r.ask;
  return `<div class="pad finish rise"><h1 style="--i:0">${r.full?"Beautifully done":r.short?"That was quick":"Good, that counts"}</h1><p class="soft" style="--i:0">${tidy(r.line)}</p><div class="dial"><div class="center"><b class="num">${r.min}</b><span class="soft">minute${r.min===1?"":"s"}</span></div>${r.streak?`<p class="gap">${run(r.streak)}</p>`:""}${r.done?'<img class="press" src="img/tick.webp" alt="">':""}</div><div style="--i:1">${stamps()}</div><div class="worked" style="--i:2">${rows}</div>
  ${h?`<div class="habit" style="--i:3"><p>You’ve made ${EX[h.k].n.toLowerCase()} ${h.d<0?"shorter":"longer"} three times running. Keep it at ${mins(h.s)}${each(h.k)}?</p><div><button class="ghost" data-act="keep">Yes, keep it</button><button class="ghost" data-act="forget">No, thanks</button></div></div>`:""}
  <div style="--i:3"><p>How did it feel?</p><div class="felt" role="group" aria-label="How did it feel?">${["Too easy","About right","Too hard"].map(k=>`<button class="ghost" data-felt="${k}" aria-pressed="false">${k}</button>`).join("")}</div><p class="soft reply" role="status"></p></div><button class="pill push" style="--i:4" data-act="home">Done</button></div>`},
 /* the way in to the flexibility check: on first opening, every two weeks after, and whenever he likes */
 invite:()=>{const first=!M.tests.length,p=part();return `<div class="pad invite rise"><h1 style="--i:0">${p?"Pick up where you left off":first?"Let’s find your starting point":"Let’s see how far you’ve come"}</h1><p class="soft" style="--i:1">${first?"Six gentle checks, about four minutes. They show where you’re tightest, and your journey is built around that.":"The same six checks as last time. Do them before you stretch, so it’s a fair comparison."}</p><div class="dial"><div class="center"><b class="num">${p?TEST.length-STEPS[p.at].n:TEST.length}</b><span class="soft">${p?"to go":"checks"}</span></div></div><p class="soft small" style="--i:2">Ease into each one, and stop if anything hurts</p><button class="pill" style="--i:3" data-act="begin">${p?"Carry on":"Begin"}</button>${blank()&&!p?`<div class="pair" style="--i:4"><button class="later" data-act="later">Not now</button><button class="later" data-act="copy">Load a saved copy</button></div>`:`<button class="later" style="--i:4" data-act="later">Not now</button>`}</div>`},
 copy:copyPage,
 test:()=>`<div class="session"><div class="stage"><video muted playsinline></video><video muted playsinline></video></div><div class="panel"><div class="steps" aria-hidden="true">${TEST.map(()=>"<i></i>").join("")}</div><div class="ask"></div></div></div>`,
 /* how far he's come, three ways: the checks, the streak and the stages. just: straight after finishing a check */
 progress:()=>`<div class="pad progress rise">${just?"":`<button class="icon" data-act="home" aria-label="Back">${ic("back")}</button><button class="icon keep" data-act="copy" aria-label="Save or load a copy of your results">${ic("keep")}</button>`}<header style="--i:0"><h1></h1><p class="soft"></p></header>${just?"":seg("tab",Object.keys(TABS),tab,"Progress",v=>TABS[v])}<div class="dial" style="--i:2"><div class="center"></div></div><div class="under" style="--i:3"></div>
  <div class="tail" style="--i:4">${just?`<button class="pill" data-goal="journey">${M.tests.length===1?"Start my journey":"Carry on my journey"}</button>`:`<div class="due"><span class="soft">${!M.tests.length?"Six checks, four minutes":daysToTest()?`Next check ${inDays(daysToTest())}`:"Your check is due"}</span><button class="pill ${M.tests.length&&daysToTest()?"ghost":""}" data-act="check">${M.tests.length?"Retest now":"Take the check"}</button></div>`}</div></div>`};
/* what the finish screen says about the streak */
function story(s,again){const d=daysToTest(),n=s.n,next=nextMark(n),soon=M.tests.length&&d<=3?d?` Your next flexibility check is ${inDays(d)}.`:" Your flexibility check is ready.":"";
 if(!s.done)return"Stretch for a minute or more to earn today’s tick.";
 if(again)return"Today already has its tick. This one’s a bonus."+soon;
 if(n<2)return"Your first tick. See you tomorrow."+soon;
 if(MARKS.includes(n))return({3:"Three days. It’s becoming a habit.",7:"Seven days. That’s your first full week.",14:"Fourteen days. Two weeks of looking after yourself.",30:"Thirty days. This is just what you do now.",100:"One hundred days. Remarkable.",365:"A year of days. Extraordinary."}[n]||`${n} days. That’s worth being proud of.`)+soon;
 const k=next-n;return(k<=7?`${k} more day${k>1?"s take":" takes"} you to ${next}.`:"Every one of these adds up.")+soon}

/* ---------- progress ---------- */
const TABS={flex:"Flexibility",streak:"Streak",stage:"Stage"};
let area="all",just=false,tab="flex",opened1=[],rose=false;
const when=t=>new Date(t).toLocaleDateString("en-GB",{day:"numeric",month:"long"});
/* one line through every check, for the area picked */
function chart(){const t=M.tests.slice(-40),v=t.map(x=>score(x)[area]);if(v.length<2)return`<p class="soft first">Each check adds a point here, so you can watch the line climb</p>`;
 const w=346,h=92,lo=Math.max(0,Math.min(...v)-12),hi=Math.min(100,Math.max(...v)+12),x=i=>14+i*(w-28)/(v.length-1),y=n=>h-16-(n-lo)/(hi-lo||1)*(h-36),n=v.length-1,p=v.map((n,i)=>`${x(i).toFixed(1)},${y(n).toFixed(1)}`);
 return`<svg class="line" viewBox="0 0 ${w} ${h}" role="img" aria-label="${area==="all"?"Overall":AREA[area]} score over ${v.length} checks, from ${v[0]} to ${v[n]}"><path d="M${p[0]} L${p.join(" L")} L${x(n)},${h} L${x(0)},${h}Z" class="wash"/><polyline points="${p.join(" ")}" pathLength="1"/>${v.length<=16?v.slice(0,-1).map((n,i)=>`<circle cx="${x(i)}" cy="${y(n)}" r="3"/>`).join(""):""}<circle cx="${x(n)}" cy="${y(v[n])}" r="5" class="now"/></svg><p class="ends soft"><span>${when(t[0].at)}</span><span>${dayNo(t[n].at)===dayNo()?"Today":when(t[n].at)}</span></p>`}
/* what changed, in the words he answered with */
function words(){const n=M.tests.length;if(n<2)return"";const a=M.tests[0],b=lastTest(),d=score(b)[area]-score(a)[area];if(area==="all")return d>0?`Up ${d} since ${when(a.at)}.`:d<0?`Down ${-d} since ${when(a.at)}. It varies from day to day.`:`The same as on ${when(a.at)}.`;
 return TEST.filter(c=>c.a===area).map(c=>{const x=c.o[level(c.id,a)].toLowerCase(),y=c.o[level(c.id,b)].toLowerCase();return`${c.n}: ${x===y?`still ${y}`:`${x}, now ${y}`}.`}).join(" ")}
const PAGE={
 flex(){const n=M.tests.length;if(!n)return{h:"Your journey starts here",p:"Take the flexibility check to see where you’re tightest.",c:`<b class="num">6</b><span class="soft">checks</span>`,u:""};
  const now=score(lastTest()),was=score(M.tests[0]),up=now.all-was.all,t=inOrder(tightest()).map(a=>small(AREA[a]));
  const got=opened1.length?`<div class="got"><span class="pics">${opened1.slice(0,4).map(thumb).join("")}</span><p>Now within reach<small>${both(opened1.length>3?[...opened1.slice(0,2).map(k=>EX[k].n),`${opened1.length-2} more`]:opened1.map(k=>EX[k].n))}</small></p></div>`:"";
  return{h:just&&rose?`You’ve reached ${STAGES[stage()].n}`:n===1?"This is your starting point":up>0?"You’re moving further":up<0?"A little tighter than day one":"Holding steady",p:just&&rose?`${STAGES[stage()].t}. ${STAGES[stage()].c}`:t.length>2?`Your ${both(t)} are equally tight, so they take turns.`:t.length?`Tightest in your ${both(t)}, so ${t.length>1?"they get":"that gets"} extra time.`:"You’re evenly spread, so your sessions are too.",c:dialText(),
   u:`${just&&got?got:chart()}${n>1&&!(just&&got)?`<p class="words soft">${tidy(words())}</p>`:""}<div class="rows">${Object.keys(AREA).map(a=>`<button data-area="${a}" aria-pressed="${area===a}"><span>${AREA[a]}</span><span><b>${now[a]}</b>${n>1&&now[a]!==was[a]?`<em>${now[a]>was[a]?"+":"−"}${Math.abs(now[a]-was[a])}</em>`:""}</span></button>`).join("")}</div>`}},
 streak(){const s=streak(),all=days().size,m=Math.round(M.log.reduce((t,l)=>t+(l.secs||0),0)/60),k=nextMark(s.n)-s.n;return{h:s.n?s.risk?"Stretch today to keep it going":s.n>1&&s.n>=M.best?"Your best streak yet":"Keep it going":"Start a streak today",p:s.n?`${k} more day${k===1?"":"s"} to ${nextMark(s.n)}. One day off is fine, two in a row ends it.`:"A minute or more earns the day’s tick. One day off is fine, two in a row ends it.",c:`<b class="num">${s.n}</b><span class="soft">day${s.n===1?"":"s"} in a row</span>`,
  u:`${stamps(5)}<div class="worked"><p><b>${M.best}</b><span>best streak</span></p><p><b>${all}</b><span>tick${all===1?"":"s"} in all</span></p><p><b>${m<120?m:Math.round(m/60)}</b><span>${m<120?`minute${m===1?"":"s"}`:"hours"} stretched</span></p></div>`}},
 stage(){const n=stage(),w=within().length,x=nextStep();return{h:`${STAGES[n].n}, ${STAGES[n].t.toLowerCase()}`,p:STAGES[n].c,c:`<b class="num kanji" lang="ja">${STAGES[n].s}</b><span class="soft">${w} of ${TWO.length} full versions</span>`,
  u:`<ol class="stages">${STAGES.map((g,i)=>`<li class="${i===n?"now":i<n?"done":""}"><b lang="ja">${g.s}</b><span>${g.n}<small>${g.t}</small></span><em>${i===n?"You’re here":i<n?"Reached":`At ${Math.ceil(TWO.length*RUNG[i-1])} of ${TWO.length}`}</em></li>`).join("")}</ol><p class="soft goal">${!M.tests.length?"Take the flexibility check to find your stage":x?`Reach “${x.c.o[x.n].toLowerCase()}” on the ${x.c.n.toLowerCase()} check to bring in ${both(x.got.slice(0,2).map(k=>EX[k].n.toLowerCase()))}`:"Every full version is within reach"}</p>`}}};
function page(){const x=PAGE[tab]();$("header h1",app).textContent=x.h;$("header p",app).textContent=tidy(x.p);$(".center",app).innerHTML=x.c;$(".under",app).innerHTML=x.u;$(".progress",app).dataset.tab=tab}
const dialText=()=>`<b class="num"></b><span class="soft">${M.tests.length>1?`${score(M.tests[0])[area]} at first`:area==="all"?"out of 100":AREA[area].toLowerCase()}</span>`;
/* the arc for each page. For the checks, a red mark shows where he started. */
function aim(){const b1=()=>[{f0:0,f1:D.head,a:.95}];bandsFn=b1;mark=null;
 if(tab!=="flex"){const s=streak().n;T.head=T.lit=tab==="streak"?s/nextMark(s):within().length/TWO.length;if(!T.head)D.hot=0;return}
 if(!M.tests.length){T.head=T.lit=D.hot=0;return}
 const b=score(lastTest())[area]/100,a=M.tests.length>1?score(M.tests[0])[area]/100:null;mark=a;T.head=T.lit=b;
 if(a!=null&&a<b)bandsFn=()=>[{f0:0,f1:Math.min(a,D.head),a:.42},{f0:a,f1:D.head,a:.95}];
 const n=$(".num",app),f=()=>{if(mode!=="progress"||!n.isConnected)return;const go=Math.abs(T.head-D.head)>.004;n.textContent=Math.round((go?D.head:b)*100);if(go)requestAnimationFrame(f)};f()}

/* ---------- moving between screens ---------- */
function bands(t=turnsOf(plan)){const F=focus(),tot=t.reduce((s,x)=>s+x.s,0);let f=0;return t.map(x=>{const f0=f,f1=f+=x.s/tot;return{f0,f1,t0:f0,t1:f1,a:!F.share||F.has(x.k)?.95:.42,gap:1}})}
function redraw(flash){const n=bands();bandsFn=()=>n;const m=total(turnsOf(plan)),g=needs();$(".num",app).textContent=m;$(".peek",app).innerHTML=peek();$(".how",app).textContent=STYLES[M.style];$(".sum",app).textContent=`${m} minutes in all${g.length?`. You’ll need ${both(g)}.`:""}`;$(".sheet ol",app).innerHTML=plan.map(row).join("");$(".switch",app).setAttribute("aria-checked",M.easy);$(".lead",app).textContent=lead();$("[data-act=start]",app).disabled=!plan.length;
 if(flash&&!CALM){D.band=.2;D.gap=0;const t0=performance.now(),f=()=>{if(mode!=="today")return sweep=-1;sweep=(performance.now()-t0)/600;sweep<1.1?requestAnimationFrame(f):sweep=-1};f()}}
function setDial(s){mark=inner=null;D.breath=0;T.warn=0;pulses=[];track=s==="today"||s==="invite"||s==="test"?0:1;T.a=1;T.gap=1;T.hot=0;D.hot=0;T.band=1;
 const plain=()=>[{f0:0,f1:D.head,a:.95}];
 if(s==="home"){const n=streak().n;bandsFn=plain;D.band=1;D.gap=0;D.head=D.lit=0;T.head=T.lit=n/nextMark(n);}
 if(s==="today"){T.head=T.lit=0;redraw()}
 if(s==="session"){D.band=0;bandsFn=()=>[{f0:0,f1:D.head,a:phase==="ready"?.45:.95}];D.hot=1}
 if(s==="finish"){bandsFn=plain;D.head=D.lit=0;T.head=T.lit=1}
 if(s==="invite"){D.band=0;D.gap=T.gap=2;const p=part(),n=p?STEPS[p.at].n:0;bandsFn=()=>TEST.map((_,i)=>({f0:i/6,f1:(i+1)/6,a:i<n?.95:.42,gap:1}))}
 if(s==="test")T.a=0;
 if(s==="copy"){const n=streak(found?found.data:M).n;bandsFn=plain;D.band=1;D.gap=0;D.head=D.lit=0;T.head=T.lit=n/nextMark(n)}
 if(s==="progress"){D.a=Math.min(D.a,.3);D.head=D.lit=0;D.gap=T.gap=0;page();aim()}}
function go(s){clearInterval(timer);if(s==="today")getPlan();app.className=s;app.innerHTML=V[s]();mode=s;setDial(s);place();
 if(s==="finish"&&!CALM){const t0=performance.now(),f=()=>{if(mode!=="finish")return sweep=-1;const t=(performance.now()-t0-900)/1100;sweep=t<0?-1:t;D.breath=clamp(1-Math.abs(t-.5)*1.4);t<1.3?requestAnimationFrame(f):(sweep=-1,D.breath=0)};f()}}

/* ---------- session ---------- */
let turns=[],i=0,phase="ready",left=0,paused=false,timer=null,vid=0,half=0,breathT=0,said=false,noteT=0,whole=0,spent={},carry=0,kept=0,result=null,before=null;
const pulse=(c,d=1100)=>{if(!CALM)pulses.push({t:performance.now(),d,c})};
function begin(t,at=0,rest=0,sp={}){unlock();awake();turns=t;spent=sp;carry=rest;paused=false;vid=0;go("session");inner=bands(turns);enter(at,"ready");let l=performance.now();
 timer=setInterval(()=>{const n=performance.now(),d=Math.min((n-l)/1000,1);l=n;if(paused)return;const s=d*SPEED,t=turns[i],a=EX[t.v].a;left-=s;breathT+=d;spent[a]=(spent[a]||0)+s;if(phase==="work"){t.did=(t.did||0)+s;if(left<t.s/2)half+=d}
  if(left<=0)return step(1);const w=Math.ceil(left);if(w!==whole){whole=w;if(w<=COUNT)count()}if(n-kept>2000)keep();frame()},50)}
/* three, two, one: a soft note, a kick of the number and a ring */
function count(){sound("count");pulse(phase==="ready"?IVO:GOLD,650);const n=$(".num",app);n.classList.remove("tick");void n.offsetWidth;n.classList.add("tick")}
function keep(){if(mode!=="session")return;kept=performance.now();M.going={day:today(),at:Date.now(),turns,i,left:phase==="work"?left:carry||turns[i].s,spent};save()}
function enter(n,ph){i=n;phase=ph;const t=turns[i],e=EX[t.v];left=ph==="ready"?t.gap:t.s;if(ph==="work"&&carry){left=Math.max(5,Math.min(carry,t.s));carry=0}whole=Math.ceil(left);half=0;breathT=0;said=left<=LAST;T.warn=0;
 const ready=ph==="ready";app.classList.toggle("ready",ready);
 if(ready){if(n>0)sound("end")}else{pulse(IVO);sound("go")}
 if(ready)$(".ttl",app).innerHTML=`<div class="swap"><h1>${e.n}</h1><p class="soft">${e.c}</p></div>`;
 noteT=0;label();show(t);const c=$(".easier",app);c.hidden=!EX[t.k].easy;c.textContent=t.v===t.k?"Easier version":"Full version";$(".gear",app).textContent=e.g?`With ${GEAR[e.g]}`:"";for(const x of turns.slice(i+1,i+3))clipUrl(x.v);keep();frame()}
/* A held stretch plays its way in once, then goes round from there, breathing. A moving one goes round whole. */
function show(t){const from=EX[t.v].k==="s"?SETTLE:0,vs=app.querySelectorAll("video"),key=t.v+t.side;let v=vs[vid];
 if(v.dataset.key!==key){v.pause();v.classList.remove("on");vid=1-vid;v=vs[vid];v.dataset.key=key;v.classList.toggle("flip",t.side===2);clipUrl(t.v).then(u=>{if(!u||v.dataset.key!==key||v!==vs[vid])return;v.src=u;v.classList.add("on");if(!paused)v.play().catch(()=>{})})}
 v.loop=!from;v.onended=from?()=>{v.currentTime=from;if(!paused)v.play().catch(()=>{})}:null;if(!paused&&v.src)v.play().catch(()=>{});place()}
function frame(){const t=turns[i],e=EX[t.v],tot=phase==="ready"?t.gap:t.s,c=clock(left),n=$(".num",app);if(n.dataset.c!==c){n.innerHTML=c;n.dataset.c=c}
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
 $(".next",app).innerHTML=`<b>${time}</b><span class="soft">${note||(nx?"Next: "+(nx.e===t.e?"other side":EX[nx.v].n):"Last one")}</span>`;
 $("[data-act=less]",app).disabled=t.s<=MIN||(phase==="work"&&left-60<LAST);$("[data-act=more]",app).disabled=t.s>=MAX}
function changed(){const b=bands(turns);if(b.length===inner.length)inner.forEach((x,k)=>{x.t0=b[k].f0;x.t1=b[k].f1});else inner=b;noteT=performance.now()+2600;label(`Session is now ${total(turns)} min`);keep();frame()}
/* a minute on or off. On the first side both sides change together; on the second only that side does. */
function adjust(d){const t=turns[i],s=t.s+d*60;if(s<MIN||s>MAX||(d<0&&phase==="work"&&left-60<LAST))return;
 turns.forEach((x,k)=>{if(x.e===t.e&&k>=i)x.s=s});if(phase==="work"){left+=d*60;whole=Math.ceil(left);if(left>LAST){said=false;T.warn=0}}changed()}
function swapNow(){const t=turns[i],first=turns.findIndex(x=>x.e===t.e),items=turns.filter((x,k)=>turns.findIndex(y=>y.e===x.e)===k).map(x=>[x.k,x.s]),k=another(t.k,items,have());if(!k)return;
 M.passed[t.k]=(M.passed[t.k]||0)+1;const s=M.pref[k]||60;turns=[...turns.slice(0,first),...turnsOf([[k,s,s]]).map(x=>({...x,e:t.e,gap:x.side===2?SWAP:first?GAP:FIRST})),...turns.filter((x,n)=>n>=first&&x.e!==t.e)];carry=0;enter(first,"ready");changed()}
/* the easier version or the full one, for this exercise from now on */
function flip(k){M.mode[k]=full(k)?"easy":"full"}
function verNow(){const t=turns[i];flip(t.k);const v=ver(t.k);if(turns.some(x=>x.e!==t.e&&x.v===v))return swapNow();turns.forEach(x=>{if(x.e===t.e)x.v=v});carry=0;enter(i,"ready")}
function pause(p){paused=p;const b=$("[data-act=pause]",app);if(!b)return;b.innerHTML=ic(p?"play":"pause",32);b.setAttribute("aria-label",p?"Resume":"Pause");const v=app.querySelectorAll("video")[vid];if(p){v.pause();keep()}else{unlock();v.play().catch(()=>{})}}
function stop(){clearInterval(timer);sleep();setTimeout(()=>{if(mode!=="session"&&mode!=="test"&&mode!=="invite")dropClips()},800)}
/* Writes a session down, finished or not, if there was at least a minute of it. What's logged is time done, not time planned. */
function bank(g){const all=Object.values(g.spent).reduce((a,b)=>a+b,0);if(all<60)return;M.log.push({at:g.at||Date.now(),day:today(new Date(g.at||Date.now())),secs:Math.round(all),areas:g.spent,keys:[...new Set(g.turns.filter(t=>t.did>=30).map(t=>t.v||t.k))]});M.log=M.log.slice(-1500);M.opened=M.opened.filter(k=>!g.turns.some(t=>t.v===k&&t.did>=30))}
function finish(){const planned=secs(turns),all=Object.values(spent).reduce((a,b)=>a+b,0),min=Math.max(1,Math.round(all/60));
 let rows=Object.entries(spent).map(([a,s])=>[AREA[a],Math.round(s/60)]).filter(x=>x[0]&&x[1]>0).sort((a,b)=>b[1]-a[1]);if(rows.length>3)rows=rows.slice(0,2);const rest=min-rows.reduce((s,x)=>s+x[1],0);if(rows.length&&rest>0)rows.length>2?rows[2][1]+=rest:rows.push(["Everything else",rest]);if(rows.length>1&&rest<0)rows[0][1]+=rest;
 const again=stretched();const ask=learn(turns.filter((t,k)=>t.did>=30&&turns.findIndex(x=>x.e===t.e)===k));bank({spent,turns});M.going=null;M.plan=null;before={nudge:M.nudge,ease:M.ease};
 const s=streak();result={min,rows,ask,full:all>=planned*.8,short:all<60,streak:s.n,done:s.done,line:story(s,again)};save();stop();sound("done");go("finish")}
/* ---------- the flexibility check, one question at a time ---------- */
const part=()=>M.part&&M.part.day===today()&&M.part.at>0&&M.part.at<STEPS.length?M.part:null;
let ans={},at=0,busy=0;
/* where the app opens: the check when it's due, unless it was put off in the last couple of days, otherwise today */
function land(){if(M.going&&M.going.day!==today()){bank(M.going);M.going=null;save()}
 const due=!daysToTest()&&!going()&&dayNo()-M.asked>=2;go(due||part()&&dayNo()!==M.asked?"invite":"home");if(mode==="invite")clipUrl(TEST[0].k)}
function startTest(){unlock();awake();const p=part();ans=p?p.ans:{};at=p?p.at:0;paused=false;vid=0;go("test");ask()}
function ask(){busy=0;const x=STEPS[at],{c,side}=x,k=keyOf(x),prev=lastTest(),was=prev?prev.ans[k]:null,q=typeof c.q==="function"?c.q(side):c.q;
 app.querySelectorAll(".steps i").forEach((e,i)=>{e.className=i<x.n?"on":i===x.n?"now":""});
 $(".ask",app).innerHTML=`<div class="top"><div class="ttl swap"><p class="soft small">${AREA[c.a]}, check ${x.n+1} of ${TEST.length}</p><h1>${c.n}</h1><p class="soft">${q}</p></div><button class="icon" data-act="stoptest" aria-label="Stop for now">${ic("x")}</button></div><div class="levels swap" role="group" aria-label="Your answer">${c.o.map((o,i)=>`<button class="ghost" data-level="${i}" aria-pressed="${ans[k]===i}"><span>${o}</span>${was===i?"<small>Last time</small>":""}</button>`).join("")}</div><button class="later" data-act="backtest" ${at?"":"disabled"}>Back</button>`;
 show({v:c.k,side:side&&!c.noflip&&side!==(c.drawn||"left")?2:1});const nx=STEPS[at+1];if(nx)clipUrl(nx.c.k)}
function answer(i,b){if(busy)return;busy=1;ans[keyOf(STEPS[at])]=i;[...b.parentElement.children].forEach(x=>x.setAttribute("aria-pressed",x===b));
 setTimeout(()=>{if(mode!=="test")return;if(++at<STEPS.length){M.part={day:today(),at,ans};save();return ask()}const was=M.tests.length?stage():9;opened1=saveTest(ans);rose=stage()>was;stop();sound("done");just=true;area="all";tab="flex";go("progress")},CALM?150:420)}
function fresh(items){if(M.going){bank(M.going);M.going=null}another.seen.clear();begin(turnsOf(items))}

/* ---------- taps ---------- */
const focusOn=(act,n)=>$(`.sheet li:nth-child(${+n+1}) [data-act=${act}]`,app)?.focus({preventScroll:true});
app.addEventListener("click",ev=>{const b=ev.target.closest("[data-set],[data-act],[data-goal],[data-felt],[data-level],[data-area]");if(!b||b.disabled)return;const{set,v,act,n,goal}=b.dataset;
 if(set){const g=b.parentElement;g.style.setProperty("--at",[...g.children].indexOf(b));[...g.children].forEach(x=>x.setAttribute("aria-pressed",x===b));if(set==="tab"){tab=v;area="all";page();place();return aim()}M[set]=set==="len"?+v:v;newPlan();return redraw(true)}
 if(goal){if(goal==="journey"&&!M.tests.length){go("invite");return clipUrl(TEST[0].k)}M.goal=goal;save();return go("today")}
 if(b.dataset.level)return answer(+b.dataset.level,b);
 if(b.dataset.area){area=area===b.dataset.area?"all":b.dataset.area;page();return aim()}
 if(act==="journey"||act==="streak"){just=false;opened1=[];rose=false;area="all";tab=act==="streak"?"streak":"flex";return go("progress")}
 if(act==="check"){go("invite");clipUrl(TEST[0].k)}
 if(act==="begin")startTest();
 if(act==="later"||act==="stoptest"){M.asked=dayNo();save();stop();go("home")}
 if(act==="backtest"&&at&&!busy){at--;ask()}
 if(b.dataset.felt){Object.assign(M,before);const f=b.dataset.felt,d=feel(f),all=!TWO.some(k=>!full(k)),none=!TWO.some(full);save();[...b.parentElement.children].forEach(x=>x.setAttribute("aria-pressed",x===b));
  $(".reply",app).textContent=f==="About right"?"Good. It stays as it is.":f==="Too easy"?(d>0?"More full versions come in from next time.":all?"You’re on every full version. Try longer holds, or Samurai.":"Noted. Say it a couple more times and it steps up."):(d<0?"More easier versions come in from next time.":none?"These are the easiest versions. The minus button shortens any of them.":"Noted. Say it once more and it eases off.");return}
 if(act==="list"){app.classList.add("open");$(".sheet .icon",app).focus({preventScroll:true})}
 if(act==="shut"){app.classList.remove("open");$(".peek",app).focus({preventScroll:true})}
 if(act==="row"){row1=row1===+n?-1:+n;redraw();focusOn("row",n);if(row1>=0)$(".sheet li.on",app).scrollIntoView({block:"nearest"})}
 if(act==="easy"){M.easy=!M.easy;untwin();save();redraw()}
 if(act==="start"&&plan.length)fresh(plan);
 if(act==="rescue"){M.goal="journey";const r=rescue(have());if(r[0][0])fresh(r)}
 if(act==="resume"){const g=going();if(g)begin(g.turns,g.i,g.left,g.spent)}
 if(act==="less"||act==="more"){const d=act==="more"?1:-1;if(n==="")adjust(d);else{const x=plan[+n],s=x[1]+d*60;if(s>=MIN&&s<=MAX){x[1]=s;save();redraw();focusOn(act,n)}}}
 if(act==="ver"){if(n==="")verNow();else{flip(plan[+n][0]);untwin(+n);save();redraw();focusOn(act,n)}}
 if(act==="swap"){if(n==="")swapNow();else{const k=another(plan[+n][0],plan,have());if(k){M.passed[plan[+n][0]]=(M.passed[plan[+n][0]]||0)+1;const s=M.pref[k]||Math.min(plan[+n][1],EX[k].k==="s"?120:60);plan[+n]=[k,s,s];M.plan.items=plan;save();redraw();focusOn(act,n)}}}
 if(act==="pause")pause(!paused);if(act==="skip"){step(2)}if(act==="back")step(-1);
 if(act==="quit"){keep();if(Object.values(spent).reduce((a,b)=>a+b,0)<20)M.going=null;save();stop();go("home")}
 if(act==="keep"||act==="forget"){const h=result.ask;if(act==="keep")M.pref[h.k]=h.s;delete M.habit[h.k];save();$(".habit",app).innerHTML=`<p>${act==="keep"?`Done. ${EX[h.k].n} is now ${mins(h.s)}${each(h.k)}.`:"No problem, nothing changes."}</p>`}
 if(act==="copy"){copyFrom=mode;found=null;loaded=false;return go("copy")}
 if(act==="uncopy")go(found?(found=null,"copy"):copyFrom);
 if(act==="savecopy")saveCopy();if(act==="pickcopy")pickCopy();if(act==="loadcopy")loadCopy();
 if(act==="home")go("home")});
addEventListener("keydown",e=>{if(e.key==="Escape")app.classList.remove("open")});
/* a tap skips the intro, and only that: it mustn't also press whatever appears under the finger */
let skipT=0;addEventListener("pointerdown",()=>{if(mode==="open"&&!opened&&openT>.25){skipT=performance.now();reveal()}else skipT=0});
addEventListener("click",e=>{if(skipT&&performance.now()-skipT<1500){e.stopPropagation();e.preventDefault()}skipT=0},true);
new ResizeObserver(()=>{if(cv.clientWidth===W&&cv.clientHeight===H)return;fit();mode==="open"?spot():place(true)}).observe(cv);
addEventListener("online",()=>{tries=0;saveClips()});addEventListener("offline",note);
/* coming back after a minute or more plays the intro again, like opening the app afresh */
let away=Date.now(),newer=false,begun=false;
document.addEventListener("visibilitychange",()=>{if(document.hidden){away=Date.now();if(mode==="session"){pause(true);keep()}else if(newer&&!["finish","test","copy"].includes(mode))location.reload()}else if(mode==="session")awake();else if(mode==="test"){awake();app.querySelectorAll("video")[vid].play().catch(()=>{})}else if(["home","today","invite","progress"].includes(mode)&&(Date.now()-away>6e4||M.plan&&M.plan.day!==today()))playOpening()});

fit();playOpening();requestAnimationFrame(t=>{last=t;draw(t)});
/* Everything heavy waits until the intro has finished, so nothing competes with it. */
function shown(){if(begun)return;begun=true;fetchCues();saveClips();
// Registering also checks for updates. Skip that when offline and already installed: on iPhone it may be
// what triggers the "Turn Off Airplane Mode" prompt.
if("serviceWorker"in navigator&&(navigator.onLine||!navigator.serviceWorker.controller))navigator.serviceWorker.register("sw.js").catch(()=>{});
// A new version has arrived: switch to it once the app is put away, never while it is being looked at
if(navigator.serviceWorker?.controller)navigator.serviceWorker.addEventListener("controllerchange",()=>newer=true);
navigator.storage?.persist?.().catch(()=>{})}
