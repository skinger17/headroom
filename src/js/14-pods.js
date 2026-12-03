/* ---------- PODs: each team is a POD; who belongs where, and who gives time to other PODs ---------- */
/* A person is the same person in every team they appear in: linked copies (Also add) share a link, and otherwise
   the same name or alias counts. Their home POD is the team where most of their time goes. Help shows two ways:
   planned (they're a member of another POD with a % there) and actual (another POD's stories carry their name). */
function podModel(){return memo("pods","m",()=>{
 const teams=liveTeams(),people=new Map(),byName=new Map(),keyOf=(T,m)=>m.link||("n:"+norm(m.name));
 teams.forEach(T=>withTeam(T,()=>{activeTeam().forEach(m=>{const k=keyOf(T,m);let p=people.get(k);
  if(!p){p={key:k,name:m.name,role:m.role||"",company:m.company||"",ext:isExt(T),seats:[]};people.set(k,p);}
  p.seats.push({T,m,pct:m.pct==null?100:m.pct});[m.name,...(m.aliases||[])].forEach(n=>{const x=norm(n);if(x&&!byName.has(x))byName.set(x,k);});});}));
 people.forEach(p=>{p.seats.sort((a,b)=>b.pct-a.pct||((a.m.link===a.m.id)?-1:1));p.home=p.seats[0].T;});
 /* help in each POD's current sprint and the 3 before it */
 const help=[];teams.forEach(T=>withTeam(T,()=>{const cur=liveSprint();if(!cur)return;const sps=[cur,...history(cur,3)];
  sps.forEach(sp=>{const isCur=sp===cur;liveStories(sp).forEach(s=>{let k=null;const mem=activeTeam().find(m=>m.id===s.pid);
    if(mem)k=keyOf(T,mem);else if(s.assignee)k=byName.get(norm(s.assignee))||null;if(!k)return;const p=people.get(k);if(!p||p.home===T)return;
    help.push({p,to:T,sp,isCur,pts:s.points||0,done:doneBy(s,sp),planned:p.seats.some(x=>x.T===T)});});});}));
 return {teams,people:[...people.values()],help};});}

/* per person and POD pair: planned share and hours this sprint, and work done for that POD */
function podLinks(){const M=podModel(),links=new Map();
 const get=(p,to)=>{const k=p.key+"|"+to.id;if(!links.has(k))links.set(k,{p,from:p.home,to,pct:0,hours:0,planned:false,doneNow:0,openNow:0,done3:0,n:0});return links.get(k);};
 M.people.forEach(p=>p.seats.forEach(st=>{if(st.T===p.home)return;const L=get(p,st.T);L.planned=true;L.pct=st.pct;L.hours=withTeam(st.T,()=>{const sp=liveSprint();return sp?capHours(sp,st.m):0;});}));
 M.help.forEach(h=>{const L=get(h.p,h.to);L.n++;if(h.isCur){if(h.done)L.doneNow+=h.pts;else L.openNow+=h.pts;}else if(h.done)L.done3+=h.pts;});
 return [...links.values()];}

