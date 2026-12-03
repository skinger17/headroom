/* ---------- capacity ---------- */
function pctFor(sp,m){const o=sp.pct&&sp.pct[m.id];return o==null||o===""?(m.pct==null?100:m.pct):o;}
/* a person's attendance code on a day ('' means working) */
/* a mark in the sprint wins; with no mark, planned leave on the person counts */
function code(sp,pid,d){const c=(sp.att[pid]||{})[d];if(c)return c;if(RETCUT&&sp.end<RETCUT)return "";return planCode(personIdx().get(pid),d);}
/* true when a day's status comes from planned leave rather than a mark in the sprint */
function fromPlan(sp,pid,d){return !(sp.att[pid]||{})[d]&&!(RETCUT&&sp.end<RETCUT)&&!!planCode(personIdx().get(pid),d);}
/* a person's focus hours in a sprint (from fromDate if given): attendance × focus hours × % on team, minus team events, Scrum events and the unplanned-work reserve unless gross */
function capHours(sp,m,fromDate,gross){const st=S.settings,pct=pctFor(sp,m)/100;let h=0,avail=0;
 const days=personDays(sp,m);
 days.forEach(d=>{if(fromDate&&d<fromDate)return;const v=DAYVAL[code(sp,m.id,d)]??1;avail+=v;let dh=v*st.focusHours;
   (sp.events||[]).forEach(e=>{if(e.date===d)dh-=Math.min(dh,(Number(e.hours)||0)*v);});h+=Math.max(0,dh)*pct;});
 const sm=!fromDate&&sp.attSum&&sp.attSum[m.id];if(sm){const off=(sm.P||0)+(sm.HD||0)*0.5;avail-=off;h-=off*st.focusHours*pct;h+=(sm.ev||0)*pct;}
 /* Scrum event hours are spread over the days the person is actually working */
 if(days.length)h-=(Number(st.ceremonyHours)||0)*pct*(avail/days.length);
 /* time set aside for incidents and support work that never becomes a story */
 if(!gross&&on("unplanned")){const rs=(activeT()||{}).reserve||0;h*=1-rs/100;}
 return Math.max(0,h);}
/* the share of a story in test that still counts against its developer, for fixes that come back from testing */
function testShare(){const v=S.settings.testShare;return (v==null?15:v)/100;}
/* points a person still has to deliver: a story in test counts only that share for a developer (in full for a tester, and in full again once it goes back to in progress) */
function openWork(sp,m){const own=sum(personStories(sp,m.id).filter(s=>!doneBy(s,sp)),s=>inTest(s)&&!isQA(m)?s.points*testShare():s.points);return isQA(m)?own+qaQueue(sp,m):own;}
/* testers carry the part of the test queue that no longer counts against developers, split by the time each has left */
function qaQueue(sp,m){const team=activeTeam(),qa=team.filter(isQA);if(!qa.length)return 0;const byId=new Map(team.map(p=>[p.id,p]));
 const q=sum(liveStories(sp).filter(s=>inTest(s)&&!doneBy(s,sp)&&!(byId.get(s.pid)&&isQA(byId.get(s.pid)))),s=>s.points*(1-testShare()));if(!q)return 0;
 const t=sprintStatus(sp)==="active"?today():null,left=qa.map(p=>capPts(sp,p,t)),tot=sum(left);const i=qa.indexOf(m);return tot>0?q*left[i]/tot:q/qa.length;}
/* people with room for more work in the rest of an active sprint: at least a working day free, after their open work */
function roomFor(sp){if(!sp||sprintStatus(sp)!=="active")return [];const t=today();
 return activeTeam().map(m=>{const left=capPts(sp,m,t),free=left-openWork(sp,m),nd=personDays(sp,m).length,day=nd?capPts(sp,m)/nd:0;return {m,free,left,day,days:day?free/day:0};})
  .filter(x=>x.left>0&&x.day>0&&x.free>=x.day-0.05).sort((a,b)=>b.free-a.free);}
let PPH={};
/* points per focus hour: fixed by Settings, or learned from the team's finished sprints in relative mode */
function pointsPerHour(){const st=S.settings;if(st.estimation!=="relative")return 1/st.hoursPerPoint;const k=S.active;if(PPH[k]!=null)return PPH[k];
 const fin=S.sprints.filter(x=>sprintStatus(x)==="finished"&&(x.stories||[]).length).sort((a,b)=>a.start<b.start?1:-1).slice(0,6);
 let pts=0,hrs=0;fin.forEach(x=>{pts+=donePts(x);hrs+=sum(S.team.filter(m=>!m.archived||(x.stories||[]).some(s=>s.pid===m.id)),m=>capHours(x,m));});
 PPH[k]=pts>0&&hrs>0?pts/hrs:1/st.hoursPerPoint;return PPH[k];}
/* true when relative sizing has a finished sprint to learn points per hour from */
function learnedRate(){return S.settings.estimation==="relative"&&S.sprints.some(x=>sprintStatus(x)==="finished"&&(x.stories||[]).length);}
/* capacity in points: focus hours × points per hour */
function capPts(sp,m,fromDate){return capHours(sp,m,fromDate)*pointsPerHour();}
/* hours held back for unplanned work in a sprint */
function reservedHours(sp,fromDate){const rs=on("unplanned")?(activeT()||{}).reserve||0:0;return sum(activeTeam(),m=>capHours(sp,m,fromDate,true))*rs/100;}
/* unplanned work logged in a sprint */
function interruptHours(sp){return on("unplanned")?sum(sp.interrupts||[],i=>i.hours):0;}
/* how many working days since stories were last pasted */
function dataAge(sp){if(!sp||sprintStatus(sp)!=="active")return null;if(!(sp.stories||[]).length)return workDaysBetween(sp.start,today())>=1?-1:null;const days=Object.keys(sp.snaps||{}).filter(x=>x<=today()).sort();if(sp.importedAt)days.push(iso(new Date(sp.importedAt)));if(!days.length)return null;
 const d=days.sort().pop();return workDaysBetween(d<sp.start?sp.start:d,today());}
/* warning text for how old the last stories paste is */
function staleTxt(a){return a===-1?"No stories pasted yet this sprint":a>=2?"Stories last pasted "+a+" working days ago":"";}
/* chips for a person's availability in a sprint (days off, half days, part-time) */
function leaveSummary(sp,m){let p=0,hd=0;const t=today();let offToday=false;
 personDays(sp,m).forEach(d=>{const c=code(sp,m.id,d);if(c==="P"){p++;if(d===t)offToday=true;}if(c==="HD")hd++;});
 const sm=sp.attSum&&sp.attSum[m.id];if(sm){p+=sm.P||0;hd+=sm.HD||0;}
 const out=[];if(offToday)out.push(["Not available today","c-bad"]);
 if(p)out.push(["Not available "+p+"d","c-acc"]);if(hd)out.push(["Half day ×"+hd,"c-warn"]);
 const pct=pctFor(sp,m);if(pct!=100)out.push([pct+"% on team","c-warn"]);return out;}

