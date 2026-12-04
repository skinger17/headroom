/* ---------- import parsing ---------- */
function parseTable(text){text=text.replace(/^﻿/,"");const first=text.split(/\r?\n/)[0]||"";
 const delim=first.includes("\t")?"\t":(first.split(";").length>first.split(",").length?";":",");
 const rows=[];let row=[],f="",q=false;
 for(let i=0;i<text.length;i++){const c=text[i];
  if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++;}else q=false;}else f+=c;}
  else if(c==='"'&&f==="")q=true;else if(c===delim){row.push(f);f="";}
  else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(f);f="";if(row.some(x=>x.trim()!==""))rows.push(row);row=[];}
  else f+=c;}
 row.push(f);if(row.some(x=>x.trim()!==""))rows.push(row);
 if(rows.length<2)return null;return {headers:rows[0].map(h=>h.trim()),rows:rows.slice(1)};}
/* matches export headers to Headroom's fields using the known ServiceNow, Jira and Azure DevOps column names */
function guessMap(headers,preset){const H=headers.map(norm),m={};const order=preset&&PRESETS[preset]?[PRESETS[preset]]:[PRESETS.servicenow,PRESETS.jira,PRESETS.ado];
 FIELDS.forEach(([k])=>{for(const p of order){const i=H.findIndex(h=>p[k].includes(h));if(i>=0){m[k]=i;return;}}m[k]=-1;});return m;}
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
/* a valid YYYY-MM-DD from parts, or '' (rejects 31 February and years outside 2000–2100) */
function mkDate(y,mo,d){if(y<2000||y>2100)return "";const t=new Date(y,mo-1,d);return t.getFullYear()===y&&t.getMonth()===mo-1&&t.getDate()===d?iso(t):"";}
/* reads the date formats exports use (ISO, 12-Jan-2027, Jan 12 2027, 12/01/2027 by the date-order setting) */
function parseDate(v){v=String(v||"").trim();if(!v)return "";let m;
 if((m=v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)))return mkDate(+m[1],+m[2],+m[3]);
 if((m=v.match(/^(\d{1,2})[\/\-\s]([A-Za-z]{3})[A-Za-z]*[\/\-\s](\d{2,4})/))){const y=+m[3]<100?2000+ +m[3]:+m[3];const mo=MON[m[2].toLowerCase()];if(mo)return mkDate(y,mo,+m[1]);}
 if((m=v.match(/^([A-Za-z]{3})[A-Za-z]*\s+(\d{1,2}),?\s+(\d{4})/))){const mo=MON[m[1].toLowerCase()];if(mo)return mkDate(+m[3],mo,+m[2]);}
 if((m=v.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/))){let a=+m[1],b=+m[2],y=+m[3];if(y<100)y+=2000;let d,mo;
   if(a>12){d=a;mo=b;}else if(b>12){mo=a;d=b;}else if(S.settings.dateOrder==="MDY"){mo=a;d=b;}else{d=a;mo=b;}
   return mkDate(y,mo,d);}
 if(!/\b(19|20)\d{2}\b/.test(v))return "";const t=Date.parse(v);if(isNaN(t))return "";const dt=new Date(t);return mkDate(dt.getFullYear(),dt.getMonth()+1,dt.getDate());}
/* give unassigned stories in every sprint of this team an owner, after people or their other names change */
function relink(){S.sprints.forEach(x=>(x.stories||[]).forEach(st=>{if(!st.pid&&st.assignee)st.pid=matchPerson(st.assignee);}));}
/* the person an export's assignee refers to: full name, 'Last, First', another name, or a unique first name */
function matchPerson(name){const n=norm(name);if(!n)return null;
 let m=S.team.find(p=>norm(p.name)===n);if(m)return m.id;
 if(n.includes(",")){const [l,f]=n.split(",").map(x=>x.trim());m=S.team.find(p=>norm(p.name)===f+" "+l);if(m)return m.id;}
 m=S.team.find(p=>(p.aliases||[]).map(norm).includes(n));if(m)return m.id;
 const firsts=S.team.filter(p=>norm(p.name).split(" ")[0]===n.split(" ")[0]&&norm(p.name).split(" ").length===1);if(firsts.length===1)return firsts[0].id;
 return null;}
/* stories from the mapped export rows (only the chosen sprint's rows, if there's a Sprint column) */
/* points from an export cell: a number ("5"), a label with a number ("Med (4)", "High - 8"), or a label set in Settings → States ("Large=13") */
function readPoints(v){const t=String(v||"").trim();if(!t)return NaN;const n=parseFloat(t.replace(",","."));if(!isNaN(n)&&/^[\d.,\s]+$/.test(t))return n;
 const lab=norm(t);for(const pair of String(S.settings.pointLabels||"").split(/[;\n]/)){const i=pair.indexOf("=");if(i<1)continue;if(norm(pair.slice(0,i))===lab){const x=parseFloat(pair.slice(i+1).replace(",","."));if(!isNaN(x))return x;}}
 /* only "Label (4)" or "Label - 4" forms: an ID, a date or a range must not be read as points */
 const m=t.match(/^[^()]*\(\s*(\d+(?:[.,]\d+)?)\s*\)\s*$/)||t.match(/^\s*[A-Za-z][A-Za-z .]*?(?:\s+|\s*[-:\u2013]\s*)(\d+(?:[.,]\d+)?)\s*$/);const x=m?parseFloat(m[1].replace(",",".")):NaN;return x>100?NaN:x;}
