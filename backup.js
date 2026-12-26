"use strict";
/* Saving a copy of the results, and loading one back. Deleting the app from the phone deletes everything it remembers, so this is the only way to keep it.
   A copy is a small file: {app:"limber", version, saved, data}, where data is exactly what the phone stores. Only raise COPY if older apps couldn't read the new kind.
   Everything loaded goes through take() in plan.js, like the phone's own results, so copies from earlier versions keep working. */
const COPY=1,own=(o,k)=>typeof k==="string"&&Object.hasOwn(o,k),num=x=>typeof x==="number"&&isFinite(x),obj=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const moment=x=>num(x)&&x>0&&x<864e13,nums=o=>obj(o)&&Object.values(o).every(x=>x===null||num(x)),pickOf=(c,x)=>Number.isInteger(x)&&x>=0&&x<c.o.length;
const blank=(m=M)=>!m.log.length&&!m.tests.length&&!m.going;
const pack=(at=Date.now())=>JSON.stringify({app:"limber",version:COPY,saved:at,data:M});

/* Reads a copy without touching anything. Gives {saved,data}, or "newer" if it came from a later kind of app, or null if it isn't a sound copy.
   A damaged session or check means no. A damaged preference just goes back to how it starts. */
function unpack(text){let f;try{f=JSON.parse(text)}catch{return null}
 if(!obj(f)||f.app!=="limber"||!num(f.version)||!moment(f.saved))return null;if(f.version>COPY)return"newer";
 const d=f.data,was=FRESH();if(!obj(d)||!Array.isArray(d.log)||!Array.isArray(d.tests))return null;
 if(!d.log.every(l=>obj(l)&&moment(l.at)&&(l.secs==null||num(l.secs))&&(l.areas==null||nums(l.areas))&&(l.keys==null||Array.isArray(l.keys))))return null;
 if(!d.tests.every(t=>obj(t)&&moment(t.at)&&obj(t.ans)&&STEPS.every(x=>pickOf(x.c,t.ans[keyOf(x)]))))return null;
 d.log=d.log.map(l=>({...l,areas:l.areas||{},keys:l.keys||[]}));
 for(const k in was)if(was[k]!==null&&(typeof d[k]!==typeof was[k]||Array.isArray(d[k])!==Array.isArray(was[k])||d[k]===null||typeof d[k]==="number"&&!isFinite(d[k])))d[k]=was[k];
 const only=(o,ok)=>Object.fromEntries(Object.entries(o).filter(([k,v])=>own(EX,k)&&ok(v)));
 d.mode=only(d.mode,v=>v==="easy"||v==="full");d.pref=only(d.pref,v=>num(v)&&v>=MIN&&v<=MAX);d.passed=only(d.passed,num);d.habit=only(d.habit,h=>obj(h)&&num(h.d)&&num(h.n)&&num(h.s));d.opened=d.opened.filter(k=>own(EX,k));
 if(![8,15,22].includes(d.len))d.len=was.len;
 const g=d.going,p=d.plan,t=d.part;
 if(!(obj(g)&&Array.isArray(g.turns)&&g.turns.every(x=>obj(x)&&typeof x.k==="string"&&num(x.s)&&num(x.gap))&&g.turns[g.i]&&num(g.left)&&nums(g.spent)&&(g.at==null||moment(g.at))))d.going=null;
 if(!(obj(p)&&Array.isArray(p.items)&&p.items.every(x=>Array.isArray(x)&&typeof x[0]==="string"&&num(x[1]))))d.plan=null;
 if(!(obj(t)&&obj(t.ans)&&Number.isInteger(t.at)&&STEPS.every((x,i)=>i>=t.at&&t.ans[keyOf(x)]===undefined||pickOf(x.c,t.ans[keyOf(x)]))))d.part=null;
 return{saved:f.saved,data:d}}

