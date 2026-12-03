/* ---------- PODs: each team is a POD; who belongs where, and who gives time to other PODs ---------- */
/* A person is the same person in every team they appear in: linked copies (Also add) share a link, and otherwise
   the same name or alias counts. Their home POD is the team where most of their time goes. Help shows two ways:
   planned (they're a member of another POD with a % there) and actual (another POD's stories carry their name). */
function podModel(){return memo("pods","m",()=>{
 const teams=liveTeams(),order=new Map(teams.map((T,i)=>[T.id,i])),seats=[];
 teams.forEach(T=>withTeam(T,()=>{(S.team||[]).forEach(m=>seats.push({T,m,pct:m.pct==null?100:m.pct,arch:!!m.archived}));}));
 /* one person = seats joined by link, or by the same name (an unlinked copy joins the linked group with that name) */
 const par=seats.map((_,i)=>i),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i;},join=(a,b)=>{a=find(a);b=find(b);if(a!==b)par[b]=a;};
 const byLink=new Map(),byNm=new Map();
 seats.forEach((st,i)=>{const l=st.m.link;if(l){if(byLink.has(l))join(byLink.get(l),i);else byLink.set(l,i);}
  const n=norm(st.m.name);if(n){if(byNm.has(n))join(byNm.get(n),i);else byNm.set(n,i);}});
 const groups=new Map();seats.forEach((st,i)=>{const r=find(i);if(!groups.has(r))groups.set(r,[]);groups.get(r).push(st);});
 const people=[],seatKey=new Map();
 groups.forEach((g,r)=>{const act=g.filter(x=>!x.arch);g.forEach(x=>seatKey.set(x.T.id+"|"+x.m.id,"p"+r));if(!act.length)return;
  act.sort((a,b)=>b.pct-a.pct||((b.m.link===b.m.id)-(a.m.link===a.m.id))||(order.get(a.T.id)-order.get(b.T.id)));
  const h=act[0];people.push({key:"p"+r,name:h.m.name,role:h.m.role||"",company:h.m.company||"",seats:act,all:g,home:h.T});});
 const byKey=new Map(people.map(p=>[p.key,p]));
 /* names and aliases that point at one person only; ambiguous ones are skipped rather than guessed */
 const nameIx=new Map();seats.forEach(st=>{const k=seatKey.get(st.T.id+"|"+st.m.id);[st.m.name,...(st.m.aliases||[])].forEach(n=>{const x=norm(n);if(!x)return;const cur=nameIx.get(x);nameIx.set(x,cur===undefined||cur===k?k:null);});});
 const lookup=a=>{const x=nameIx.get(norm(a));if(x)return x;const y=nameIx.get(norm(niceName(a)));return y||null;};
 const help=[];teams.forEach(T=>withTeam(T,()=>{const cur=liveSprint();if(!cur)return;const sps=[cur,...history(cur,3)];
  sps.forEach(sp=>{const isCur=sp===cur;liveStories(sp).forEach(s=>{let k=null;
    if(s.pid){const m=(S.team||[]).find(x=>x.id===s.pid);if(m){if(m.archived)return;k=seatKey.get(T.id+"|"+m.id);}}
    if(!k&&!s.pid&&s.assignee)k=lookup(s.assignee);if(!k)return;const p=byKey.get(k);
    if(!p||p.home===T||p.all.some(x=>x.T===T&&x.arch))return; /* own POD, or a former member of this POD */
    help.push({p,to:T,sp,isCur,pts:s.points||0,done:doneBy(s,sp),planned:p.seats.some(x=>x.T===T)});});});}));
 return {teams,people,help};});}

/* per person and POD pair: planned share and hours this sprint, and work done for that POD */
function podLinks(){const M=podModel(),links=new Map();
 const get=(p,to)=>{const k=p.key+"|"+to.id;if(!links.has(k))links.set(k,{p,from:p.home,to,pct:0,hours:0,planned:false,doneNow:0,openNow:0,done3:0,open3:0,n:0});return links.get(k);};
 M.people.forEach(p=>p.seats.forEach(st=>{if(st.T===p.home)return;const L=get(p,st.T);L.planned=true;L.pct=st.pct;L.hours=withTeam(st.T,()=>{const sp=liveSprint();return sp&&sprintStatus(sp)==="active"?capHours(sp,st.m):0;});}));
 M.help.forEach(h=>{const L=get(h.p,h.to);L.n++;if(h.isCur){if(h.done)L.doneNow+=h.pts;else L.openNow+=h.pts;}else if(h.done)L.done3+=h.pts;else L.open3+=h.pts;});
 return [...links.values()];}
/* a name may show only if the viewer and every team involved allow names */
function podNamesOk(x){return S.settings.privacy.names&&x.p.seats.every(st=>withTeam(st.T,()=>S.settings.privacy.names))&&withTeam(x.to,()=>S.settings.privacy.names);}
function plural(n,w){return n===1?w:/s$/i.test(w)?w:w+"s";}

