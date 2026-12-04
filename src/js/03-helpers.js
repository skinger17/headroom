/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
/* HTML-escapes any value before it goes into markup; every user or file value passes through this */
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
/* random ids for people, sprints and the rest; crypto gives 64 bits so two people adding things at once never collide */
function uid(){try{const a=new Uint32Array(2);crypto.getRandomValues(a);return a[0].toString(36)+a[1].toString(36).slice(0,4);}catch(e){return Math.random().toString(36).slice(2,10);}}
/* rounds to one decimal */
function r1(n){return Math.round(n*10)/10;}
/* number for display: whole numbers without decimals, others with one */
function fmt(n){const v=r1(n);return Number.isInteger(v)?String(v):v.toFixed(1);}
/* local date as YYYY-MM-DD (never UTC, so dates don't shift in India or the Americas) */
function iso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
/* YYYY-MM-DD to a local Date at midnight */
function parseIso(s){const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d);}
/* YYYY-MM-DD plus n calendar days */
function addDays(s,n){const d=parseIso(s);d.setDate(d.getDate()+n);return iso(d);}
/* today's local date as YYYY-MM-DD */
function today(){return iso(new Date());}
/* short weekday and day, for calendar headers */
function dayLabel(s){const d=parseIso(s);return d.toLocaleDateString(undefined,{weekday:"short"})+" "+d.getDate();}
/* day and month, for text */
function niceDate(s){return s?parseIso(s).toLocaleDateString(undefined,{day:"numeric",month:"short"}):"";}
/* "Done, Closed" -> Set{"done","closed"}; the same few settings strings are split thousands of times per render, so keep the results */
const LS=new Map();
function listSet(str){const k=String(str||"");let v=LS.get(k);if(!v){v=new Set(k.split(",").map(x=>x.trim().toLowerCase()).filter(Boolean));if(LS.size>50)LS.clear();LS.set(k,v);}return v;}
/* lower-case, trimmed, single-spaced: used to compare names and states */
function norm(s){return String(s||"").trim().toLowerCase().replace(/\s+/g," ");}
/* per-render caches: cleared at the start of every render(), keyed by the settings object in use (withTeam swaps it) */
let MEMO=new WeakMap();
/* caches a value for the rest of this render, per settings object (withTeam swaps settings between teams) */
function memo(kind,key,fn){let m=MEMO.get(S.settings);if(!m){m={};MEMO.set(S.settings,m);}const b=m[kind]||(m[kind]=new Map());if(b.has(key))return b.get(key);const v=fn();b.set(key,v);return v;}
function holidayMap(){return memo("hol","",()=>{const m={};S.settings.holidays.forEach(h=>m[h.date]=h.name);return m;});}
/* the selected sprint of the selected team */
/* the sprint a team opens on: the one running today, else the latest that has started, else the latest */
function bestSprint(t){const d=today(),sp=(t&&t.sprints)||[],by=(a,b)=>a.start<b.start?1:-1;const run=sp.find(x=>x.start<=d&&x.end>=d);return (run||sp.filter(x=>x.start<=d).sort(by)[0]||sp.slice().sort(by)[0]||{}).id||null;}
/* at start-up or when shared data arrives: an unset choice, or a future sprint while another runs, moves to the running one */
function fixCurrent(t){if(!t)return;const sp=t.sprints||[],c=sp.find(x=>x.id===t.current),d=today();if(!c||(c.start>d&&sp.some(x=>x.start<=d&&x.end>=d)))t.current=bestSprint(t);}
function sprint(){return S.sprints.find(x=>x.id===S.current)||null;}
/* a person on the selected team by id */
function member(id){return S.team.find(m=>m.id===id);}
/* people on the selected team who aren't archived */
function activeTeam(){return S.team.filter(m=>!m.archived);}

/* calendar days in sprint, flagged */
function sprintDays(sp){return memo("days",sp.start+"|"+sp.end,()=>{const out=[],hol=holidayMap(),ww=S.settings.workWeek;let d=sp.start,g=0;
 while(d<=sp.end&&g++<800){const wd=parseIso(d).getDay();if(ww.includes(wd))out.push({date:d,holiday:hol[d]||null});d=addDays(d,1);}return out;});}
