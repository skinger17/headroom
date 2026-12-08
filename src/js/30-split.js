/* ---------- one export, split across teams by who's on them ---------- */
/* A program-wide export goes in once. Each story goes to the team its assignee belongs to, into that team's selected
   sprint. Someone on two teams counts for their home team (the one with most of their %, as on Pods). A story with
   no assignee stays with the team it was already in; a new one goes to the team picked for unassigned work. Names on
   no team are listed for a choice: add them to a team, or leave their stories out. Teams this browser only watches
   are never written to. */
function splitTeams(){return S.teams.filter(T=>!T.archived);}
function canSplit(){return !ro()&&splitTeams().length>=2;}
/* the team (or null) an assignee belongs to, by home-team rule */
function splitOwner(name,cache){const k=norm(name);if(cache.has(k))return cache.get(k);let best=null,bp=-1;
 splitTeams().forEach(T=>withTeam(T,()=>{const pid=matchPerson(name),m=pid&&S.team.find(x=>x.id===pid&&!x.archived);if(!m)return;
  const p=m.pct==null?100:m.pct;if(p>bp||(p===bp&&T.id===S0id())){best=T;bp=p;}}));
 cache.set(k,best);return best;}
/* the selected team when the split started (withTeam changes S.active while it runs) */
function S0id(){return importDraft&&importDraft.from||S.active;} /* startDraft records it */
/* story ID -> the team whose newest sprint holds it, built once per plan */
function splitWhere(){const w=new Map();splitTeams().forEach(T=>(T.sprints||[]).forEach(x=>(x.stories||[]).forEach(s=>{const c=w.get(s.id);if(!c||x.start>c.at)w.set(s.id,{T,at:x.start});})));return w;}
/* whether someone is an active member of a team */
function splitOn(T,name){return withTeam(T,()=>{const pid=matchPerson(name);return !!pid&&S.team.some(x=>x.id===pid&&!x.archived);});}
/* the plan: one entry per team with its target sprint and rows, plus the names that belong to no team */
function splitPlan(d){const m=d.map,cache=new Map(),B=idBook(d),where=splitWhere(),rows=d.table.rows.filter(r=>m.sprint<0||!d.sprintVal||(r[m.sprint]||"").trim()===d.sprintVal);
 const plan=new Map(splitTeams().map(T=>[T.id,{T,sp:withTeam(T,()=>sprint()),rows:[],on:!(d.off&&d.off[T.id])}]));
 const outside=new Map();let noOwner=0,left=0;
 const seenId=new Set();
 /* a repeated story id keeps its first row, as a single-team import does, so it can't land in two teams */
 rows.forEach(r=>{const id=storyId((r[m.id]||"").trim());if(!id||seenId.has(id))return;seenId.add(id);const who=splitId((r[m.assignee]||"").trim(),B.known).name;let T=null;
  const was=where.get(id);
  /* someone on two teams: a story already in one of their teams stays there; only new stories go to their home team */
  if(who&&was&&splitOn(was.T,who))T=was.T;
  else if(who){T=splitOwner(who,cache);if(!T){const o=outside.get(who)||{name:who,n:0};o.n++;outside.set(who,o);const to=d.route&&d.route[who];T=to?splitTeams().find(x=>x.id===to)||null:null;}}
  else{T=was?was.T:null;if(!T){noOwner++;const to=d.unTo===undefined?S0id():d.unTo;T=to?splitTeams().find(x=>x.id===to)||null:null;}}
  if(!T){left++;return;}plan.get(T.id).rows.push(r);});
 /* a Sprint column with several values: each team keeps the rows that name its own sprint, when any do */
 plan.forEach(P=>{P.warn=[];if(!P.sp||!P.rows.length||m.sprint<0||d.sprintVal)return;const vals=new Set(P.rows.map(r=>(r[m.sprint]||"").trim()).filter(Boolean));
  if(vals.size>1){const mine=P.rows.filter(r=>sprintMatch(r[m.sprint],P.sp.name));if(mine.length){left+=P.rows.length-mine.length;P.rows=mine;}}});
 plan.forEach(P=>{P.sub={table:{headers:d.table.headers,rows:P.rows},map:m,preset:d.preset,sprintVal:"",moduleVal:"",fileDate:d.fileDate,splitPart:true,from:d.from||S.active};
  P.stories=P.rows.length?withTeam(P.T,()=>buildStories(P.sub)):[];P.pts=sum(P.stories,s=>s.points);
  if(P.sp&&P.stories.length)P.warn=withTeam(P.T,()=>importChecks(P.sub,P.stories,P.sp)).map(w=>w.t);});
 /* stories this paste moves out of a team that gets nothing else from it: taken out of that team's sprint, so they aren't counted twice */
 const goesTo=new Map();plan.forEach(P=>{if(P.on&&P.sp)P.stories.forEach(s=>goesTo.set(s.id,P.T));});
 plan.forEach(P=>{P.moveOut=[];if(!P.sp||(P.on&&P.stories.length))return;(P.sp.stories||[]).forEach(s=>{const to=goesTo.get(s.id);if(to&&to!==P.T)P.moveOut.push({s,to});});});
 return {teams:[...plan.values()],outside:[...outside.values()].sort((a,b)=>b.n-a.n),noOwner,left};}
