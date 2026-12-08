/* ---------- leadership ---------- */
/* a team whose capacity another organisation plans: its work, velocity and health still count, its capacity doesn't */
function noCap(T){T=T||activeT();return !!T&&T.noCap===true;}
function liveSprint(){const t=today();return S.sprints.find(x=>x.start<=t&&x.end>=t)||sprint()||S.sprints.slice().sort((a,b)=>a.start<b.start?1:-1)[0]||null;}
/* everything the Leadership tab shows for one team's current sprint, including its health and the reasons for it */
function teamStats(T){return withTeam(T,()=>{const sp=liveSprint();const r={T,sp,people:activeTeam().length};if(!sp)return r;
 const st=sprintStatus(sp),t=today(),from=st==="active"?t:null,team=activeTeam(),live=liveStories(sp);
 r.status=st;r.wd=workingDays(sp);r.day=r.wd.filter(d=>d<=t).length;r.noCap=noCap(T);r.cap=r.noCap?0:sum(team,m=>capPts(sp,m));r.capH=r.noCap?0:sum(team,m=>capHours(sp,m));
 r.planned=sum(live,s=>s.points);r.done=donePts(sp);r.committed=committedPts(sp);r.sc=scope(sp);r.flags=flagsOf(sp).length;
 r.over=r.noCap?[]:team.filter(m=>{const ss=personStories(sp,m.id),open=from?openWork(sp,m):sum(ss.filter(s=>stState(s)==="open"),s=>s.points);return from?open-capPts(sp,m,from)>0.5:sum(ss,s=>s.points)-capPts(sp,m)>0.5;}).map(m=>m.name);
 const hist=history(sp,3);const sds=hist.map(sayDo).filter(v=>v!=null);r.sayDo=sds.length?sum(sds)/sds.length:null;
 /* projected shortfall: open work the remaining people-time can't cover, at the rate the team usually delivers.
    It doesn't assume stories close evenly through the sprint, so teams that finish late aren't flagged early. */
 r.absence=lostHours(sp,"P")+lostHours(sp,"HD")/2;r.age=dataAge(sp);r.unplanned=interruptHours(sp);r.reserved=reservedHours(sp);
 const openPts=sum(live.filter(s=>!doneBy(s,sp)),s=>s.points),eff=Math.min(1,Math.max(0.5,r.sayDo==null?0.85:r.sayDo));
 r.early=st==="active"&&r.day<Math.max(2,Math.round(r.wd.length*0.3));r.short=null;
 if(st==="active"&&r.planned&&!r.noCap)r.short=Math.max(0,openPts-sum(team,m=>capPts(sp,m,t))*eff)/r.planned;else if(st==="finished"&&r.planned)r.short=r.planned?openPts/r.planned:0;
 const tB=blockersFor(T).filter(b=>b.status==="open");r.blockers=tB.length;r.lateBlockers=tB.filter(bLate);r.waiting=waitingOnUs(T).length;
 const sps=hist.map(spill).filter(Boolean);r.spill=sps.length?sum(sps,x=>x.rate)/sps.length:null;
 const why=[];let lvl=0;const up=(l,w)=>{lvl=Math.max(lvl,l);why.push(w);};
 if(!live.length)why.push("No stories pasted yet");
 if(r.short!=null&&!r.early&&st==="active"){if(Math.round(r.short*100)>RL().offShort)up(2,"about "+pctTxt(r.short)+" of planned work may not finish");else if(Math.round(r.short*100)>RL().riskShort)up(1,"about "+pctTxt(r.short)+" of planned work may not finish");}
 if(r.early)why.push("early in the sprint, judged on plan only");
 if(r.over.length)up(1,r.over.length+(r.over.length===1?" person":" people")+" over capacity");
 if(r.age!=null&&r.age!==0&&staleTxt(r.age))up(1,staleTxt(r.age).toLowerCase());
 if(r.lateBlockers.length)up(1,r.lateBlockers.length+" blocker"+(r.lateBlockers.length>1?"s":"")+" overdue");
 if(r.reserved&&r.unplanned>r.reserved*1.2)up(1,"unplanned work above the reserve");
 else if(!r.noCap&&!r.reserved&&r.capH&&r.unplanned>r.capH*0.1)up(1,"unplanned work with no reserve set");
 if(r.sc.unPts)up(1,fmt(r.sc.unPts)+" pts added without approval");
 if(r.cap&&Math.round(r.planned/r.cap*100)>RL().loadBad)up(1,"planned "+Math.round(r.planned/r.cap*100)+"% of capacity");
 if(r.noCap)why.push("capacity planned elsewhere, so judged on delivery only");
 else if(r.planned>0&&r.cap<=0)up(2,"no capacity: nobody active or everyone away");
 if(r.sayDo!=null&&Math.round(r.sayDo*100)<RL().sdBad)up(1,"say/do "+pctTxt(r.sayDo)+" over the last sprints");
 r.goals=goalStats(sortedSprints().filter(x=>x.start<=sp.start).slice(-6));const oa=(T.actions||[]).filter(a=>a.status!=="done");r.acts=oa.length;r.oldAct=oa.length?Math.max(...oa.map(actionAge)):0;r.oldActs=oa.filter(a=>actionAge(a)>=2);
 if(st==="finished"){why.length=0;why.push("sprint ended "+niceDate(sp.end)+": "+pctTxt(r.short||0)+" of planned work not finished. Create the next sprint to track it.");}
 r.level=live.length&&st!=="finished"?lvl:-1;r.why=why;return r;});}