/* reads a holiday list typed one per line as "YYYY-MM-DD Name" */
function parseHol(txt){const out=[],bad=[],seen=new Set();String(txt||"").split(/\n/).map(x=>x.trim()).filter(Boolean).forEach(l=>{const m=l.match(/^(\d{4}-\d{2}-\d{2})\s*(.*)$/);
 if(m&&isoOr(m[1],null)){if(!seen.has(m[1])){seen.add(m[1]);out.push({date:m[1],name:(m[2]||"Holiday").slice(0,100)});}}else bad.push(l.slice(0,40));});return {out,bad};}
/* everyone across all teams by id (for planned leave and calendars) */
function personIdx(){return memo("pidx","",()=>{const m=new Map();allTeams().forEach(t=>(t.team||[]).forEach(p=>{if(!m.has(p.id))m.set(p.id,p);}));(S.team||[]).forEach(p=>m.set(p.id,p));return m;});}
/* the holiday calendar a person follows: one of Settings → calendars, or null for the default list */
function calFor(m){const id=m&&m.cal;return id?(S.settings.calendars||[]).find(c=>c.id===id)||null:null;}
/* a person's holidays as date → name */
function personHol(m){const c=calFor(m);if(!c)return holidayMap();return memo("phol",c.id,()=>{const o={};c.holidays.forEach(h=>o[h.date]=h.name);return o;});}
/* the days a person can work in a sprint: the work week less their own calendar's holidays */
function personDays(sp,m){const c=calFor(m);if(!c)return workingDays(sp);const hol=personHol(m);
 return memo("pd",c.id+"|"+sp.start+"|"+sp.end,()=>{const out=[],ww=S.settings.workWeek;let d=sp.start,g=0;while(d<=sp.end&&g++<800){if(ww.includes(parseIso(d).getDay())&&!hol[d])out.push(d);d=addDays(d,1);}return out;});}
/* one person can sit in several teams (Also add, Move): their copies share a link, and planned leave entered on any copy counts for all */
/* only teams kept in this file count: a watched file from another team can't change local capacity. A group is capped, so a bad file can't stall the page */
function linked(m){if(!m)return [];const k=m.link||m.id;const g=memo("lnk","",()=>{const g=new Map();S.teams.forEach(t=>(t.team||[]).forEach(p=>{const kk=p.link||p.id;if(!g.has(kk))g.set(kk,[]);const a=g.get(kk);if(a.length<12)a.push(p);}));return g;}).get(k);return g&&g.includes(m)?g:[m];}
/* planned leave by link group and day, built once per render: date → "P" or "HD" */
function planIdx(m){const k=m.link||m.id;return memo("pli",k,()=>{const o=Object.create(null);let n=0;for(const p of linked(m))for(const x of p.leave||[]){let d=x.from,g=0;while(d<=x.to&&g++<190&&n<4000){if(!o[d]||o[d]==="HD")o[d]=x.half?"HD":"P";d=addDays(d,1);n++;}}return o;});}
/* a change to someone's planned leave reopens their leave confirmation in the sprints it touches */
function unconfirm(m,from,to){linked(m).forEach(p=>S.teams.forEach(t=>{if(!t.team.includes(p))return;(t.sprints||[]).forEach(sp=>{if(sp.start<=to&&sp.end>=from&&sp.confirm)delete sp.confirm[p.id];});}));}
/* planned leave that covers a day: Not available, or Half day */
function planCode(m,d){if(!m)return "";if(!linked(m).some(p=>p.leave&&p.leave.length))return "";return planIdx(m)[d]||"";}
/* callers must not change the returned arrays: they are shared within one render */
function workingDays(sp){return memo("wd",sp.start+"|"+sp.end,()=>sprintDays(sp).filter(x=>!x.holiday).map(x=>x.date));}
/* the end date for a sprint of len working days, skipping weekends and holidays */
function endFromLength(start,len){let d=start,n=0,hol=holidayMap(),ww=S.settings.workWeek,guard=0;
 while(guard++<400){const wd=parseIso(d).getDay();if(ww.includes(wd)&&!hol[d]){n++;if(n>=len)return d;}d=addDays(d,1);}return d;}