/* the import step's split section */
function viewSplit(d){const P=splitPlan(d),ts=splitTeams(),opt=(v,cur,l)=>`<option value="${esc(v)}" ${cur===v?"selected":""}>${esc(l)}</option>`;
 const go=P.teams.filter(x=>x.on&&x.sp&&x.stories.length);
 let h=`<h3>Where the stories go</h3><div class="scroll"><table><thead><tr><th>Import</th><th>Team</th><th>Into sprint</th><th>Stories</th><th>Points</th></tr></thead><tbody>`;
 P.teams.forEach(x=>{h+=`<tr><td><input type="checkbox" data-act="splitTeam" data-id="${esc(x.T.id)}" aria-label="Import into ${esc(x.T.name)}" ${x.on?"checked":""}></td><td>${esc(x.T.name)}${x.T.noCap?' <span class="chip">capacity off</span>':""}</td>
  <td>${x.sp?esc(x.sp.name):'<span class="chip c-warn">no sprint yet</span>'+((s=>s?` <button class="small" data-act="copySprintsTo" data-to="${esc(x.T.id)}" data-from="${esc(s.id)}">Use ${esc(s.name)}'s sprints</button>`:"")(sprintSource(x.T)))}</td><td>${x.stories.length}</td><td>${fmt(x.pts)}</td></tr>`;
  if(x.moveOut.length)h+=`<tr><td></td><td colspan="4" class="small-t">${x.moveOut.length} ${x.moveOut.length===1?"story moves":"stories move"} from ${esc(x.T.name)} to ${esc([...new Set(x.moveOut.map(y=>y.to.name))].join(", "))}, and ${x.moveOut.length===1?"is":"are"} taken out of ${esc(x.sp.name)}.</td></tr>`;
  if(x.on&&x.warn.length)h+=`<tr><td></td><td colspan="4"><ul class="small-t" style="margin:0">${x.warn.map(w=>`<li>${esc(w)}</li>`).join("")}</ul></td></tr>`;});
 h+=`</tbody></table></div>`;
 if(P.teams.some(x=>x.on&&!x.sp&&x.stories.length))h+=`<p class="small-t">A team with no sprint is skipped. Create its sprint first, then paste again.</p>`;
 if(P.outside.length){h+=`<div class="note"><b>${P.outside.length} ${P.outside.length===1?"name isn't":"names aren't"} on any team</b><br><span class="small-t">Pick a team to add them to, or leave their stories out. Your choice is used for this paste only.</span><div class="scroll"><table><tbody>`;
  P.outside.forEach(o=>{const cur=(d.route&&d.route[o.name])||"";h+=`<tr><td>${esc(niceName(o.name))}</td><td class="muted small-t">${o.n} ${o.n===1?"story":"stories"}</td><td><label class="sr" for="rt-${esc(hashId(o.name))}">Team for ${esc(niceName(o.name))}</label><select id="rt-${esc(hashId(o.name))}" data-act="splitRoute" data-n="${esc(o.name)}">${opt("",cur,"Leave out")}${ts.map(T=>opt(T.id,cur,"Add to "+T.name)).join("")}</select></td></tr>`;});
  h+=`</tbody></table></div></div>`;}
 if(P.noOwner){const cur=d.unTo===undefined?S0id():d.unTo;h+=`<p><label>${P.noOwner} new ${P.noOwner===1?"story has":"stories have"} no assignee. Put ${P.noOwner===1?"it":"them"} in <select data-act="splitUnTo">${ts.map(T=>opt(T.id,cur,T.name)).join("")}${opt("",cur,"Leave out")}</select></label> <span class="muted small-t">Stories already in a team stay there when they lose their assignee.</span></p>`;}
 if(P.left)h+=`<p class="small-t muted">${P.left} ${P.left===1?"row is":"rows are"} left out (no team picked, or another sprint).</p>`;
 const n=sum(go,x=>x.stories.length);
 h+=`<div class="row" style="margin-top:10px"><button class="primary" data-act="doSplit" ${go.length?"":"disabled"}>Import ${n} ${n===1?"story":"stories"} into ${go.length} ${go.length===1?"team":"teams"}</button><button data-act="cancelImport">Cancel</button></div>
  <p class="muted small-t">Each team's sprint is replaced with its share of the export, and keeps the history the charts need. A story that moves to another team's person shows as taken out of the first team's sprint. Teams with no stories in this export aren't touched.</p>`;
 return h;}
