/* ---------- suggested retro actions ----------
   Each rule reads the sprint's own data and proposes one action with the evidence behind it.
   Rules describe patterns, never individuals. The team decides what to adopt. */
const MLABEL={spill:"spillover",scope:"scope added",late:"points finished in the last days",big:"stories too big",blockers:"average impediment age",unplanned:"unplanned work",sayDo:"say/do",load:"planned against capacity"};
/* true if a name, user ID or email could belong to anyone on any team: any word of it matches a word of a member's name or alias */
function maybeTeam(v){if(matchPerson(v))return true;const toks=x=>norm(x).split(/[^a-z0-9]+/).filter(w=>w.length>1);const w=new Set(toks(String(v).split("@")[0]));if(!w.size)return true;
 return S.teams.some(T=>T.team.some(m=>[m.name].concat(m.aliases||[]).some(n=>toks(n).some(t=>w.has(t)))));}
/* share of done points closed in the last 20% of the sprint */
function lateShare(sp){const wd=workingDays(sp);if(wd.length<3)return null;const from=wd[Math.floor(wd.length*0.8)];const dn=liveStories(sp).filter(s=>doneBy(s,sp)&&s.closed),p=sum(dn,s=>s.points);
 return p>=5?sum(dn.filter(s=>s.closed>=from),s=>s.points)/p:null;}
/* the value of one retro metric in a sprint, to measure an action's effect */
function metricVal(sp,k){const live=liveStories(sp),planned=sum(live,s=>s.points);
 if(k==="spill")return planned?sum(live.filter(s=>!doneBy(s,sp)),s=>s.points)/planned:null;
 if(k==="scope")return sp.committed?scope(sp).pct:null;
 if(k==="late")return lateShare(sp);
 if(k==="big"){const half=S.settings.sprintDays*S.settings.focusHours*pointsPerHour()/2;return live.filter(s=>s.points>half).length;}
 if(k==="blockers"){const bl=blockersFor(activeT()).filter(b=>b.kind==="impediment"&&b.raised>=sp.start&&b.raised<=sp.end);return bl.length?sum(bl,bAge)/bl.length:0;}
 if((k==="unplanned"||k==="load")&&noCap())return null;
 if(k==="unplanned"){const g=sum(activeTeam(),m=>capHours(sp,m,null,true));return g?interruptHours(sp)/g:null;}
 if(k==="sayDo")return sayDo(sp);
 if(k==="load"){const c=sum(activeTeam(),m=>capPts(sp,m));return c?planned/c:null;}return null;}
