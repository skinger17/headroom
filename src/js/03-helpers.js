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
function sprint(){return S.sprints.find(x=>x.id===S.current)||null;}
/* a person on the selected team by id */
function member(id){return S.team.find(m=>m.id===id);}
/* people on the selected team who aren't archived */
function activeTeam(){return S.team.filter(m=>!m.archived);}

/* calendar days in sprint, flagged */
function sprintDays(sp){return memo("days",sp.start+"|"+sp.end,()=>{const out=[],hol=holidayMap(),ww=S.settings.workWeek;let d=sp.start,g=0;
 while(d<=sp.end&&g++<800){const wd=parseIso(d).getDay();if(ww.includes(wd))out.push({date:d,holiday:hol[d]||null});d=addDays(d,1);}return out;});}
/* callers must not change the returned arrays: they are shared within one render */
function workingDays(sp){return memo("wd",sp.start+"|"+sp.end,()=>sprintDays(sp).filter(x=>!x.holiday).map(x=>x.date));}
/* the end date for a sprint of len working days, skipping weekends and holidays */
function endFromLength(start,len){let d=start,n=0,hol=holidayMap(),ww=S.settings.workWeek,guard=0;
 while(guard++<400){const wd=parseIso(d).getDay();if(ww.includes(wd)&&!hol[d]){n++;if(n>=len)return d;}d=addDays(d,1);}return d;}