/* runs the plan: adds the people picked for a team, then imports each team's share as that team */
function doSplit(){const d=importDraft;if(!d||!canSplit())return;const from=S.active;d.from=from;const P=splitPlan(d),asof=IMPORT_ASOF,done=[],extra=[];let added=0;
 /* names routed to a team join it first, so their stories match */
 P.outside.forEach(o=>{const to=d.route&&d.route[o.name],T=to&&splitTeams().find(x=>x.id===to);if(!T)return;
  const nm=niceName(o.name),ex=T.team.find(m=>norm(m.name)===norm(nm));if(ex){if(ex.archived){ex.archived=false;added++;}return;}T.team.push({id:uid(),name:nm,role:"",pct:100,aliases:nm!==o.name?[o.name]:[]});added++;});
 const P2=added?splitPlan(d):P;
 const hist=[],moved=[];
 P2.teams.forEach(x=>{if(!x.on||!x.sp||!x.stories.length)return;withTeam(x.T,()=>{if(added)relink();IMPORT_ASOF=asof;importDraft=x.sub;msg=null;doImport();
   /* an export older than the team's last one only fills in history */
   if(msg&&/^Loaded the /.test(msg.ok||""))hist.push(x.T.name);else done.push(x.T.name+" ("+x.stories.length+")");if(msg&&msg.extra)extra.push(" "+x.T.name+":"+msg.extra);});});
 P2.teams.forEach(x=>{if(!x.moveOut.length)return;const sp=x.sp,day=today()<sp.start?sp.start:today()>sp.end?sp.end:today(),ids=new Set(x.moveOut.map(y=>y.s.id));sp.changes=sp.changes||[];
  x.moveOut.forEach(({s})=>{if(stState(s)!=="done"&&stState(s)!=="cancel"&&!sp.changes.some(c=>c.type==="removed"&&c.id===s.id&&c.date===day))sp.changes.push({type:"removed",id:s.id,title:s.title,points:s.points,owner:s.pid,by:s.openedBy||"",date:day});});
  sp.stories=sp.stories.filter(s=>!ids.has(s.id));moved.push(x.T.name+" ("+ids.size+")");withTeam(x.T,()=>logChange("Moved "+ids.size+" stories to other teams from a split export"));});
 S.active=from;importDraft=null;IMPORT_ASOF="";tab="dash";
 if(added)logChange("Added "+added+(added===1?" person":" people")+" to teams from a split export");
 logChange("Split one export across "+done.length+" teams");save();
 MEMO=new WeakMap();msg={ok:(done.length?"Imported into "+done.join(", ")+".":"Nothing new imported.")+(hist.length?" Loaded as history only (an older export than the last one): "+hist.join(", ")+".":"")+(moved.length?" Taken out of "+moved.join(", ")+" because they moved team.":"")+(added?" Added "+added+(added===1?" person":" people")+": fill in their roles and % under Team and leave.":"")+extra.join("")};}
