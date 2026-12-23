"use strict";
/* What the app remembers, and how it builds a session. No screen code here. */
const AREA={hips:"Hips and legs",spine:"Spine",shoulders:"Shoulders",core:"Core",strength:"Strength"};
const STIFF={hips:"Hips",legs:"Legs",lower:"Lower back",upper:"Upper back",shoulders:"Shoulders"};
const MIN=60,MAX=300,FIRST=5,GAP=10,SWAP=8;
const today=(d=new Date())=>`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
/* len, style: last choices. level and ease: how hard. pref: times he's asked to keep. habit: runs of the same change.
   passed: how often an exercise is swapped out. log: sessions done. plan: today's list. stiff: today only. going: a session cut short */
const M=Object.assign({len:15,style:"Standard",level:1,ease:0,pref:{},habit:{},passed:{},log:[],plan:null,stiff:null,going:null},read());
function read(){try{return JSON.parse(localStorage.getItem("limber"))||{}}catch{return {}}}
function save(){try{localStorage.setItem("limber",JSON.stringify(M))}catch{}}
const stiff=()=>M.stiff&&M.stiff.day===today()?M.stiff.at:[];

/* items are [exercise, seconds per side, seconds it was first given] */
const turnsOf=items=>items.flatMap(([k,s,o],e)=>Array.from({length:EX[k].sides},(_,i)=>({k,e,s,o,side:EX[k].sides>1?i+1:0,gap:i?SWAP:e?GAP:FIRST})));
const secs=t=>t.reduce((s,x)=>s+x.s+x.gap,0),total=t=>Math.round(secs(t)/60);

/* The two areas that have had the least time in the past week */
function neglected(){const t={hips:0,shoulders:0,spine:0},since=Date.now()-7*864e5;for(const l of M.log)if(l.at>since)for(const a in t)t[a]+=l.areas[a]||0;
 return Object.keys(t).sort((a,b)=>t[a]-t[b]).slice(0,2)}
function focus(){const s=stiff();if(s.length)return{names:s.map(x=>STIFF[x]),has:k=>EX[k].tag.some(t=>s.includes(t))};
 const n=neglected();return{names:n.map(x=>AREA[x]),has:k=>n.includes(EX[k].a)}}
const usable=(k,have)=>EX[k].lv<=M.level&&(!have||have(k));
function pick(keys,w){let t=0;const ws=keys.map(k=>t+=w(k)),r=Math.random()*t;return keys[ws.findIndex(x=>x>=r)]}

const STRETCH={Calm:.85,Standard:.62,Dynamic:.38};
/* Makes many random sessions that follow the rules, and keeps the one that fits best */
function build(len,style,have){
 const T=len*60,F=focus(),yest=new Set(M.log.length?M.log[M.log.length-1].keys:[]),pool=Object.keys(EX).filter(k=>usable(k,have));
 const w=k=>(F.has(k)?2.4:1)*(yest.has(k)?.25:1)/(1+(M.passed[k]||0)*.6);
 const long=k=>M.pref[k]||(EX[k].k==="s"&&(F.has(k)||style==="Calm")&&Math.random()<.65?120:60);
 let best=null,bs=-1e9;
 for(let n=0;n<900;n++){
  const list=[],used=new Set(),fam=new Set();let t=0;
  const add=k=>{if(!k)return;const s=long(k);list.push([k,s,s]);used.add(k);if(EX[k].fam)fam.add(EX[k].fam);t+=EX[k].sides*s+(list.length>1?GAP:FIRST)+(EX[k].sides-1)*SWAP};
  const free=f=>pool.filter(k=>!used.has(k)&&!fam.has(EX[k].fam)&&f(EX[k],k));
  add(pick(free(e=>e.k==="m"),w));add(pick(free(e=>e.end),w));
  while(t<T-30){const st=Math.random()<STRETCH[style],o=free(e=>!e.end&&(st?e.k==="s":e.k==="p"||e.k==="w"));if(!o.length)break;add(pick(o,w))}
  if(t<T-30||t>=T+30)continue;
  let str=0,foc=0,pil=0,two=0,all=0;const ar=new Set();
  for(const[k,s]of list){const x=s*EX[k].sides;all+=x;ar.add(EX[k].a);if(EX[k].k==="s")str+=x;if(EX[k].k==="p")pil++;if(F.has(k)){foc+=x;if(EX[k].k==="s"&&s>=120)two++}}
  const want=len>=22||style==="Dynamic"&&len>=15?2:1;
  const sc=-Math.abs(str/all-STRETCH[style])*5-Math.abs(foc/all-.5)*4-Math.max(0,want-pil)*6+Math.min(two,len>=22?2:1)*(len>8?2:.5)+ar.size*.4-list.filter(x=>yest.has(x[0])).length*.5;
  if(sc>bs){bs=sc;best=list}}
 if(!best)return null;
 /* open with the easy movement, close with the calm stretch, and between them go standing, kneeling, then floor */
 const[a,z,...mid]=best;return[a,...mid.sort((x,y)=>EX[x[0]].at-EX[y[0]].at),z]}
function rescue(have){const F=focus(),yest=new Set(M.log.length?M.log[M.log.length-1].keys:[]),o=Object.keys(EX).filter(k=>EX[k].k==="s"&&usable(k,have)),f=o.filter(k=>F.has(k));
 const k=pick(f.length?f:o,k=>yest.has(k)?.2:1),s=120/EX[k].sides;return[[k,s,s]]}
/* Same area, same kind of work where possible, and not already in the session */
function another(k,items,have){const inn=new Set(items.map(x=>x[0])),fam=new Set(items.filter(x=>x[0]!==k).map(x=>EX[x[0]].fam).filter(Boolean)),e=EX[k];
 const ok=(f)=>Object.keys(EX).filter(x=>!inn.has(x)&&usable(x,have)&&f(EX[x]));
 const tries=[x=>x.a===e.a&&x.k===e.k&&!fam.has(x.fam),x=>x.a===e.a&&!fam.has(x.fam),x=>x.k===e.k&&!fam.has(x.fam),x=>true];
 for(const f of tries){const o=ok(f).filter(x=>!another.seen.has(x));if(o.length){another.seen.add(k);return pick(o,x=>1/(1+(M.passed[x]||0)))}}
 another.seen.clear();const o=ok(tries[1]);return o.length?pick(o,()=>1):null}
another.seen=new Set();

/* Three changes the same way in a row for one exercise, and the finish screen offers to keep it */
function learn(done){let ask=null;for(const{k,s,o}of done){const d=Math.sign(s-o);if(!d){delete M.habit[k];continue}
  const h=M.habit[k]&&M.habit[k].d===d?M.habit[k]:{d,n:0};h.n++;h.s=s;M.habit[k]=h;if(h.n>=3&&!ask)ask={k,s,d}}
 return ask}
/* Three "too easy" in all moves up a level, two "too hard" moves down */
function feel(v){const was=M.level;M.ease=v==="Too easy"?Math.max(0,M.ease)+1:v==="Too hard"?Math.min(0,M.ease)-1:M.ease;
 if(M.ease>=3&&M.level<3){M.level++;M.ease=0}else if(M.ease<=-2&&M.level>1){M.level--;M.ease=0}return M.level-was}
