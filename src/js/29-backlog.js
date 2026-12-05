/* ---------- Backlog readiness before planning ---------- */
/* Paste the top of the product backlog and see which items are ready to plan, and why the others aren't.
   Read-only: Headroom keeps a snapshot (IDs, titles, points, yes/no flags) and never the text of acceptance criteria or descriptions. */
/* columns a backlog export may have, beyond the ones the sprint import already knows */
function blRead(text){const t=parseTable(text);if(!t)return {err:"Couldn't read that. Copy the table with its header row from your Scrum tool's backlog, then paste it here."};
 const m=guessMap(t.headers),H=t.headers.map(norm),x={};Object.keys(BLCOLS).forEach(k=>{x[k]=H.findIndex(h=>BLCOLS[k].test(h));});
 if(m.id<0)return {err:"There's no story ID column in that paste. Headroom needs the Number, Key or ID column."};
 const seen=new Set(),items=[];t.rows.forEach((r,i)=>{const g=c=>c>=0?String(r[c]||"").trim():null,id=g(m.id);if(!id||seen.has(id)||!okKey(id)||id.length>80)return;seen.add(id);
  const raw=g(m.points)||"",p=readPoints(raw),rk=x.rank>=0?parseFloat(String(r[x.rank]||"").replace(",",".")):NaN;
  items.push({id,title:str(g(m.title)||"",200),points:isNaN(p)?0:p,unpointed:isNaN(p),state:str(g(m.state)||"",60),blocked:m.blocked>=0?truthy(g(m.blocked)):false,
   updated:m.updated>=0?(parseDate(g(m.updated))||""):"",epic:str(m.epic>=0?g(m.epic):"",120),ac:x.ac>=0?!!g(x.ac):null,desc:x.desc>=0?!!g(x.desc):null,dep:x.dep>=0?!!g(x.dep):null,rank:isNaN(rk)?i+1e6:rk,row:i});});
 if(!items.length)return {err:"No backlog items with an ID were found in that paste."};
 items.sort((a,b)=>a.rank-b.rank||a.row-b.row);
 return {items:items.slice(0,BL_MAX).map((it,i)=>(delete it.row,it.rank=i+1,it)),cols:{ac:x.ac>=0,desc:x.desc>=0,dep:x.dep>=0,updated:m.updated>=0,rank:x.rank>=0},more:Math.max(0,items.length-BL_MAX)};}
/* the sprint the backlog is being readied for: the next one if it exists, else the running one */
function blTarget(){const t=today(),list=sortedSprints();return list.find(x=>x.start>t)||list.find(x=>x.start<=t&&x.end>=t)||list[list.length-1]||null;}
function blCheck(T){T=T||activeT();const B=T&&T.backlog;if(!B||!B.items||!B.items.length)return null;
 return withTeam(T,()=>{const sp=blTarget(),team=activeTeam(),caps=sp?team.map(m=>capPts(sp,m)):[],big=caps.length?Math.max(...caps):0,capT=sum(caps);
  const ref=sp&&sprintStatus(sp)==="upcoming"?(history(sp,3).length?sp:sprint()):sp,hist=ref?history(ref,3).map(sayDo).filter(v=>v!=null):[],ratio=hist.length?sum(hist)/hist.length:null,safe=ratio==null?(capT||null):capT*Math.min(1,ratio);
  const blk=new Map(blockedOpen(T).map(e=>[e.id,e])),inSprint=new Map();sortedSprints().filter(x=>x.end>=today()).forEach(x=>(x.stories||[]).forEach(s=>{if(!inSprint.has(s.id))inSprint.set(s.id,x);}));
  const now=today(),blockedSet=listSet(S.settings.blockedStates);let run=0,line=-1;
  const rows=B.items.map((it,i)=>{const R=[];
   if(inSprint.has(it.id))return {it,R,skip:"already in "+inSprint.get(it.id).name};
   if(it.unpointed)R.push(["Not estimated","est"]);
   else if(big>0&&it.points>big+0.01)R.push([`Bigger than anyone's sprint (${fmt(it.points)} pts, the most one person has is ${fmt(big)})`,"big"]);
   if(it.ac===false)R.push(["No acceptance criteria","ac"]);
   if(it.desc===false)R.push(["No description","desc"]);
   if(it.blocked||blockedSet.has(norm(it.state)))R.push(["Blocked","blk"]);
   if(/^draft$/i.test(it.state))R.push(["Still a draft","draft"]);
   if(it.dep)R.push(["Has a dependency: check it's cleared","dep"]);
   if(blk.has(it.id))R.push([`Blocked at the end of ${blk.get(it.id).since.name}`,"was"]);
   if(it.updated&&workDaysBetween(it.updated,now)>BL_STALE*5/7)R.push([`Untouched since ${niceDate(it.updated)}`,"stale"]);
   const ready=!R.length;if(ready&&safe){run+=it.points;if(line<0&&run>safe+0.01)line=i;}
   return {it,R,ready};});
  const live=rows.filter(r=>!r.skip),ready=live.filter(r=>r.ready),count=k=>live.filter(r=>r.R.some(x=>x[1]===k)).length;
  let fill=0;for(const r of live){if(!r.ready)continue;if(safe&&fill+r.it.points>safe+0.01)break;fill+=r.it.points;}
  return {sp,safe,big,rows,live,ready,fill,line,count,at:B.at,cols:B.cols||{},more:B.more||0};});}