/* a story the Scrum tool marks as blocked: a Blocked/Flagged column that's set, or a state listed under Settings → States → Blocked */
function truthy(v){return /^(true|yes|y|1|x|blocked|impediment|flagged)$/i.test(String(v||"").trim());}
function isBlocked(s){return stState(s)==="open"&&(!!s.blocked||listSet(S.settings.blockedStates).has(norm(s.state)));}
function buildStories(d){const m=d.map,g=k=>m[k]>=0;const rows=d.table.rows.filter(r=>(!g("sprint")||!d.sprintVal||(r[m.sprint]||"").trim()===d.sprintVal)&&(!g("module")||!d.moduleVal||d.moduleVal==="*"||(r[m.module]||"").trim()===d.moduleVal));
 return rows.map(r=>{const v=k=>g(k)?(r[m[k]]||"").trim():"";const raw=v("points"),pts=readPoints(raw);
  return {id:storyId(v("id")),title:v("title"),assignee:v("assignee"),pid:matchPerson(v("assignee")),points:isNaN(pts)?0:Math.min(1000,Math.max(0,pts)),unpointed:isNaN(pts)||pts===0,rawPoints:isNaN(pts)&&raw?raw.slice(0,40):"",blocked:truthy(v("blocked")),
   state:v("state"),openedBy:v("openedBy"),epic:v("epic"),closed:parseDate(v("closed")),updated:parseDate(v("updated")),created:parseDate(v("created"))};})
  /* rows without an ID are skipped; a repeated ID keeps its first row */
  .filter((seen=>s=>s.id&&!seen.has(s.id)&&seen.add(s.id))(new Set()));}
/* replaces the sprint's stories with the new paste, keeping first-seen and done-seen days, logging removals and re-estimates, fixing the commitment on the first paste and recording today's numbers */
function doImport(){const sp=sprint();if(!sp)return;MEMO=new WeakMap();const blk0=new Set(blockedOpen().map(e=>e.id));const d=importDraft;const fresh=buildStories(d);const oldM=new Map((sp.stories||[]).map(s=>[s.id,s])),old=id=>oldM.get(id);
 /* the day the export was taken: today, or an earlier day the person picked (an export from the sprint's first day counts as day one) */
 const now=today(),pick=IMPORT_ASOF||d.fileDate||"",t=ISO.test(pick)&&pick<=now?pick:now;
 /* an export older than the last one only fills in that day's history: the newer stories stay as they are */
 const lastDay=sp.importedAt?iso(new Date(sp.importedAt)):null;
 if(lastDay&&t<lastDay&&(sp.stories||[]).length){const tmp=Object.assign({},sp,{stories:fresh});sp.snaps=sp.snaps||{};let snap=false;
  if(t>=sp.start&&t<=sp.end&&workingDays(sp).includes(t)){sp.snaps[t]=snapNow(tmp);snap=true;}
  const day=t<sp.start?sp.start:t;fresh.forEach(f=>{const o=old(f.id);if(o&&(!o.firstSeen||day<o.firstSeen))o.firstSeen=day;});
  IMPORT_ASOF="";logChange("Loaded the "+niceDate(t)+" export of "+sp.name+" as history");save();
  msg={ok:"Loaded the "+niceDate(t)+" export as history"+(snap?": it fills in that day on the burndown":"")+". The sprint's current stories, from the newer export, stay as they are."};importDraft=null;tab="dash";return;}
 const seenDay=t<sp.start?sp.start:t>sp.end?sp.end:t;
 fresh.forEach(s=>{const o=old(s.id);s.firstSeen=o?o.firstSeen:seenDay;const isDone=stState(s)==="done";s.doneSeen=isDone?(o&&o.doneSeen?o.doneSeen:seenDay):null;
  /* when the story's state last changed, as seen by this sprint's exports: kept while the state stays the same.
     First seen: the export's Updated date if it falls in the sprint (the state can't be older than the last edit), else the sprint start */
  if(o&&norm(o.state)===norm(s.state))s.stateSince=stateStart(o,sp);
  else if(o)s.stateSince=seenDay;
  else{const u=s.updated&&s.updated>sp.start?s.updated:sp.start;s.stateSince=u<seenDay?u:seenDay;}});
 /* scope-change log: compare with the previous import of this sprint */
 const overlap=fresh.some(s=>oldM.has(s.id));sp.changes=overlap?(sp.changes||[]):[];
 if(overlap){const ids=new Set(fresh.map(s=>s.id)),log=(c)=>{const ex=sp.changes.find(x=>x.type===c.type&&x.id===c.id&&x.date===c.date);if(!ex)sp.changes.push(c);else if(c.type==="reestimated")ex.to=c.to;};
  const byId=new Map(fresh.map(x=>[x.id,x]));
  [...oldM.values()].forEach(o=>{if(stState(o)==="done"||stState(o)==="cancel")return;const f=byId.get(o.id);
   if(!f||stState(f)==="cancel")log({type:"removed",id:o.id,title:o.title,points:o.points,owner:o.pid,by:o.openedBy||"",date:seenDay});});
  fresh.forEach(f=>{const o=old(f.id);if(o&&!o.unpointed&&o.points!==f.points)log({type:"reestimated",id:f.id,title:f.title,from:o.points,to:f.points,owner:f.pid,date:seenDay});});}
 if(!overlap)sp.approvals={};
 fresh.forEach(f=>{delete f.rawPoints;});sp.stories=fresh;{const T=activeT();if(T&&d.map.module>=0)T.moduleVal=d.moduleVal||"";}
 /* first import fixes the commitment: everything, unless the sprint already started and Created dates show later additions */
 if(sp.committed&&!fresh.some(s=>sp.committed.includes(s.id)))sp.committed=null; /* a completely different export: start the commitment again */
 if(!sp.committed){const late=t>sp.start&&d.map.created>=0;sp.committed=fresh.filter(s=>stState(s)!=="cancel"&&(!late||!s.created||s.created<=sp.start)).map(s=>s.id);}
 logChange("Pasted "+fresh.length+" stories into "+sp.name+(t!==now?", as of "+niceDate(t):""));
 sp.snaps=sp.snaps||{};if(t>=sp.start&&t<=sp.end&&workingDays(sp).includes(t))sp.snaps[t]=snapNow(sp);
 {const at=t===now?new Date().toISOString():t+"T12:00:00";/* loading an older export after a newer one doesn't make the data look older */if(!sp.importedAt||Date.parse(at)>Date.parse(sp.importedAt)||t===now)sp.importedAt=at;}IMPORT_ASOF="";S.mapping={map:d.map,preset:d.preset,headers:d.table.headers};save();
 const un=fresh.filter(s=>s.assignee&&!s.pid).length;
 MEMO=new WeakMap();const back=blk0.size?blk0.size-blockedOpen().filter(e=>blk0.has(e.id)).length:0;
 msg={ok:"Imported "+fresh.length+" stories into "+sp.name+(t!==now?" as of "+niceDate(t):"")+"."+(un?" "+un+" have an assignee that isn't on your team yet.":"")+(back>0?" "+back+(back===1?" story":" stories")+" from the blocked list came back unblocked.":""),extra:back>0?" "+back+(back===1?" story":" stories")+" from the blocked list came back unblocked.":""};importDraft=null;tab="dash";}


