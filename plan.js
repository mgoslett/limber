"use strict";
/* What the app remembers, and how it builds a session. No screen code here. */
const AREA={hips:"Hips",legs:"Legs",back:"Back",shoulders:"Neck and shoulders"};
/* what today can be about; pic is the drawing shown beside it */
const GOALS={journey:{n:"My journey"},hips:{n:"Hips",pic:"butterfly"},legs:{n:"Legs",pic:"half-split"},back:{n:"Back",pic:"cobra"},shoulders:{n:"Neck and shoulders",pic:"neck-tilt"},desk:{n:"Undo the desk",pic:"half-kneeling-hip-stretch"},all:{n:"Whole body",pic:"downward-dog"}};
const STYLES={Zen:"Long, quiet holds",Dojo:"Mostly holds, some movement",Samurai:"Keeps you moving"};
const MIN=60,MAX=300,FIRST=5,GAP=10,SWAP=8;
const today=(d=new Date())=>`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
/* len, style, goal: last choices. easy: whether easy mode is on. mode: exercises he’s set to "easy" or "full" himself. nudge, ease: how he says it feels.
   pref: times he’s asked to keep. habit: runs of the same change. passed: how often an exercise is swapped out. log: sessions done. plan: today’s list.
   going: a session cut short. tests: every flexibility check, oldest first. part: a check half done today. asked: the day the check was last put off. best: longest streak.
   opened: full versions the last check brought within reach that he hasn’t tried yet. copied: when he last saved a copy of all this */
const FRESH=()=>({len:15,style:"Dojo",goal:"journey",easy:true,mode:{},nudge:0,ease:0,pref:{},habit:{},passed:{},log:[],plan:null,going:null,tests:[],part:null,asked:0,best:0,opened:[],copied:0});
const M={};
/* Takes in what was stored, from the phone or from a saved copy, by this version or an earlier one. Both come through here, so a copy ages as well as the phone does. */
function take(d){for(const k in M)delete M[k];Object.assign(M,FRESH(),d);
 /* names used by earlier versions */
 M.style={Calm:"Zen",Standard:"Dojo",Dynamic:"Samurai"}[M.style]||M.style;if(!STYLES[M.style])M.style="Dojo";if(!GOALS[M.goal])M.goal="journey";
 for(const l of[...M.log.map(x=>x.areas),M.going&&M.going.spent])if(l&&l.spine){l.back=(l.back||0)+l.spine;delete l.spine}}
take(read());
function read(){try{return JSON.parse(localStorage.getItem("limber"))||{}}catch{return {}}}
function save(){try{localStorage.setItem("limber",JSON.stringify(M))}catch{}}

/* items are [exercise, seconds per side, seconds it was first given]. Each becomes one or two turns; v is the version to show. */
const turnsOf=items=>items.flatMap(([k,s,o],e)=>Array.from({length:EX[k].sides},(_,i)=>({k,v:ver(k),e,s,o,side:EX[k].sides>1?i+1:0,gap:i?SWAP:e?GAP:FIRST})));
const secs=t=>t.reduce((s,x)=>s+x.s+x.gap,0),total=t=>Math.round(secs(t)/60);

/* Days as whole numbers, so they can be counted whatever the clocks do */
const dayNo=(t=Date.now())=>{const d=new Date(t);return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
const spentOf=g=>Object.values(g.spent||{}).reduce((a,b)=>a+b,0);
function days(m=M){const s=new Set([...m.log,...m.tests].map(x=>dayNo(x.at)));if(m.going&&m.going.at&&spentOf(m.going)>=60)s.add(dayNo(m.going.at));return s}
/* The streak counts days stretched. One day off doesn't break it; two in a row do. Today only counts against it once it's over. */
function streak(m=M,t=dayNo()){const s=days(m),done=s.has(t);let d=done?t:t-1,n=0,miss=0;for(;;d--){if(s.has(d)){n++;miss=0}else if(++miss>1)break}
 if(n>m.best)m.best=n;return{n,done,risk:n>0&&!done&&!s.has(t-1)}}
const MARKS=[3,7,14,21,30,50,75,100,150,200,300,365],nextMark=n=>MARKS.find(m=>m>n)||Math.ceil((n+1)/100)*100;
/* The week's card: whole weeks, Monday to Sunday, ending with this one */
function card(weeks=1){const s=days(),t=dayNo(),mon=t-(new Date().getDay()+6)%7-7*(weeks-1),first=s.size?Math.min(...s):t;return Array.from({length:7*weeks},(_,i)=>{const d=mon+i;return{l:"MTWTFSS"[i%7],on:s.has(d),now:d===t,later:d>t,before:d<first}})}

/* ---------- the flexibility check ---------- */
const EVERY=14;
const STEPS=TEST.flatMap((c,n)=>c.both?[{c,n,side:"left"},{c,n,side:"right"}]:[{c,n,side:""}]),keyOf=x=>x.c.id+x.side;
const lastTest=()=>M.tests[M.tests.length-1],avg=a=>a.reduce((x,y)=>x+y,0)/a.length,sidesOf=c=>c.both?["left","right"]:[""];
/* Each answer is worth 20 to 100. An area is the average of its checks, and the whole score is the average of the areas. */
function score(t){const o={};for(const a in AREA)o[a]=Math.round(avg(TEST.filter(c=>c.a===a).map(c=>avg(sidesOf(c).map(s=>(t.ans[c.id+s]+1)*20)))));o.all=Math.round(avg(Object.keys(AREA).map(a=>o[a])));return o}
/* one check's answer, taking the tighter side. Before the first check, assume fairly tight. */
const level=(id,t=lastTest())=>{if(!t)return 1;const c=TEST.find(c=>c.id===id);return Math.min(...sidesOf(c).map(s=>t.ans[id+s]))};
const daysToTest=()=>M.tests.length?Math.max(0,dayNo(lastTest().at)+EVERY-dayNo()):0;
function tightest(){if(!M.tests.length)return[];const s=score(lastTest()),k=Object.keys(AREA),lo=Math.min(...k.map(a=>s[a]));return lo===Math.max(...k.map(a=>s[a]))?[]:k.filter(a=>s[a]===lo)}

/* ---------- easy mode ---------- */
/* Can he do the full one? His own choice for that exercise wins, then his last check, moved a little by how sessions have felt. */
const reach=(k,t=lastTest())=>!EX[k].easy||level(EX[k].need[0],t)+M.nudge>=EX[k].need[1];
const full=k=>!EX[k].easy||(M.mode[k]?M.mode[k]==="full":!M.easy||reach(k));
/* the version he'll actually be shown */
const ver=k=>full(k)?k:ver(EX[k].easy);
const MAIN=Object.keys(EX).filter(k=>!EX[k].of),TWO=MAIN.filter(k=>EX[k].easy);
const within=(t=lastTest())=>t?TWO.filter(k=>reach(k,t)):[];
/* Three stages, from the old martial arts idea of shu, ha, ri. They follow how many full versions are within reach. */
const STAGES=[{n:"Shu",s:"守",t:"Learn the form",c:"Follow each stretch as it’s shown. Easier versions stand in where you need them."},{n:"Ha",s:"破",t:"Make it your own",c:"The basics are yours. Fuller versions are taking over."},{n:"Ri",s:"離",t:"Move freely",c:"Almost everything is within reach. Keep it that way."}];
/* the share of full versions it takes to reach the second and third. Set so that adding exercises on 26 December 2026 moved nobody down. */
const RUNG=[.36,.84],stage=()=>{const p=within().length/TWO.length;return p<RUNG[0]?0:p<RUNG[1]?1:2};
/* the nearest answer that would bring something new within reach, looking in the tightest areas first */
function nextStep(){if(!M.tests.length)return null;const s=score(lastTest()),o=[];for(const c of TEST){const l=level(c.id);for(let n=l+1;n<5;n++){const got=TWO.filter(k=>EX[k].need[0]===c.id&&!reach(k)&&n+M.nudge>=EX[k].need[1]);if(got.length){o.push({c,l,n,got,w:(n-l)*30+s[c.a]-got.length*4});break}}}
 return o.sort((a,b)=>a.w-b.w)[0]||null}
/* Saves a check and says what it has brought within reach. A better answer clears any "easier, please" that depended on it. */
function saveTest(ans){const old=lastTest(),was=old?within(old):[];M.nudge=0;M.ease=0;M.tests.push({at:Date.now(),day:today(),ans});M.tests=M.tests.slice(-300);
 if(old)for(const k in M.mode)if(EX[k]&&EX[k].need&&level(EX[k].need[0])>level(EX[k].need[0],old))delete M.mode[k];
 const got=old?within().filter(k=>!was.includes(k)):[];M.opened=[...new Set([...M.opened.filter(k=>EX[k]&&reach(k)),...got])];M.part=null;M.plan=null;streak();save();return got}

/* The two areas that get extra time on his own journey: the tightest in the last check, then whichever has had least time in the past week */
function neglected(){const t={hips:0,legs:0,shoulders:0,back:0},since=Date.now()-7*864e5,w=tightest(),s=M.tests.length?score(lastTest()):null;for(const l of M.log)if(l.at>since)for(const a in t)t[a]+=l.areas[a]||0;
 return Object.keys(t).sort((a,b)=>w.includes(b)-w.includes(a)||(s?t[a]+s[a]*6-t[b]-s[b]*6:t[a]-t[b])).slice(0,2)}
/* names: for the screen, has: what counts as on target, share: how much of the session should be */
const inOrder=a=>Object.keys(AREA).filter(x=>a.includes(x)); /* so the areas are always named in the same order */
function focus(){const g=M.goal;if(g==="all")return{names:[],has:()=>false,share:0};if(g!=="journey")return{names:[GOALS[g].n],has:k=>EX[k].tag.includes(g),share:.85};
 const n=neglected();return{names:inOrder(n).map(x=>AREA[x]),has:k=>n.includes(EX[k].a),share:.6}}
function pick(keys,w){let t=0;const ws=keys.map(k=>t+=w(k)),r=Math.random()*t;return keys[ws.findIndex(x=>x>=r)]}
const usable=have=>MAIN.filter(k=>!have||have(ver(k)));

/* how much of the time is held rather than moving: held stretches get the larger share in every style but Samurai */
const STRETCH={Zen:.93,Dojo:.72,Samurai:.35};
/* Makes many random sessions that follow the rules, and keeps the one that fits best */
function build(len,style,have){
 const T=len*60,F=focus(),yest=new Set(M.log.length?M.log[M.log.length-1].keys:[]),pool=usable(have),shown=Object.fromEntries(pool.map(k=>[k,ver(k)]));
 const w=k=>(F.has(k)?F.share>.8?7:2.6:1)*(M.opened.includes(k)&&full(k)?3:1)*(yest.has(shown[k])||yest.has(k)?.25:1)/(1+(M.passed[k]||0)*.6);
 const long=k=>M.pref[k]||(EX[k].k==="s"&&(F.has(k)||style==="Zen"||!F.share&&Math.random()<.4)&&Math.random()<.65?120:60);
 let best=null,bs=-1e9;
 const t0=Date.now();for(let n=0;n<900&&(n<200||!best||Date.now()-t0<150);n++){ /* stop early on a slow phone */
  const list=[],used=new Set(),fam=new Set();let t=0;
  const add=k=>{if(!k)return;const s=long(k),v=shown[k];list.push([k,s,s]);used.add(v);for(const f of[EX[k].fam,EX[v].fam])if(f)fam.add(f);t+=EX[k].sides*s+(list.length>1?GAP:FIRST)+(EX[k].sides-1)*SWAP};
  const free=f=>pool.filter(k=>!used.has(shown[k])&&!fam.has(EX[k].fam)&&!fam.has(EX[shown[k]].fam)&&f(EX[k],k));
  add(pick(free(e=>e.warm),w));add(pick(free(e=>e.end),w));
  while(t<T-30){const st=Math.random()<STRETCH[style],o=free((e,k)=>k!=="rest"&&!(e.end&&!F.has(k))&&e.k===(st?"s":"m"));if(!o.length)break;add(pick(o,w))}
  if(t<T-30||t>=T+30)continue;
  let str=0,foc=0,two=0,all=0;const ar=new Set();
  for(const[k,s]of list){const x=s*EX[k].sides;all+=x;ar.add(EX[k].a);if(EX[k].k==="s")str+=x;if(F.has(k)){foc+=x;if(EX[k].k==="s"&&s>=120)two++}}
  const sc=-Math.abs(str/all-STRETCH[style])*5-(F.share?Math.abs(foc/all-F.share)*5:0)+Math.min(two,len>=22?2:1)*(len>8?2:.5)+ar.size*(F.share?.3:1.2)-list.filter(x=>yest.has(shown[x[0]])).length*.5;
  if(sc>bs){bs=sc;best=list}}
 if(!best)return null;
 /* open with the easy movement, close with the calm stretch, and between them go standing, kneeling, then floor */
 const[a,z,...mid]=best,at=x=>EX[shown[x[0]]].at;return[a,...mid.sort((x,y)=>at(x)-at(y)),z]}
function rescue(have){const F=focus(),yest=new Set(M.log.length?M.log[M.log.length-1].keys:[]),o=usable(have).filter(k=>EX[k].k==="s"),f=o.filter(k=>F.has(k));
 const k=pick(f.length?f:o,k=>yest.has(ver(k))?.2:1),s=120/EX[k].sides;return[[k,s,s]]}
/* Same area, same kind of work where possible, and not already in the session */
function another(k,items,have){const inn=new Set(items.flatMap(x=>[x[0],ver(x[0])])),fam=new Set(items.filter(x=>x[0]!==k).map(x=>EX[x[0]].fam).filter(Boolean)),e=EX[k],F=focus(),all=usable(have);
 const ok=f=>all.filter(x=>!inn.has(x)&&!inn.has(ver(x))&&f(EX[x],x)),on=x=>!F.share||F.has(x)===F.has(k);
 const tries=[(x,n)=>x.a===e.a&&x.k===e.k&&on(n)&&!fam.has(x.fam),(x,n)=>x.k===e.k&&on(n)&&!fam.has(x.fam),x=>x.a===e.a&&!fam.has(x.fam),x=>x.k===e.k&&!fam.has(x.fam),x=>true];
 for(const f of tries){const o=ok(f).filter(x=>!another.seen.has(x));if(o.length){another.seen.add(k);return pick(o,x=>1/(1+(M.passed[x]||0)))}}
 another.seen.clear();const o=ok(tries[2]);return o.length?pick(o,()=>1):null}
another.seen=new Set();

/* Three changes the same way in a row for one exercise, and the finish screen offers to keep it */
function learn(done){let ask=null;for(const{k,s,o}of done){const d=Math.sign(s-o);if(!d){delete M.habit[k];continue}
  const h=M.habit[k]&&M.habit[k].d===d?M.habit[k]:{d,n:0};h.n++;h.s=s;M.habit[k]=h;if(h.n>=3&&!ask)ask={k,s,d}}
 return ask}
/* Three "too easy" in all brings in more full versions, two "too hard" more easy ones. The next check starts this afresh. */
function feel(v){const was=M.nudge;M.ease=v==="Too easy"?Math.max(0,M.ease)+1:v==="Too hard"?Math.min(0,M.ease)-1:M.ease;
 if(M.ease>=3&&M.nudge<2){M.nudge++;M.ease=0}else if(M.ease<=-2&&M.nudge>-2){M.nudge--;M.ease=0}return M.nudge-was}