/* display text for a retro metric value */
function metricFmt(k,v){return v==null?"–":k==="big"?String(v):k==="blockers"?fmt(v)+" days":pctTxt(v);}
/* data-driven suggestions for the retro, each with its evidence, severity and a metric to check later */
function suggestRetro(sp){const out=[],st=S.settings,T=activeT(),team=activeTeam(),live=liveStories(sp),planned=sum(live,s=>s.points),fin=sprintStatus(sp)==="finished";
 const dis=sp.dismissed||{},pl=(n,one,many)=>n+" "+(n===1?one:many);
 const add=(id,cat,sev,evidence,action,metric)=>out.push({id,cat,sev,evidence,action,metric:metric||"",value:metric?metricVal(sp,metric):null,dismissed:!!dis[id],adopted:(T.actions||[]).some(a=>a.rule===id&&a.status!=="done")});
 const cap=noCap()?0:sum(team,m=>capPts(sp,m)),open=sum(live.filter(s=>!doneBy(s,sp)),s=>s.points);
 if(!live.length)return out;
 if(fin&&planned&&open/planned>0.15){const h3=history(sp,3).map(sayDo).filter(v=>v!=null),r=h3.length?sum(h3)/h3.length:sayDo(sp);
  add("spill","Planning",open/planned>0.25?2:1,`${pctTxt(open/planned)} of planned work (${fmt(open)} pts) was left open at the end.`,r!=null&&!noCap()?`Plan the next sprint to the safe commit (capacity × ${pctTxt(Math.min(1,r))} say/do, about ${fmt(cap*Math.min(1,r))} pts at this sprint's capacity) instead of ${fmt(planned)} pts.`:noCap()?"Plan fewer points next sprint: start from the team's velocity, not from the backlog.":"Plan fewer points next sprint: start from capacity, not from the backlog.","spill");}
 if(cap&&planned>cap*1.05)add("over","Planning",planned>cap*1.25?2:1,`${fmt(planned)} pts were planned against ${fmt(cap)} pts of capacity (${pctTxt(planned/cap)}).`,"Start sprint planning from the capacity figure on the Dashboard and stop adding stories when it's reached.","load");
 const sc=sp.committed?scope(sp):null;
 if(sc&&(sc.pct>0.1||sc.unPts>0)){const by=Object.create(null);sc.a.forEach(s=>{const k=s.openedBy||"";if(k&&!maybeTeam(k))by[k]=(by[k]||0)+s.points;}); /* name a requester only when they can't be a team member */const top=Object.entries(by).sort((a,b)=>b[1]-a[1])[0];
  add("scope","Scope",sc.unPts&&sc.pct>0.1?2:1,`${fmt(sc.aPts)} pts were added after the start (${pctTxt(sc.pct)} of the commitment), ${fmt(sc.unPts)} pts without a recorded approval${top?". Most came from "+top[0]+" ("+fmt(top[1])+" pts)":""}.`,"Agree an intake rule: nothing enters mid-sprint without the Product Owner's yes, and something of the same size comes out.","scope");}
 {const ru=remUnexplained(sp);if(ru.length)add("removedWhy","Scope",2,`${ru.length} ${ru.length===1?"story was":"stories were"} taken out during the sprint with no reason recorded.`,"Agree as a team: a story leaves the sprint only after a word with the Product Owner, and the reason goes in Headroom. It's about the process, not who did it.","");}
 if(sc&&sc.remPts+Math.abs(sc.reDelta)>=Math.max(5,sc.c*0.1))add("churn","Refinement",1,`${fmt(sc.remPts)} pts were removed and ${sc.reDelta>0?"+":""}${fmt(sc.reDelta)} pts re-estimated during the sprint.`,"Spend more refinement time on acceptance criteria and sizing before stories enter a sprint.","scope");
 const prev=S.sprints.filter(x=>x.start<sp.start),rep=live.filter(s=>!doneBy(s,sp)&&prev.some(p=>(p.stories||[]).some(o=>o.id===s.id)));
 if(rep.length)add("repeat","Stories",rep.length>2?2:1,`${pl(rep.length,"open story has","open stories have")} already been through an earlier sprint: ${rep.slice(0,3).map(s=>s.id).join(", ")}${rep.length>3?" and more":""}.`,"Before planning, split these or send them back to refinement instead of carrying them over as they are.","");
 const half=st.sprintDays*st.focusHours*pointsPerHour()/2,big=live.filter(s=>s.points>half);
 if(big.length)add("big","Stories",1,`${pl(big.length,"story is","stories are")} bigger than half a person's sprint (${fmt(half)} pts).`,`Split anything over ${fmt(Math.floor(half))} pts at refinement so it can finish inside one sprint.`,"big");
 const unp=live.filter(s=>s.unpointed&&stState(s)!=="done");if(unp.length)add("unpointed","Stories",1,`${pl(unp.length,"story was","stories were")} in the sprint without points.`,"Estimate every story at refinement; unestimated work can't be counted against capacity.","");
 const ls=lateShare(sp);if(ls!=null&&ls>=0.5)add("late","Flow",1,`${pctTxt(ls)} of the finished points closed in the last 20% of the sprint.`,"Limit work in progress (for example 2 stories per person) and finish stories before starting new ones, so work lands steadily.","late");
 const end=fin?sp.end:today(),stale=live.filter(s=>stState(s)==="open"&&stateAge(s,sp,end)>=st.staleDays);
 if(stale.length>=3)add("stale","Flow",1,`${stale.length} open stories sat in the same state for ${st.staleDays} or more working days.`,"Walk the board at stand-up and raise anything stuck as a blocker the same day.","");
 const bl=blockersFor(T).filter(b=>b.raised&&b.raised>=sp.start&&b.raised<=sp.end),slow=bl.filter(b=>b.kind==="impediment"&&bAge(b)>2);
 if(slow.length)add("imped","Blockers",slow.length>1?2:1,`${pl(slow.length,"impediment","impediments")} stayed open more than 2 working days (longest ${Math.max(...slow.map(bAge))}).`,"Escalate any impediment still open after 2 working days: the Scrum Master takes it to Scrum of Scrums or management that day.","blockers");
 const lateDeps=bl.filter(b=>b.kind!=="impediment"&&b.due&&(b.status==="open"?today():b.resolvedAt||today())>b.due);
 if(lateDeps.length){const who=[...new Set(lateDeps.map(bWho))].join(", ");add("deps","Dependencies",1,`${pl(lateDeps.length,"dependency","dependencies")} missed the needed-by date (${who}).`,`Agree needed-by dates with ${who} at Scrum of Scrums before sprint planning, and schedule the dependent stories later in the sprint.`,"");}
 const res=noCap()?0:reservedHours(sp),used=noCap()?0:interruptHours(sp),gross=noCap()?0:sum(team,m=>capHours(sp,m,null,true));
 if(res&&used>res*1.2)add("unpl-up","Unplanned work",1,`Unplanned work took ${fmt(used)} h against a reserve of ${fmt(res)} h.`,`Raise the reserve to about ${Math.round(used/gross*100)}% on the Team and leave page, and look at what's driving the incidents.`,"unplanned");
 else if(!res&&gross&&used>gross*0.1)add("unpl-none","Unplanned work",1,`Unplanned work took ${fmt(used)} h (${pctTxt(used/gross)} of focus hours) with no reserve set.`,`Set a reserve of about ${Math.round(used/gross*100)}% so planning allows for it.`,"unplanned");
 else if(res&&fin&&used<res*0.5)add("unpl-down","Unplanned work",1,`Only ${fmt(used)} h of the ${fmt(res)} h reserve was used.`,`Lower the reserve to about ${Math.max(5,Math.round(used/gross*20)*5)}% and plan more sprint work.`,"unplanned");
 const loads=noCap()?[]:team.map(m=>{const c=capPts(sp,m);return c?sum(personStories(sp,m.id),s=>s.points)/c:null;}).filter(v=>v!=null);
 if(loads.some(v=>v>1.3)&&loads.some(v=>v<0.6))add("uneven","Planning",1,"Load was uneven: some people had more than 130% of their capacity while others had under 60%.","Check each person's load on the Dashboard before committing, and pair on the biggest stories.","");
 const two=sortedSprints().filter(x=>x.start<=sp.start).slice(-2);
 if(two.length===2&&two.every(x=>x.goalStatus==="missed"||x.goalStatus==="partly"))add("goal","Goals",2,"The sprint goal wasn't fully met in the last two sprints.","Agree one smaller sprint goal first, then pick only the stories it needs.","");
 else if(!sp.goal)add("nogoal","Goals",1,"This sprint had no goal.","Set one sprint goal at planning so the team can say no to work that doesn't serve it.","");
 const sds=sortedSprints().filter(x=>x.start<=sp.start&&sprintStatus(x)==="finished").slice(-3).map(sayDo);
 if(sds.length===3&&sds.every(v=>v!=null)&&sds[0]>sds[1]&&sds[1]>sds[2])add("saydo","Planning",1,`Say/do has fallen three sprints in a row: ${sds.map(pctTxt).join(" → ")}.`,"Look at what took time away from committed work; the Scope changes and Unplanned work tabs usually show it.","sayDo");
 const absent=lostHours(sp,"P")+lostHours(sp,"HD")/2;
 if(gross+absent&&absent/(gross+absent)>0.2)add("absence","Capacity",1,`Leave and absence took ${pctTxt(absent/(gross+absent))} of the team's time.`,"Make sure knowledge is shared so absence doesn't block work, and mark planned leave before planning.","");
 const sus=standupsOf(sp).filter(r=>suEndTime(r)&&r.entries.length),days=[...new Set(sus.map(r=>r.date))];
 if(on("standup")&&days.length>=3){const over=days.filter(d=>sum(sus.filter(r=>r.date===d),suDur)>SU_LIMIT);if(over.length/days.length>=0.3)add("standup-long","Stand-up",1,`The stand-up ran over 15 minutes on ${over.length} of ${days.length} days.`,"Walk the board instead of going person by person, and take problem-solving to a huddle straight after.","");
  const cnt=Object.create(null);sus.forEach(r=>r.entries.forEach(e=>{if(e.story&&e.same)cnt[e.story]=(cnt[e.story]||0)+1;}));const stuck=Object.keys(cnt).filter(k=>cnt[k]>=3&&live.some(s=>s.id===k&&!doneBy(s,sp)));
  if(stuck.length)add("standup-stuck","Stand-up",stuck.length>2?2:1,`${pl(stuck.length,"story was","stories were")} reported "same as yesterday" at 3 or more stand-ups: ${stuck.slice(0,3).join(", ")}${stuck.length>3?" and more":""}.`,"Ask what would finish each one, not what was done. Split it, swarm on it or raise the blocker.","");}
 const old=(T.actions||[]).filter(a=>a.status!=="done"&&actionAge(a)>=2);
 if(old.length)add("oldact","Retro",1,`${pl(old.length,"retro action has","retro actions have")} been open for 2 or more sprints.`,"Close or drop old actions before adding new ones, and keep no more than 3 open at a time.","");
 return out.sort((a,b)=>(a.dismissed-b.dismissed)||(b.sev-a.sev));}
/* did an action that came from a suggestion move its number? */
function actionEffect(a){if(!a.metric)return "";const from=S.sprints.find(x=>x.id===a.sprint);if(!from)return "";
 /* the starting point is the sprint the action came from, measured once that sprint has ended */
 const base=a.baseline!=null?a.baseline:sprintStatus(from)==="finished"?metricVal(from,a.metric):null;
 if(base==null)return sprintStatus(from)==="finished"?"":`measured once ${from.name} ends`;
 const later=sortedSprints().filter(x=>x.start>from.start&&sprintStatus(x)==="finished"&&(x.stories||[]).length).pop();
 if(!later)return `${MLABEL[a.metric]} was ${metricFmt(a.metric,base)}; no finished sprint since`;
 const v=metricVal(later,a.metric);if(v==null)return "";const better=a.metric==="sayDo"?v>base:v<base,same=Math.abs(v-base)<(a.metric==="big"?1:a.metric==="blockers"?0.5:0.02);
 return `${MLABEL[a.metric]} ${metricFmt(a.metric,base)} → ${metricFmt(a.metric,v)} in ${later.name}${same?" (about the same)":better?" (better)":" (worse)"}`;}
let SUGALL=false;