/* per company, across every live team: supply (promised vs available), spare capacity now, and reliability over the last ended sprints.
   Never velocity: points aren't comparable across teams. */
function companyStats(){const C=Object.create(null),get=n=>C[n]=C[n]||{name:n,ppl:new Set(),teams:new Set(),prom:0,avail:0,spareH:0,blk:0,blkAge:0,per:[]};
 liveTeams().forEach(T=>withTeam(T,()=>{const co=m=>(m.company||"").trim(),byId={};S.team.forEach(m=>{if(co(m))byId[m.id]=co(m);});
  const sp=liveSprint(),fh=S.settings.focusHours,tw={};
  if(sp)activeTeam().forEach(m=>{const c=co(m);if(!c)return;const x=get(c);x.ppl.add(norm(m.name));x.teams.add(T.name);const pct=pctFor(sp,m)/100;let ph=0;
   personDays(sp,m).forEach(d=>{ph+=fh*pct;x.avail+=(DAYVAL[code(sp,m.id,d)]??1)*fh*pct;});x.prom+=ph;tw[c]=(tw[c]||0)+ph;
   const st=sprintStatus(sp);if(st!=="finished"){const open=st==="active"?openWork(sp,m):sum(personStories(sp,m.id).filter(s=>stState(s)==="open"),s=>s.points);x.spareH+=Math.max(0,capHours(sp,m,st==="active"?today():null)-open/pointsPerHour());}});
  /* ratios are worked out inside each team, in that team's own points, then averaged across teams by the company's hours there */
  const ended=!sp?[]:sprintStatus(sp)==="finished"?[sp].concat(history(sp,2)):history(sp,3),acc=Object.create(null);
  ended.forEach(e=>{const cset=e.committed?new Set(e.committed):null,wd=workingDays(e),from=wd.length>=3?wd[Math.floor(wd.length*0.8)]:null;
   liveStories(e).forEach(s=>{const c=byId[s.pid];if(!c)return;const a=acc[c]=acc[c]||{n:0,cPts:0,cDone:0,all:0,open:0,dn:0,late:0},dn=doneBy(s,e);a.n++;a.all+=s.points;if(!dn)a.open+=s.points;
    if(!cset||cset.has(s.id)){a.cPts+=s.points;if(dn)a.cDone+=s.points;}if(dn&&s.closed&&from){a.dn+=s.points;if(s.closed>=from)a.late+=s.points;}});});
  Object.entries(acc).forEach(([c,a])=>{const x=get(c);x.teams.add(T.name);if(a.n>=3)x.per.push({w:tw[c]||1,n:a.n,sayDo:a.cPts?a.cDone/a.cPts:null,spill:a.all?a.open/a.all:null,late:a.dn?a.late/a.dn:null});});
  blockersFor(T).filter(b=>b.status==="open"&&byId[b.owner]).forEach(b=>{const x=get(byId[b.owner]);x.blk++;x.blkAge+=bAge(b);});}));
 const avg=(per,k)=>{const p=per.filter(q=>q[k]!=null);if(sum(p,q=>q.n)<5)return null;const w=sum(p,q=>q.w);return w?sum(p,q=>q[k]*q.w)/w:null;};
 let list=Object.values(C);const small=list.filter(x=>x.ppl.size<MINCO);
 /* companies under MINCO people are folded together so no row describes one or two individuals */
 if(small.length){list=list.filter(x=>x.ppl.size>=MINCO);const o={name:"Other companies",other:small.length,ppl:new Set(),teams:new Set(),prom:0,avail:0,spareH:0,blk:0,blkAge:0,per:[]};
  small.forEach(x=>{x.ppl.forEach(p=>o.ppl.add(x.name+"|"+p));x.teams.forEach(t=>o.teams.add(t));["prom","avail","spareH","blk","blkAge"].forEach(k=>o[k]+=x[k]);o.per.push(...x.per);});list.push(o);}
 return list.map(x=>Object.assign(x,{people:x.ppl.size,hidden:x.ppl.size<MINCO,teams:[...x.teams].sort(),sayDo:avg(x.per,"sayDo"),spill:avg(x.per,"spill"),lateRate:avg(x.per,"late"),availRate:x.prom?x.avail/x.prom:null}))
  .sort((a,b)=>(a.other?1:0)-(b.other?1:0)||a.name.localeCompare(b.name));}
