/* ---------- daily stand-up ---------- */
/* One record per stand-up in sp.standups: {id, date, start, end, mode, entries:[{id, pid, story, did, next, status, blocker, same, at, by}]}.
   The timer itself lives in memory (SU); start and end are saved, so a reload mid-meeting picks the clock up again. */
const SU_LIMIT=15*60*1000;
const SU_STATUS={ok:"On track",help:"Needs help",blocker:"Blocked"};
const SU_TAG={ok:"On track",same:"Same as yesterday",test:"Moving to test",done:"Done",help:"Needs help",blocked:"Blocked"};
let SU={mode:"person",who:null,personStart:0};
function standupsOf(sp){return (sp&&sp.standups)||[];}
/* when a stand-up ended: its end, or for one left open on an earlier day, its last update */
/* a stand-up nobody finished: it ends at its last activity once its day is over or an hour has passed with nothing recorded */
const SU_IDLE=60*6e4;
function suLastAct(r){return [r.start].concat((r.entries||[]).map(e=>e.at)).filter(Boolean).sort().pop();}
function suEndTime(r){if(r.end)return r.end;if(r.date<today()||Date.now()-Date.parse(suLastAct(r))>=SU_IDLE)return suLastAct(r);return "";}
function suDur(r){const e=suEndTime(r);return e?Math.max(0,Date.parse(e)-Date.parse(r.start)):0;}
/* today's record: the running one if any, else the latest */
function todaysStandup(sp){const t=today(),l=standupsOf(sp).filter(x=>x.date===t);return l.find(x=>!suEndTime(x))||l.sort((a,b)=>a.start<b.start?1:-1)[0]||null;}
/* a record counts as running only on its own day and from a sensible start time */
function suRunning(sp){const r=todaysStandup(sp);return r&&!suEndTime(r)?r:null;}
/* everyone who presses Start on the same day joins the same record, so shared files merge them into one */
function suNewId(sp){const t=today(),n=standupsOf(sp).filter(x=>x.date===t).length;return "su-"+t+(n?"-"+(n+1):"");}
/* people expected today: not off */
function suPresent(sp){const t=today();return activeTeam().filter(m=>code(sp,m.id,t)!=="P");}
function suShare(sp){const n=suPresent(sp).length;return n?SU_LIMIT/n:SU_LIMIT;}
function mmss(ms){ms=Math.max(0,Math.round(ms/1000));return Math.floor(ms/60)+":"+String(ms%60).padStart(2,"0");}
/* the latest earlier update for a story (or a person's other work) */
function suLast(sp,story,pid,beforeDate){/* latest earlier update */let best=null;standupsOf(sp).forEach(r=>{if(r.date>=beforeDate)return;r.entries.forEach(e=>{if(e.story===story&&(story||e.pid===pid)&&(!best||r.date>best.date))best={date:r.date,e};});});return best;}
function suEntry(rec,story,pid){return rec?rec.entries.find(e=>e.story===story&&e.pid===pid)||null:null;}
/* stories in the order the board is walked: closest to done first */
function suBoard(sp){const rank=s=>inTest(s)?0:startedLike(s)?1:2;return liveStories(sp).filter(s=>stState(s)!=="done").sort((a,b)=>rank(a)-rank(b)||(b.points-a.points));}
/* stories someone said were moving to test at today's stand-up, that the last export doesn't show in a test state yet */
function suToTest(sp){const r=todaysStandup(sp);if(!r)return [];const ids=new Set(r.entries.filter(e=>(e.tag==="test"||e.next==="Moving to test")&&e.story).map(e=>e.story));return liveStories(sp).filter(s=>ids.has(s.id)&&!inTest(s)&&!doneBy(s,sp));}
function suKey(pid,story){return "su"+hashId(pid+"|"+story);}
function suForm(sp,rec,s,pid,showOwner){const story=s?s.id:"",k=suKey(pid,story),e=suEntry(rec,story,pid),last=suLast(sp,story,pid,today()),m=member(pid);
 const head=s?`<b>${esc(s.id)}</b> ${esc(s.title)}${isBlocked(s)?' <span class="chip c-bad">blocked in the Scrum tool</span>':""} <span class="muted small-t">· ${fmt(s.points)} pts · ${esc(s.state||"–")}</span>${showOwner?` <span class="chip">${esc(m?m.name:"Unassigned")}</span>`:""}`:`<b>Other work</b> <span class="muted small-t">· not on a story</span>`;
 const prev=last?`<div class="muted small-t">Last time (${esc(niceDate(last.date))}): ${esc(SU_TAG[last.e.tag]||SU_STATUS[last.e.status])}${last.e.did&&last.e.did!=="Done"?" · "+esc(last.e.did):""}${last.e.status==="blocker"&&last.e.blk?" · blocked: "+esc(last.e.blk):""}</div>`:"";
 /* one tap records the update; the note is optional, except that Blocked needs to say what's in the way */
 const chips=Object.entries(SU_TAG).map(([q,l])=>`<button class="small${q==="blocked"?" danger":""}" aria-pressed="${!!(e&&e.tag===q)}" data-act="suQuick" data-k="${q}" data-p="${esc(pid)}" data-s="${esc(story)}" ${q==="same"&&!last?"disabled":""}>${l}</button>`).join("");
 const note=e?(e.status==="blocker"?e.blk:(e.did&&e.did!=="Done"?e.did:"")):"";
 return `<div class="suform ${e?"saved":""}" id="${k}"><div>${head}${e?` <span class="chip ${e.status==="ok"?"c-ok":"c-bad"}">✓ ${esc(SU_TAG[e.tag]||SU_STATUS[e.status])}</span>`:""}</div>${prev}
  <div class="row" role="group" aria-label="Update for ${esc(story||"other work")}" style="margin:6px 0;gap:6px">${chips}</div>
  <div class="row" style="flex-wrap:nowrap;gap:6px"><input id="${k}-did" aria-label="Note for ${esc(story||"other work")}" placeholder="Note, optional. For Blocked: what's in the way" value="${esc(note)}" maxlength="300" style="flex:1;min-width:0">${e?`<button class="small" data-act="suDel" data-id="${esc(e.id)}" aria-label="Remove this update">Remove</button>`:""}</div></div>`;}
