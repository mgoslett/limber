"use strict";
// On a phone this just loads the app. On anything wider it shows the app inside a phone, at a phone's size.
const roomy=()=>innerWidth>=600&&innerHeight>500;
if(self===top&&roomy()){
 document.body.className="framed";
 document.body.innerHTML='<div class="phone"><iframe title="Limber" allow="autoplay; screen-wake-lock"></iframe></div>';
 const fit=()=>document.body.style.setProperty("--s",Math.min(1,(innerHeight-38)/844,(innerWidth-38)/390));
 addEventListener("resize",fit);fit();
 const f=document.querySelector("iframe");f.src=location.href;f.onload=()=>f.contentWindow.focus();
}else{
 for(const s of["exercises.js","dial.js","plan.js","backup.js","app.js"]){const e=document.createElement("script");e.src=s;e.async=false;document.body.append(e)}
 if(self===top)addEventListener("resize",()=>{if(roomy())location.reload()});
}