const MINCO=3;
/* Leadership → Companies: company totals only, with the caveats */
function viewCompanies(){const R=companyStats();
 if(!R.length)return `<div class="card"><h2>Companies</h2><p>When several companies supply people to the program, add each person's company under Team and leave. This tab then compares them: promised against available capacity, spare capacity now, say/do, spillover, work finished in the last days and open blockers.</p></div>`;
 let h=`<div class="method"><b>Indicators to discuss, not a scorecard.</b> Story points mean different things in different teams, so companies aren't compared on velocity. This shows supply (promised against available hours), reliability (say/do and spillover over the last three ended sprints) and a quality signal (share of finished work closed in the last 20% of the sprint, often testing squeezed in late). Ratios are worked out inside each team, in that team's own points, then averaged by the company's hours in each team. "–" means too few stories to judge.</div>`;
 h+=`<div class="card"><h2>By company</h2><div class="scroll"><table><thead><tr><th>Company</th><th>Teams</th><th>People</th><th>Promised hours</th><th>Available after leave</th><th>Spare now (hours)</th><th>Say/do</th><th>Spillover</th><th>Finished late</th><th>Open blockers</th></tr></thead><tbody>`;
 R.forEach(x=>{if(x.hidden){h+=`<tr><td><b>${esc(x.name)}</b>${x.other?` <span class="muted small-t">(${x.other})</span>`:""}</td><td class="small-t">${esc(x.teams.join(", "))}</td><td>${x.people}</td><td colspan="7" class="muted small-t">Fewer than ${MINCO} people, so not shown: it would describe individuals.</td></tr>`;return;}
  const cls=(v,bad,warn,hi)=>v==null?"":(hi?v>bad:v<bad)?"c-bad":(hi?v>warn:v<warn)?"c-warn":"";
  h+=`<tr><td><b>${esc(x.name)}</b>${x.other?` <span class="muted small-t">(${x.other} with under ${MINCO} people each)</span>`:""}</td><td class="small-t">${esc(x.teams.join(", "))}</td><td>${x.people}</td><td>${fmt(Math.round(x.prom))}</td>
   <td>${fmt(Math.round(x.avail))} <span class="chip ${cls(x.availRate,0.8,0.9)}" style="margin:0">${pctTxt(x.availRate)}</span></td><td>${fmt(Math.round(x.spareH))}</td>
   <td><span class="chip ${tSayDo(x.sayDo)?"c-"+tSayDo(x.sayDo):""}" style="margin:0">${pctTxt(x.sayDo)}</span></td><td><span class="chip ${tSpill(x.spill)?"c-"+tSpill(x.spill):""}" style="margin:0">${pctTxt(x.spill)}</span></td>
   <td><span class="chip ${cls(x.lateRate,0.5,0.3,true)}" style="margin:0">${pctTxt(x.lateRate)}</span></td><td>${x.blk?x.blk+" · avg "+Math.round(x.blkAge/x.blk)+" days":"0"}</td></tr>`;});
 h+=`</tbody></table></div><p class="muted small-t">Promised: working days × focus hours × each person's % on the team, for the current sprint. Available: the same after leave. Spare now: focus hours left minus the hours of open work assigned. People counts each person once, even across teams. Blockers count those owned by the company's people. Companies with fewer than 3 people are grouped, so no row describes individuals.</p></div>`;
 const J=R.filter(x=>!x.hidden&&(x.sayDo!=null||x.spill!=null));
 if(J.length)h+=`<div class="grid two"><div class="card"><h2>Say/do by company</h2>${hbars(J.map(x=>({label:x.name,v:x.sayDo==null?null:x.sayDo*100,txt:pctTxt(x.sayDo),tone:tSayDo(x.sayDo)})),{max:100,mark:RL().sdWarn,markLabel:"Target "+RL().sdWarn+"%",label:"Say/do by company"})}</div><div class="card"><h2>Capacity available after leave</h2>${hbars(R.filter(x=>!x.hidden).map(x=>({label:x.name,v:x.availRate==null?null:x.availRate*100,txt:pctTxt(x.availRate),tone:toneLo(x.availRate,0.8,0.9)})),{max:100,label:"Share of promised hours available after leave, by company"})}</div></div><div class="grid two"><div class="card"><h2>Spillover by company</h2>${hbars(J.map(x=>({label:x.name,v:x.spill==null?null:x.spill*100,txt:pctTxt(x.spill),tone:tSpill(x.spill)})),{max:50,label:"Spillover by company"})}<p class="muted small-t" style="margin:6px 0 0">Share of points still open at the end of each sprint, last three ended sprints.</p></div><div class="card"><h2>Finished late</h2>${hbars(J.map(x=>({label:x.name,v:x.lateRate==null?null:x.lateRate*100,txt:pctTxt(x.lateRate),tone:toneHi(x.lateRate,0.3,0.5)})),{max:60,label:"Share of finished work closed in the last 20% of the sprint, by company"})}<p class="muted small-t" style="margin:6px 0 0">Share of finished work closed in the last 20% of the sprint. High values often mean testing squeezed in late.</p></div></div>`;
 return h;}