/* ---------- the screen: save one, choose one, look at it, then load it ---------- */
/* found: a copy that's been chosen but not loaded. loaded: it has been. copyFrom: the screen to go back to */
let found=null,loaded=false,copyFrom="progress",sharing=false;
const many=(n,w)=>`${n} ${w}${n===1?"":"s"}`,holds=m=>[streak(m).n&&run(streak(m).n),days(m).size&&many(days(m).size,"tick"),m.tests.length&&many(m.tests.length,"check")].filter(Boolean);
const dated=t=>new Date(t).toLocaleDateString("en-GB",{day:"numeric",month:"long",...(new Date(t).getFullYear()===new Date().getFullYear()?{}:{year:"numeric"})});
const timed=t=>`${dated(t)} at ${new Date(t).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})}`;
function copyPage(){const m=found?found.data:M,none=blank(m),s=streak(m).n,then=found?streak(m,dayNo(found.saved)).n:0,here=found&&!blank()?holds(M):[];
 const x=loaded?{h:"Your results are back",p:"Everything is as it was in your copy"}
  :found?{h:"Load this copy?",p:`Saved ${timed(found.saved)}${then>s&&!s?`. Its ${run(then)} has ended since.`:""}`}
  :none?{h:"Bring your results back",p:"Choose the copy you saved. Its name starts with “limber”."}
  :{h:"Keep a copy",p:"Your results are only on this phone. Deleting the app deletes them too."};
 return`<div class="pad copy rise">${found||loaded?"":`<button class="icon" data-act="uncopy" aria-label="Back">${ic("back")}</button>`}<header style="--i:0"><h1>${x.h}</h1><p class="soft">${tidy(x.p)}</p></header>
  <div class="dial" style="--i:1"><div class="center">${none?`<b class="num words">Nothing yet</b><span class="soft">${found?"in this copy":"on this phone"}</span>`:`<b class="num">${s}</b><span class="soft">day streak</span>`}</div></div>
  ${none?"":`<div class="worked" style="--i:2">${[[days(m).size,"tick"],[m.tests.length,"check"]].map(([n,w])=>`<p><b>${n}</b><span>${w}${n===1?"":"s"}</span></p>`).join("")}<p><b>${m.best}</b><span>best streak</span></p></div>`}
  <p class="soft reply" role="status" style="--i:3">${loaded?"":found?here.length?`This replaces the ${both(here)} on this phone`:"":M.copied?`Last saved ${timed(M.copied)}`:""}</p>
  <div class="acts" style="--i:4">${loaded?`<button class="pill" data-act="home">Carry on</button>`
   :found?`<button class="pill" data-act="loadcopy">Load this copy</button><button class="later" data-act="uncopy">${blank()?"Not this one":"Keep what’s here"}</button>`
   :none?`<button class="pill" data-act="pickcopy">Choose a saved copy</button>`
   :`<button class="pill" data-act="savecopy">Save a copy</button><button class="later" data-act="pickcopy">Load a saved copy</button>`}</div></div>`}
const tell=t=>{const e=mode==="copy"&&$(".reply",app);if(e)e.textContent=t};

/* On a phone the share sheet opens, so the copy can go to Files. Anywhere that can't share a file, it downloads instead. */
async function saveCopy(){if(sharing)return;const at=Date.now(),d=new Date(at),z=n=>String(n).padStart(2,"0"),name=`limber-${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}.json`,file=new File([pack(at)],name,{type:"application/json"});
 let how="";sharing=true;
 try{if(matchMedia("(pointer:coarse)").matches&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});how="Copy saved"}}catch(e){if(e.name==="AbortError"||e.name==="InvalidStateError"){sharing=false;return tell("Not saved this time")}}
 sharing=false;
 if(!how){const a=document.createElement("a"),u=URL.createObjectURL(file);a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);how="Copy saved to your downloads"}
 M.copied=at;save();tell(how)}

const picker=document.createElement("input");picker.type="file";picker.accept="application/json,.json";picker.hidden=true;picker.tabIndex=-1;picker.setAttribute("aria-hidden","true");document.body.append(picker);
function pickCopy(){picker.value="";picker.click()}
picker.addEventListener("change",async()=>{const f=picker.files[0];if(!f)return;let c=null;
 try{c=f.size<5e6?unpack(await f.text()):null}catch{}
 if(mode!=="copy")return;
 if(!c)return tell("That isn’t a copy from Limber. Nothing has changed.");
 if(c==="newer")return tell("That copy is from a newer Limber. Close the app, open it twice, then try again.");
 found=c;loaded=false;go("copy")});
/* Written to the phone first. If that fails, what was there is still there. */
function loadCopy(){if(!found)return;const d={...found.data,copied:found.saved};
 try{localStorage.setItem("limber",JSON.stringify(d))}catch{return tell("There’s no room on this phone. Nothing has changed.")}
 take(d);if(M.going&&M.going.day!==today()){bank(M.going);M.going=null}plan=[];row1=-1;another.seen.clear();save();found=null;loaded=true;go("copy")}