function viewStandup(sp){const T=activeT(),rec=todaysStandup(sp),run=suRunning(sp),pres=suPresent(sp),t=today(),out=activeTeam().filter(m=>!pres.includes(m));
 if(!SU.who||!pres.some(m=>m.id===SU.who)){SU.who=(pres[0]||{}).id||null;SU.personStart=run?Date.now():0;}
 const done=new Set(rec?rec.entries.map(e=>e.pid):[]);
 if(run&&!SU.personStart)SU.personStart=Date.now();
 const el=run?Date.now()-Date.parse(run.start):rec?suDur(rec):0,share=suShare(sp);
 let h=`<div class="card"><div class="row" style="justify-content:space-between;align-items:center"><div class="row" style="align-items:center;gap:10px">${ICON.timer}<div><h2 style="margin:0">Daily stand-up</h2><div class="muted small-t">${esc(niceDate(t))} · ${pres.length} expected${out.length?" · out today: "+out.map(m=>esc(m.name)).join(", "):""}</div></div></div>
  <div class="suclock ${el>SU_LIMIT?"over":""}"><span id="suClock">${mmss(el)}</span><span class="muted small-t"> of 15:00</span></div></div>
  <div class="bar" style="margin:10px 0"><i id="suBar" style="width:${Math.min(100,el/SU_LIMIT*100)}%;background:${el>SU_LIMIT?"var(--bad-fill)":"var(--pri)"}"></i></div>
  <div class="row" style="justify-content:space-between">
   <div class="row" role="group" aria-label="Order"><button class="small" aria-pressed="${SU.mode==="person"}" data-act="suMode" data-k="person">By person</button><button class="small" aria-pressed="${SU.mode==="story"}" data-act="suMode" data-k="story">By story (walk the board)</button></div>
   <div class="row">${run?`${SU.mode==="person"?`<span class="muted small-t" id="suPerson"></span><button data-act="suNext">Next person</button>`:""}<button class="primary" data-act="suEnd">Finish stand-up</button>`:`<button class="primary" data-act="suStart">${rec&&rec.end?"Start again":"Start stand-up"}</button>`}</div></div>
  <p class="muted small-t" style="margin:8px 0 0">About ${mmss(share)} each for ${pres.length} people. One tap per story; a note only when it helps. Take long discussions after the stand-up.</p></div>`;
 if(rec&&!run&&rec.entries.length){const ppl=new Set(rec.entries.map(e=>e.pid)),miss=pres.filter(m=>!ppl.has(m.id)),blk=rec.entries.filter(e=>e.status==="blocker").length,dur=suDur(rec);
  h+=`<div class="card"><h2>Today's stand-up</h2><p class="small-t">${dur?mmss(dur)+" minutes":"Recorded without the timer"}${dur>SU_LIMIT?' <span class="chip c-bad">over 15 minutes</span>':""} · ${ppl.size} of ${pres.length} people · ${rec.entries.length} updates · ${blk} blocker${blk===1?"":"s"} raised${miss.length?" · no update from "+miss.map(m=>esc(m.name)).join(", "):""}</p></div>`;}
 if(SU.mode==="person"){
  h+=`<div class="card"><div class="row" role="group" aria-label="Person">${pres.map(m=>`<button class="small" aria-pressed="${SU.who===m.id}" data-act="suWho" data-id="${esc(m.id)}">${done.has(m.id)?"✓ ":""}${esc(m.name)}</button>`).join("")||'<span class="muted">Add people under Team and leave.</span>'}</div>`;
  if(SU.who){const m=member(SU.who),mine=personStories(sp,SU.who).filter(s=>stState(s)!=="done");
   h+=`<h3>${esc(m.name)}${m.role?` <span class="muted small-t">${esc(m.role)}</span>`:""}</h3>${mine.length?"":'<p class="muted small-t">No open stories assigned in the last paste.</p>'}${mine.map(s=>suForm(sp,rec,s,SU.who,false)).join("")}${suForm(sp,rec,null,SU.who,false)}`;}
  h+=`</div>`;}
 else{const board=suBoard(sp);h+=`<div class="card"><p class="muted small-t" style="margin-top:0">Walking the board from the stories closest to done: in test, then in progress, then not started.</p>${board.map(s=>suForm(sp,rec,s,s.pid||"",true)).join("")||'<p class="muted">No open stories. Paste today\'s export under Stories.</p>'}</div>`;}
 const past=standupsOf(sp).filter(r=>r!==rec&&suEndTime(r)).sort((a,b)=>a.date<b.date?1:-1);
 if(past.length)h+=`<div class="card"><h2>Earlier stand-ups this sprint</h2>${past.map(r=>{const dur=suDur(r),b=r.entries.filter(e=>e.status==="blocker").length;
  return `<details><summary>${esc(niceDate(r.date))} · ${mmss(dur)}${dur>SU_LIMIT?' <span class="chip c-bad">over</span>':""} · ${r.entries.length} updates · ${b} blocker${b===1?"":"s"}</summary><div class="scroll"><table><thead><tr><th>Person</th><th>Story</th><th>Done</th><th>Next</th><th>Status</th></tr></thead><tbody>${r.entries.map(e=>`<tr><td>${esc((member(e.pid)||{}).name||"–")}</td><td>${esc(e.story||"Other work")}</td><td>${esc(e.did||"–")}</td><td>${esc(e.next||"–")}</td><td>${esc(SU_STATUS[e.status])}</td></tr>`).join("")}</tbody></table></div></details>`;}).join("")}
  <p class="muted small-t" style="margin-bottom:0">Stand-up notes stay with the team. Leadership sees blockers, not what people said.</p></div>`;
 return h;}
