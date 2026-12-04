/* ---------- Stakeholder email: sprint start and sprint end ---------- */
/* A short card to screenshot or paste into an email. Counts only: no person names and no story titles, whatever the privacy setting. */
let EMAILKIND="";
function emailKind(sp){if(EMAILKIND)return EMAILKIND;return sprintStatus(sp)==="finished"||(sprintStatus(sp)==="active"&&workingDays(sp).filter(d=>d>today()).length===0)?"end":"start";}
/* stories this sprint brought in from the sprint before, still open there when it ended */
function carriedIn(sp){const prev=history(sp,1)[0];if(!prev)return {prev:null,stories:[],pts:0};const open=new Set(liveStories(prev).filter(s=>!doneBy(s,prev)).map(s=>s.id));
 const st=liveStories(sp).filter(s=>open.has(s.id));return {prev,stories:st,pts:sum(st,s=>s.points)};}
function emailData(sp,kind){const T=activeT(),team=activeTeam(),wd=workingDays(sp),live=liveStories(sp);
 const capT=sum(team,m=>capPts(sp,m)),committed=sp.committed?committedPts(sp):sum(live,s=>s.points),nCom=sp.committed?(sp.committed||[]).length:live.length;
 const hist=history(sp,3).map(sayDo).filter(v=>v!=null),ratio=hist.length?sum(hist)/hist.length:null,safe=ratio==null?null:capT*Math.min(1,ratio);
 const over=team.filter(m=>sum(personStories(sp,m.id),s=>s.points)-capPts(sp,m)>0.5).length;
 const leave=sum(team,m=>sum(personDays(sp,m),d=>{const c=code(sp,m.id,d);return c==="P"?1:c==="HD"?0.5:0;}));
 const ci=carriedIn(sp),blk=blockedOpen(T).length,R=[];
 const head=`${T.name} · ${sp.name}`,dates=`${niceDate(sp.start)} to ${niceDate(sp.end)} · ${wd.length} working days`;
 if(kind==="start"){
  R.push(["Sprint goal",sp.goal||"Not set yet"]);
  R.push(["Committed",`${nCom} stories, ${fmt(committed)} pts`]);
  R.push(["Capacity",`${fmt(capT)} pts${safe!=null?` · safe commit ${fmt(safe)} pts, from the last ${hist.length} sprint${hist.length>1?"s":""}`:""}`]);
  const diff=committed-capT;R.push(["Allocation",diff>0.5?`Over capacity by ${fmt(diff)} pts${over?` · ${over} ${over===1?"person":"people"} over-allocated`:""}`:diff<-0.5?`Under capacity, ${fmt(-diff)} pts spare${over?` · ${over} ${over===1?"person":"people"} over-allocated`:""}`:`At capacity${over?` · ${over} ${over===1?"person":"people"} over-allocated`:""}`,diff>0.5?"bad":over?"warn":"ok"]);
  R.push(["Spillover in",ci.prev?(ci.stories.length?`${ci.stories.length} stor${ci.stories.length===1?"y":"ies"}, ${fmt(ci.pts)} pts carried from ${ci.prev.name}${committed?` (${Math.round(ci.pts/committed*100)}% of the commitment)`:""}`:`Nothing carried from ${ci.prev.name}`):"No earlier sprint to compare",ci.pts>0&&committed&&ci.pts/committed>=0.2?"warn":""]);
  R.push(["Leave",leave?`${fmt(leave)} person-day${leave===1?"":"s"} off, already counted in capacity`:"No leave recorded"]);
  if(blk)R.push(["Still blocked",`${blk} stor${blk===1?"y":"ies"} blocked at the end of earlier sprints`,"warn"]);
  return {subject:`${head} started (${niceDate(sp.start)} to ${niceDate(sp.end)}): ${fmt(committed)} pts committed`,title:`${head} has started`,dates,rows:R};}
 const sd=sayDo(sp),done=donePts(sp),sp2=sprintStatus(sp)==="finished"?spill(sp):(()=>{const open=live.filter(s=>!doneBy(s,sp));return {n:open.length,pts:sum(open,s=>s.points)};})();
 const sc=sp.committed?scope(sp):null,nb=live.filter(s=>isBlocked(s)).length,next=sortedSprints().find(x=>x.start>sp.start);
 R.push(["Sprint goal",(sp.goal?sp.goal+" · ":"")+(sp.goalStatus?GOAL[sp.goalStatus]:"result not recorded"),sp.goalStatus==="met"?"ok":sp.goalStatus==="missed"?"bad":sp.goalStatus==="partly"?"warn":""]);
 R.push(["Delivered",`${fmt(done)} pts done${committed?` · ${sd==null?Math.round(Math.min(done,committed)/committed*100):Math.round(sd*100)}% of the ${fmt(committed)} pts committed`:""}`,sd==null?"":sd>=0.85?"ok":sd>=0.7?"warn":"bad"]);
 R.push(["Spillover out",sp2.n?`${sp2.n} stor${sp2.n===1?"y":"ies"}, ${fmt(sp2.pts)} pts not finished${next?`, going into ${next.name}`:""}`:"Nothing left open",sp2.n?"warn":"ok"]);
 if(sc)R.push(["Scope changes",`${sc.a.length?`${sc.a.length} added (${fmt(sc.aPts)} pts)${sc.un.length?`, ${sc.un.length} without approval`:""}`:"Nothing added"} · ${sc.rem.length?`${new Set(sc.rem.map(c=>c.id)).size} taken out (${fmt(sc.remPts)} pts)`:"nothing taken out"}`,sc.un.length||remUnexplained(sp).length?"warn":""]);
 R.push(["Blockers",nb?`${nb} stor${nb===1?"y":"ies"} still blocked at the end`:"Nothing blocked at the end",nb?"warn":"ok"]);
 if(ci.prev&&ci.stories.length)R.push(["Spillover in",`${ci.stories.length} stor${ci.stories.length===1?"y":"ies"}, ${fmt(ci.pts)} pts had come from ${ci.prev.name}`]);
 return {subject:`${head} ended (${niceDate(sp.start)} to ${niceDate(sp.end)}): ${fmt(done)} of ${fmt(committed)} pts done`,title:`${head} has ended`,dates,rows:R};}