function viewPods(){const M=podModel(),L=podLinks(),teams=M.teams,ppl=M.people;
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
   <div class="row" style="gap:4px;margin-bottom:6px">${Object.entries(roles).map(([r,n])=>`<span class="chip" style="margin:0">${n} ${esc(plural(n,r))}</span>`).join("")}</div>
   ${out.length?`<p class="small-t" style="margin:6px 0 2px"><b>Gives time to</b></p><ul class="podl">${agg(out,"to").map(a=>line(a)).join("")}</ul>`:""}
   ${inn.length?`<p class="small-t" style="margin:6px 0 2px"><b>Gets help from</b></p><ul class="podl">${agg(inn,"from").map(a=>line(a)).join("")}</ul>`:""}
   ${!out.length&&!inn.length?`<p class="muted small-t" style="margin:6px 0 0">Works on its own.</p>`:""}</div>`;}).join("")}</div>`;
 /* who gives to whom */
 if(L.length){const from=[...new Set(L.map(x=>x.from))],to=[...new Set(L.map(x=>x.to))];
  h+=`<div class="card"><h2>Who gives time to whom</h2><div class="scroll"><table class="matrix"><thead><tr><th>Home POD ↓ · helps →</th>${to.map(t=>`<th>${esc(t.name)}</th>`).join("")}</tr></thead><tbody>${from.map(f=>`<tr><th>${esc(f.name)}</th>${to.map(t=>{const c=L.filter(x=>x.from===f&&x.to===t);if(!c.length)return `<td><span class="muted">–</span></td>`;const n=new Set(c.map(x=>x.p.key)).size,hh=sum(c,x=>x.hours),d=sum(c,x=>x.doneNow+x.done3);return `<td><span class="chip c-acc" style="margin:0">${n} ${n===1?"person":"people"}</span><div class="small-t">${c.some(x=>x.planned)?fmt(Math.round(hh))+" h planned":"not planned"}${d?" · "+fmt(d)+" pts done":""}</div></td>`;}).join("")}</tr>`).join("")}</tbody></table></div>
  <p class="muted small-t" style="margin-bottom:0">Planned hours are this sprint's capacity on the other team. Points done cover the current sprint and the 3 before it.</p></div>`;}
 /* recognition: names only where everyone involved allows them; otherwise counts per POD pair, with roles only for groups of MINCO or more */
 if(L.length){const rows=L.slice().sort((a,b)=>(b.doneNow+b.done3+b.hours)-(a.doneNow+a.done3+a.hours)),named=rows.filter(podNamesOk),anon=rows.filter(x=>!podNamesOk(x));
  h+=`<div class="card"><h2>Helping other PODs</h2>`;
  if(named.length)h+=`<div class="scroll"><table><thead><tr><th>Person</th><th>Home POD</th><th>Helps</th><th>Planned this sprint</th><th>Done for them</th><th></th></tr></thead><tbody>${named.map(x=>`<tr><td><b>${esc(x.p.name)}</b>${x.p.role?`<div class="muted small-t">${esc(x.p.role)}</div>`:""}</td><td>${esc(x.from.name)}</td><td>${esc(x.to.name)}</td><td>${x.planned?x.pct+"% · "+fmt(Math.round(x.hours))+" h":`<span class="muted">not planned</span>`}</td><td>${x.doneNow?fmt(x.doneNow)+" pts this sprint":""}${x.doneNow&&x.done3?"<br>":""}${x.done3?fmt(x.done3)+" pts in the 3 before":""}${!x.doneNow&&!x.done3?(x.openNow||x.open3?fmt(x.openNow+x.open3)+" pts in progress":`<span class="muted">nothing yet</span>`):""}</td><td>${!x.planned&&(x.doneNow||x.done3)?'<span class="chip c-acc" style="margin:0">Unplanned help</span>':""}</td></tr>`).join("")}</tbody></table></div>`;
  if(anon.length){const g=new Map();anon.forEach(x=>{const k=x.from.id+"|"+x.to.id;const a=g.get(k)||{from:x.from,to:x.to,ppl:new Set(),roles:{},h:0,d:0,u:0};a.ppl.add(x.p.key);const r=x.p.role||"Team member";a.roles[r]=(a.roles[r]||new Set()).add(x.p.key);a.h+=x.hours;a.d+=x.doneNow+x.done3;if(!x.planned&&(x.doneNow||x.done3))a.u++;g.set(k,a);});
   h+=`<ul class="podl">${[...g.values()].map(a=>{const n=a.ppl.size,rs=Object.entries(a.roles),byRole=n>=MINCO&&rs.every(([,v])=>v.size>=MINCO);
    const who=byRole?rs.map(([r,v])=>v.size+" "+esc(plural(v.size,r.toLowerCase()))).join(" and "):n+" "+plural(n,"person").replace("persons","people");
    return `<li>${who} from <b>${esc(a.from.name)}</b> ${a.h?"gave "+fmt(Math.round(a.h))+" h to":"helped"} <b>${esc(a.to.name)}</b>${a.d?", "+fmt(a.d)+" pts done":""}${a.u&&n>=MINCO?" ("+a.u+" without a planned split)":""}.</li>`;}).join("")}</ul>
   <p class="muted small-t" style="margin-bottom:0">${named.length?"Some teams keep names to themselves, so their help shows as counts.":"Names are hidden, so this shows counts, and roles only for groups of "+MINCO+" or more. Turn names on in Settings → Privacy to thank people by name."}</p>`;}
  const gap=L.filter(x=>x.planned&&!x.n);
  h+=`${unpl.length?`<p class="small-t" style="margin:10px 0 0"><b>Help nobody planned:</b> ${unpl.length} ${unpl.length===1?"case":"cases"} where another POD's finished stories carry someone's name but they have no % there. Worth thanking, and worth adding to the plan if it continues.</p>`:""}${gap.length?`<p class="small-t muted" style="margin:6px 0 0">${gap.length} planned ${gap.length===1?"split shows":"splits show"} no stories yet in the other POD.</p>`:""}</div>`;}
 else h+=`<div class="card"><h2>Helping other PODs</h2><p class="muted" style="margin:0">Nobody gives time to another POD yet. Use Also add on Team and leave to put someone in a second team with a % split.</p></div>`;
 return h;}