/* saves one story's update; a blocker becomes a real blocker the first time */
function suSave(sp,pid,story,vals){const T=activeT();let rec=suRunning(sp)||todaysStandup(sp);
 /* saving without pressing Start keeps a record that is already finished, so nothing shows as running all day */
 if(!rec){const now=new Date().toISOString();rec={id:suNewId(sp),date:today(),start:now,end:now,mode:SU.mode,entries:[]};sp.standups=sp.standups||[];sp.standups.push(rec);}
 /* one entry per person and story per stand-up, with an id everyone computes the same way, so two people saving at once merge */
 let e=suEntry(rec,story,pid);if(!e){e={id:"e"+hashId(rec.id+"|"+pid+"|"+story),pid,story,did:"",next:"",status:"ok",blocker:"",blk:"",same:false,tag:"",at:"",by:""};rec.entries.push(e);}
 Object.assign(e,vals,{at:new Date().toISOString(),by:me()});
 /* reuse the blocker from an earlier day ("same as yesterday") or an open one with the same story and text */
 if(e.status==="blocker"&&e.blk&&!e.blocker){const same=blockersFor(T).find(b=>b.status==="open"&&b.story===story&&norm(b.text)===norm(e.blk));if(same)e.blocker=same.id;}
 if(e.status==="blocker"&&e.blk){const ex=e.blocker&&blockersFor(T).find(b=>b.id===e.blocker);
  if(ex){ex.text=e.blk;if(ex.status==="resolved"){ex.status="open";ex.resolvedAt="";logChange("Reopened a blocker at stand-up: "+e.blk);}}else{const b={id:uid(),kind:"impediment",text:e.blk,story,onTeam:"",onText:"",owner:pid,raised:today(),due:"",status:"open",resolvedAt:"",by:me(),accept:"",promised:"",reply:"",respondedBy:"",notes:"Raised at stand-up"};T.blockers=T.blockers||[];T.blockers.push(b);e.blocker=b.id;logChange("Raised a blocker at stand-up: "+e.blk);}}
 logChange("Stand-up update recorded");save();}
function suTick(){const sp=sprint(),c=$("#suClock");if(!c||!sp)return;const run=suRunning(sp);if(!run)return;const el=Date.now()-Date.parse(run.start);c.textContent=mmss(el);
 const box=c.parentElement;if(box)box.classList.toggle("over",el>SU_LIMIT);const b=$("#suBar");if(b){b.style.width=Math.min(100,el/SU_LIMIT*100)+"%";b.style.background=el>SU_LIMIT?"var(--bad-fill)":"var(--pri)";}
 const p=$("#suPerson");if(p&&SU.who&&SU.personStart){const pe=Date.now()-SU.personStart,sh=suShare(sp),m=member(SU.who);p.textContent=(m?m.name:"")+" "+mmss(pe)+" of "+mmss(sh);p.style.color=pe>sh?"var(--bad)":"";}}
setInterval(suTick,1000);