function viewPods(){const M=podModel(),L=podLinks(),NM=S.settings.privacy.names,teams=M.teams,ppl=M.people;
 if(teams.length<2)return `<div class="card"><h2>PODs</h2><p class="muted" style="margin:0">Add a second team to see how people are spread across PODs.</p></div>`;
 const helpers=new Set(L.map(x=>x.p.key)),unpl=L.filter(x=>!x.planned&&(x.doneNow||x.done3)),hrs=sum(L,x=>x.hours);
 const tile=(l,v,s)=>`<div class="metric"><div class="l">${l}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
 let h=`<p class="muted small-t" style="margin-top:0">Each team is a POD. A person belongs to the POD where most of their time goes. Time they give to other PODs shows here, planned (their % on another team) and actual (another POD's stories with their name). To change who's in a POD, use Move or Also add on Team and leave.</p>
 <div class="grid metrics">${tile("PODs",teams.length,"one per team")}${tile("People",ppl.length,(ppl.length-helpers.size)+" work in one POD only")}${tile("Help other PODs",helpers.size,helpers.size===1?"person this sprint or recently":"people this sprint or recently")}${tile("Hours given",fmt(Math.round(hrs)),"planned for other PODs this sprint")}${tile("Help nobody planned",unpl.length,unpl.length?"done for another POD without a split":"none found")}</div>`;
 /* POD map */
 h+=`<h2 style="margin:18px 0 8px">How the PODs are made up</h2><div class="grid teams">${teams.map(T=>{const home=ppl.filter(p=>p.home===T),roles={};home.forEach(p=>{const r=p.role||"Team member";roles[r]=(roles[r]||0)+1;});
  const out=L.filter(x=>x.from===T),inn=L.filter(x=>x.to===T),agg=(arr,side)=>{const g=new Map();arr.forEach(x=>{const o=side==="to"?x.to:x.from;const a=g.get(o.id)||{T:o,n:new Set(),h:0,d:0};a.n.add(x.p.key);a.h+=x.hours;a.d+=x.doneNow+x.done3;g.set(o.id,a);});return [...g.values()];};
  const line=(a,verb)=>`<li><b>${esc(a.T.name)}</b>: ${a.n.size} ${a.n.size===1?"person":"people"}${a.h?", "+fmt(Math.round(a.h))+" h planned":""}${a.d?", "+fmt(a.d)+" pts done":""}</li>`;
  return `<div class="card pod"><h3>${esc(T.name)}</h3><p class="small-t muted" style="margin:0 0 6px">${home.length} ${home.length===1?"person":"people"} at home${withTeam(T,()=>{const sp=liveSprint();return sp?" · "+fmt(Math.round(sum(activeTeam(),m=>capHours(sp,m))))+" focus hours this sprint":"";})}</p>
   <div class="row" style="gap:4px;margin-bottom:6px">${Object.entries(roles).map(([r,n])=>`<span class="chip" style="margin:0">${n} ${esc(n>1&&!/s$/i.test(r)?r+"s":r)}</span>`).join("")}</div>
   ${out.length?`<p class="small-t" style="margin:6px 0 2px"><b>Gives time to</b></p><ul class="podl">${agg(out,"to").map(a=>line(a)).join("")}</ul>`:""}
   ${inn.length?`<p class="small-t" style="margin:6px 0 2px"><b>Gets help from</b></p><ul class="podl">${agg(inn,"from").map(a=>line(a)).join("")}</ul>`:""}
   ${!out.length&&!inn.length?`<p class="muted small-t" style="margin:6px 0 0">Works on its own.</p>`:""}</div>`;}).join("")}</div>`;
 /* who gives to whom */
 if(L.length){const from=[...new Set(L.map(x=>x.from))],to=[...new Set(L.map(x=>x.to))];
  h+=`<div class="card"><h2>Who gives time to whom</h2><div class="scroll"><table class="matrix"><thead><tr><th>Home POD ↓ · helps →</th>${to.map(t=>`<th>${esc(t.name)}</th>`).join("")}</tr></thead><tbody>${from.map(f=>`<tr><th>${esc(f.name)}</th>${to.map(t=>{const c=L.filter(x=>x.from===f&&x.to===t);if(!c.length)return `<td><span class="muted">–</span></td>`;const n=new Set(c.map(x=>x.p.key)).size,hh=sum(c,x=>x.hours),d=sum(c,x=>x.doneNow+x.done3);return `<td><span class="chip c-acc" style="margin:0">${n} ${n===1?"person":"people"}</span><div class="small-t">${hh?fmt(Math.round(hh))+" h planned":"not planned"}${d?" · "+fmt(d)+" pts done":""}</div></td>`;}).join("")}</tr>`).join("")}</tbody></table></div>
  <p class="muted small-t" style="margin-bottom:0">Planned hours are this sprint's capacity on the other team. Points done cover the current sprint and the 3 before it.</p></div>`;}
 /* recognition */
 if(L.length){const rows=L.slice().sort((a,b)=>(b.doneNow+b.done3+b.hours)-(a.doneNow+a.done3+a.hours));
  h+=`<div class="card"><h2>Helping other PODs</h2>`;
  if(NM)h+=`<div class="scroll"><table><thead><tr><th>Person</th><th>Home POD</th><th>Helps</th><th>Planned this sprint</th><th>Done for them</th><th></th></tr></thead><tbody>${rows.map(x=>`<tr><td><b>${esc(x.p.name)}</b>${x.p.role?`<div class="muted small-t">${esc(x.p.role)}</div>`:""}</td><td>${esc(x.from.name)}</td><td>${esc(x.to.name)}</td><td>${x.planned?x.pct+"% · "+fmt(Math.round(x.hours))+" h":`<span class="muted">not planned</span>`}</td><td>${x.doneNow?fmt(x.doneNow)+" pts this sprint":""}${x.doneNow&&x.done3?"<br>":""}${x.done3?fmt(x.done3)+" pts in the 3 before":""}${!x.doneNow&&!x.done3?(x.openNow?fmt(x.openNow)+" pts in progress":`<span class="muted">nothing yet</span>`):""}</td><td>${!x.planned&&(x.doneNow||x.done3)?'<span class="chip c-acc" style="margin:0">Unplanned help</span>':""}</td></tr>`).join("")}</tbody></table></div>`;
  else{const g=new Map();rows.forEach(x=>{const k=x.from.id+"|"+x.to.id+"|"+(x.p.role||"Team member");const a=g.get(k)||{from:x.from,to:x.to,role:x.p.role||"Team member",n:0,h:0,d:0,u:0};a.n++;a.h+=x.hours;a.d+=x.doneNow+x.done3;if(!x.planned&&(x.doneNow||x.done3))a.u++;g.set(k,a);});
   h+=`<ul class="podl">${[...g.values()].map(a=>`<li>${a.n} ${esc(a.role.toLowerCase())}${a.n===1?"":"s"} from <b>${esc(a.from.name)}</b> ${a.h?"gave "+fmt(Math.round(a.h))+" h to":"helped"} <b>${esc(a.to.name)}</b>${a.d?", "+fmt(a.d)+" pts done":""}${a.u?" ("+a.u+" without a planned split)":""}.</li>`).join("")}</ul><p class="muted small-t" style="margin-bottom:0">Names are hidden, so this shows roles and counts. Turn names on in Settings → Privacy to thank people by name.</p>`;}
  const gap=L.filter(x=>x.planned&&!x.doneNow&&!x.openNow&&!x.done3);
  h+=`${unpl.length?`<p class="small-t" style="margin:10px 0 0"><b>Help nobody planned:</b> ${unpl.length} ${unpl.length===1?"case":"cases"} where another POD's finished stories carry someone's name but they have no % there. Worth thanking, and worth adding to the plan if it continues.</p>`:""}${gap.length?`<p class="small-t muted" style="margin:6px 0 0">${gap.length} planned ${gap.length===1?"split shows":"splits show"} no stories yet in the other POD.</p>`:""}</div>`;}
 else h+=`<div class="card"><h2>Helping other PODs</h2><p class="muted" style="margin:0">Nobody gives time to another POD yet. Use Also add on Team and leave to put someone in a second team with a % split.</p></div>`;
 return h;}