/* the card with inline styles, so it keeps its look when pasted into an email */
function emailHtml(D,sp){const C={ok:"#1a7f4b",warn:"#b54708",bad:"#b42318","":"#1f1f1e"};
 return `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:620px;border:1px solid #d9d7d0;border-radius:10px;padding:18px 20px;background:#ffffff;color:#1f1f1e">
  <div style="font-size:18px;font-weight:600;margin:0 0 2px">${esc(D.title)}</div><div style="font-size:13px;color:#5f5e5a;margin:0 0 12px">${esc(D.dates)}</div>
  <table style="border-collapse:collapse;width:100%;font-size:14px">${D.rows.map(([l,v,t])=>`<tr><td style="padding:7px 12px 7px 0;color:#5f5e5a;vertical-align:top;white-space:nowrap;border-top:1px solid #ecebe6">${esc(l)}</td><td style="padding:7px 0;vertical-align:top;border-top:1px solid #ecebe6;color:${C[t||""]};${t?"font-weight:600":""}">${esc(v)}</td></tr>`).join("")}</table>
  <div style="font-size:12px;color:#8a8984;margin-top:12px">From Headroom. Numbers come from the stories export on ${esc(niceDate(sp&&sp.importedAt&&!isNaN(Date.parse(sp.importedAt))?iso(new Date(sp.importedAt)):today()))}.</div></div>`;}
function emailText(D){return D.title+"\n"+D.dates+"\n\n"+D.rows.map(([l,v])=>l+": "+v).join("\n");}
function viewEmail(sp){if(!sp)return `<div class="card"><p>Create a sprint first.</p></div>`;const k=emailKind(sp),D=emailData(sp,k),has=liveStories(sp).length;
 return `<div class="card"><h2 class="noprint">Stakeholder email</h2><p class="muted small-t noprint">A short card for the start and the end of the sprint. Take a screenshot, or copy it and paste it into an email: it keeps its layout. It never shows names or story titles.</p>
  <div class="row noprint" role="group" aria-label="Which email"><button class="small" data-act="emailKind" data-k="start" aria-pressed="${k==="start"}">Sprint start</button><button class="small" data-act="emailKind" data-k="end" aria-pressed="${k==="end"}">Sprint end</button></div>
  ${has?"":`<div class="chk">Paste this sprint's stories export first, so the numbers are real.</div>`}
  <p class="noprint" style="margin:12px 0 6px"><b>Subject:</b> <span id="emSubj">${esc(D.subject)}</span></p>
  <div id="emCard">${emailHtml(D,sp)}</div>
  <div class="row noprint" style="margin-top:12px"><button class="primary" data-act="emailCopy">Copy for email</button><button data-act="emailCopySubj">Copy subject</button><button data-act="print">Print</button></div>
  <textarea id="emText" class="noprint" aria-hidden="true" tabindex="-1" readonly style="position:absolute;left:-9999px;width:1px;height:1px">${esc(D.subject+"\n\n"+emailText(D))}</textarea></div>`;}