/* an export's Sprint value names this sprint: "Proj\\Team\\Sprint 24" and "PAY Sprint 24" both match "Sprint 24" */
function sprintMatch(v,name){const a=norm(String(v||"").split(/[\\/]/).pop()),b=norm(name);if(!a||!b)return false;if(a===b)return true;const ends=(x,y)=>y.length>=4&&x.length>y.length&&x.endsWith(y)&&/[\s_\-:]/.test(x[x.length-y.length-1]);return ends(a,b)||ends(b,a);}
/* signs that an export is going into the wrong sprint or team: the Sprint column, the export date, and how many names match the team */
function importChecks(d,prev,sp){const W=[];if(!sp)return W;
 if(d.map.sprint>=0){const vals=d.sprintVal?[d.sprintVal]:[...new Set(d.table.rows.map(r=>(r[d.map.sprint]||"").trim()).filter(Boolean))];
  if(vals.length&&!vals.some(v=>sprintMatch(v,sp.name))){const other=vals.length===1?S.sprints.find(x=>x!==sp&&sprintMatch(vals[0],x.name)):null;
   W.push({t:`The Sprint column says ${vals.slice(0,3).join(", ")}${vals.length>3?" and more":""}, but you're importing into ${sp.name}.`,id:other?other.id:"",name:other?other.name:""});}}
 const pick=IMPORT_ASOF||d.fileDate||"",t=ISO.test(pick)&&pick<=today()?pick:today();
 if(t>sp.end)W.push({t:`The export is from ${niceDate(t)}, after ${sp.name} ended on ${niceDate(sp.end)}.`});
 else if(workDaysBetween(t,sp.start)>5&&t<sp.start)W.push({t:`The export is from ${niceDate(t)}, more than a week before ${sp.name} starts on ${niceDate(sp.start)}.`});
 const names=[...new Set(prev.map(s=>s.assignee).filter(Boolean))];
 if(S.team.length>=2&&names.length>=2){const hit=names.filter(n=>matchPerson(n)).length;if(hit<names.length/2)W.push({t:`Only ${hit} of ${names.length} names in this export are on ${(activeT()||{}).name||"this team"}. Check you've picked the right team.`});}
 return W;}