function viewBacklog(){const T=activeT();if(!T)return `<div class="card"><p>Create a team first.</p></div>`;const C=blCheck(T),R=ro();
 const paste=`<div class="card noprint"><h2>${C?"Paste a newer backlog export":"Backlog readiness"}</h2><p class="muted small-t">${C?"Paste again after refinement to see what changed.":"Before planning, paste the top of your product backlog: the same kind of export as your sprint stories, with the backlog's order. Headroom shows which items are ready to plan and why the others aren't. It reads the export only; nothing changes in your Scrum tool."} Acceptance criteria, Description and Depends on columns make the check sharper; Headroom keeps only whether they're filled in.</p>
  ${R?"":`<textarea id="blPaste" aria-label="Backlog export" rows="${C?3:6}" placeholder="Paste the backlog here, header row included"></textarea><div class="row" style="margin-top:8px"><button class="${C?"":"primary"}" data-act="blRead">Check readiness</button>${C?`<button class="small danger" data-act="blClear">Clear the backlog snapshot</button>`:""}</div>`}</div>`;
 if(!C)return paste;
 const sp=C.sp,miss=[["est","not estimated"],["big","too big for one person"],["ac","without acceptance criteria"],["desc","without a description"],["blk","blocked"],["draft","still drafts"],["dep","with a dependency"],["was","blocked at the end of an earlier sprint"],["stale",`untouched for ${BL_STALE}+ days`]].map(([k,l])=>[C.count(k),l]).filter(([n])=>n);
 const off=[!C.cols.ac&&"acceptance criteria",!C.cols.desc&&"description",!C.cols.dep&&"dependencies",!C.cols.updated&&"last updated"].filter(Boolean);
 const up=sp&&sprintStatus(sp)==="upcoming";
 let h=`<div class="card"><h2>Ready to plan ${up?esc(sp.name):"the next sprint"}</h2><p class="muted small-t">From the backlog export pasted ${esc(niceDate(iso(new Date(C.at))))}: ${C.live.length} item${C.live.length===1?"":"s"} in backlog order${C.rows.length>C.live.length?`, plus ${C.rows.length-C.live.length} already in a sprint`:""}.${sp&&!up?` Capacity is taken from ${esc(sp.name)} until the next sprint exists.`:""}</p>
  <div class="grid metrics"><div class="metric"><div class="l">Ready</div><div class="v" style="color:var(--ok)">${C.ready.length}</div><div class="s">${fmt(sum(C.ready,r=>r.it.points))} pts</div></div>
   <div class="metric"><div class="l">Not ready yet</div><div class="v"${C.live.length-C.ready.length?' style="color:var(--warn)"':""}>${C.live.length-C.ready.length}</div><div class="s">${fmt(sum(C.live.filter(r=>!r.ready),r=>r.it.points))} pts</div></div>
   <div class="metric"><div class="l">Ready work against the safe commit</div><div class="v">${C.safe?fmt(C.fill)+" of "+fmt(C.safe):fmt(C.fill)} pts</div><div class="s">${C.safe?(C.fill+0.01>=C.safe?"enough ready work to fill the sprint":`${fmt(C.safe-C.fill)} pts short: refine more before planning`):"no capacity known yet"}</div></div></div>
  ${miss.length?`<p style="margin:12px 0 0"><b>Not ready because:</b> ${miss.map(([n,l])=>`<span class="chip c-warn" style="margin:2px 6px 2px 0">${n} ${esc(l)}</span>`).join("")}</p>`:""}
  ${off.length?`<p class="muted small-t" style="margin:8px 0 0">Your export has no ${off.join(", ")} column${off.length>1?"s":""}, so ${off.length>1?"those checks are":"that check is"} off.</p>`:""}</div>`;
 const show=C.rows.slice(0,BLSHOW);
 h+=`<div class="card"><h2>Backlog in order</h2><div class="scroll"><table><thead><tr><th>#</th><th>Story</th><th>Pts</th><th>Ready?</th></tr></thead><tbody>${show.map((r,i)=>`${C.line===i?`<tr class="blline"><td colspan="4">The ready items above fill the safe commit of ${fmt(C.safe)} pts</td></tr>`:""}<tr${r.skip?' class="muted"':""}><td>${r.it.rank}</td><td><b>${esc(r.it.id)}</b> ${esc(r.it.title)}${r.it.epic?` <span class="muted small-t">· ${esc(r.it.epic)}</span>`:""}</td><td>${r.it.unpointed?"–":fmt(r.it.points)}</td>
   <td>${r.skip?`<span class="small-t">${esc(r.skip)}</span>`:r.ready?`<span class="chip c-ok" style="margin:0">Ready</span>`:r.R.map(([t])=>`<div class="small-t">${esc(t)}</div>`).join("")}</td></tr>`).join("")}</tbody></table></div>
  ${C.rows.length>show.length?`<p class="small-t">${C.rows.length-show.length} more. <button class="small" data-act="blMore">Show all ${C.rows.length}</button></p>`:""}${C.more?`<p class="muted small-t">The paste had ${C.more} more item${C.more===1?"":"s"} past the first ${BL_MAX}; they aren't checked.</p>`:""}</div>`;
 const hist=(T.backlogLog||[]).slice(-6);
 if(hist.length>1)h+=`<div class="card"><h2>Readiness over time</h2><p class="small-t muted" style="margin-top:0">Ready items at each paste, out of those checked.</p><p>${hist.map(x=>`<span style="white-space:nowrap;margin-right:14px">${esc(niceDate(iso(new Date(x.at))))}: <b>${x.ready}</b> of ${x.n} (${fmt(x.pts)} pts)</span>`).join("")}</p></div>`;
 return h+paste;}
