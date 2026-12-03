/* ---------- shared file (OneDrive, SharePoint, any synced folder) ---------- */
/* Chrome and Edge can keep a handle to a file the user picks. Everyone points Headroom at the same file in a synced folder;
   each browser re-reads it every 15 seconds and writes its own changes, merging field by field against the last version it saw. */
const J=x=>JSON.stringify(x);
const idArr=a=>a.length===0||a.every(x=>isObj(x)&&"id" in x);
/* three-way merge: base is what this browser last synced, l its current data, r the file's. Lists of items with ids merge item by item; objects field by field; when both sides changed the same value, l wins */
function merge3(b,l,r,k){if(J(l)===J(r))return l;if(J(l)===J(b))return r;if(J(r)===J(b))return l;
 if(k==="ignore"&&Array.isArray(l)&&Array.isArray(r))return [...new Set([...l,...r])];
 if(Array.isArray(l)&&Array.isArray(r)&&idArr(l)&&idArr(r)){const B=new Map((Array.isArray(b)?b:[]).filter(isObj).map(x=>[x.id,x])),L=new Map(l.map(x=>[x.id,x])),R=new Map(r.map(x=>[x.id,x]));
  const ids=new Set([...r.map(x=>x.id),...l.map(x=>x.id)]),out=[];ids.forEach(id=>{const v=merge3(B.get(id),L.get(id),R.get(id));if(v!==undefined)out.push(v);});return out;}
 if(isObj(l)&&isObj(r)){const bb=isObj(b)?b:{},o={};new Set([...Object.keys(l),...Object.keys(r)]).forEach(k=>{if(BADK.has(k))return;const v=merge3(bb[k],l[k],r[k],k);if(v!==undefined)o[k]=v;});return o;}
 return l; /* both sides changed the same value: the person saving now wins */}
const SYNC={fh:null,saved:null,base:null,busy:false,again:false,state:"off",at:0,err:"",lastMod:0,timer:null,pending:false};
const canShare=()=>typeof window.showOpenFilePicker==="function";
/* the state without each person's own view (selected team and sprints), which is never synced */
function plain(){const d=JSON.parse(J(S));d.active=null;(d.teams||[]).forEach(t=>{t.current=null;});return d;}
/* remembers the last synced version, in memory and in this browser */
function setBase(d){SYNC.base=JSON.parse(J(d));kvSet("base",J(d)).catch(e=>console.warn(e));}
/* syncs shortly after a change, so quick edits go out together */
function scheduleSync(){if(!SYNC.fh)return;clearTimeout(SYNC.timer);SYNC.timer=setTimeout(syncNow,800);}
/* reads the shared file, merges it with local changes against the last synced version, writes the result if it differs, and takes in others' changes */
async function syncNow(){if(!SYNC.fh||NEWER)return;if(SYNC.busy){SYNC.again=true;return;}SYNC.busy=true;
 try{const f=await SYNC.fh.getFile();if(f.size>MAXFILE)throw new Error("the shared file is over "+(MAXFILE>>20)+" MB; not reading it");const local=plain();
  if(f.lastModified===SYNC.lastMod&&SYNC.base&&J(local)===J(SYNC.base)){SYNC.state="ok";SYNC.at=Date.now();renderSync();return;}
  const txt=await f.text();let remote=null;if(!txt.trim())throw new Error("the shared file is empty, maybe still syncing; not overwriting it");
  remote=JSON.parse(txt);if(!isObj(remote)||!Array.isArray(remote.teams))throw new Error("the shared file isn't Headroom data");
  if((Number(remote.version)||1)>DATA_VERSION){NEWER=Number(remote.version);throw new Error("someone is using a newer Headroom; update yours to keep syncing");}
  /* an erased or brand-new copy must not wipe the team's file: take the file instead */
  if(!local.teams.length&&!Object.keys(local.deleted||{}).length&&remote.teams.length){setBase(remote);SYNC.lastMod=f.lastModified;SYNC.state="ok";SYNC.err="";SYNC.at=Date.now();adopt(remote);return;}
  const merged=purgeDeleted(merge3(SYNC.base||remote,local,remote));
  if(!remote||J(merged)!==J(remote)){const w=await SYNC.fh.createWritable();await w.write(J(merged));await w.close();}
  SYNC.lastMod=(await SYNC.fh.getFile()).lastModified;setBase(merged);SYNC.state="ok";SYNC.err="";SYNC.at=Date.now();
  /* edits made while the file was being read or written: put them on top and push them next round */
  const now=plain();let final=merged;if(J(now)!==J(local)){final=merge3(local,now,merged);scheduleSync();}
  if(J(final)!==J(now))adopt(final);else renderSync();}
 catch(e){SYNC.state="err";SYNC.err=e&&e.message?e.message:String(e);renderSync();}
 finally{SYNC.busy=false;if(SYNC.again){SYNC.again=false;syncNow();}}}
/* take in shared data but keep this person's own selected team and sprints */
function adopt(d){const view={a:S.active,c:{}};S.teams.forEach(t=>{view.c[t.id]=t.current;});S=wrap(JSON.parse(J(d)));
 if(allTeams().some(t=>t.id===view.a))S.active=view.a;
 S.teams.forEach(t=>{t.current=view.c[t.id]&&t.sprints.find(x=>x.id===view.c[t.id])?view.c[t.id]:(t.sprints.slice().sort((a,b)=>a.start<b.start?1:-1)[0]||{}).id||null;});
 {const json=J(S),at=Date.now();STORE.at=at;try{localStorage.setItem(KEY,json);localStorage.setItem(KEY+".at",String(at));STORE.lsFull=false;}catch(e){STORE.lsFull=true;try{localStorage.removeItem(KEY);localStorage.setItem(KEY+".at",String(at));}catch(x){}}idbSave(json,at);}
 const ae=document.activeElement;if(ae&&(ae.tagName==="TEXTAREA"||(ae.tagName==="INPUT"&&!["checkbox","color","button","file"].includes(ae.type)))){SYNC.pending=true;renderSync();}else rerender();}
/* starts syncing with a file handle the person picked */
async function connect(fh,d){SYNC.fh=fh;SYNC.saved=fh;setBase(d);SYNC.state="ok";SYNC.err="";SYNC.at=Date.now();SYNC.lastMod=(await fh.getFile()).lastModified;
 try{await kvSet("fh",fh);}catch(e){}renderSync();}
const FTYPES=[{description:"Headroom data",accept:{"application/json":[".json"]}}];
/* creates the team's shared file from this browser's data */
async function shareCreate(given){try{const fh=given||await showSaveFilePicker({suggestedName:"headroom-team.json",types:FTYPES});const d=plain();
  const w=await fh.createWritable();await w.write(J(d));await w.close();await connect(fh,d);setSetup();if(!S.teams.length)wizStart();msg={ok:"Sharing through "+fh.name+". Ask your team to open Headroom and choose Join my team's shared file. "+(S.teams.length?"":"Next, add your first team.")};}
 catch(e){if(e.name!=="AbortError")msg={err:"Couldn't create the shared file: "+e.message};}render();}
/* joins an existing shared file (its data replaces this browser's after a confirmation) */
async function shareOpen(given){try{const fh=given||(await showOpenFilePicker({types:FTYPES}))[0];const ff=await fh.getFile();if(ff.size>MAXFILE)throw new Error("the file is over "+(MAXFILE>>20)+" MB");const d=JSON.parse(await ff.text());
  if(!isObj(d)||!Array.isArray(d.teams))throw new Error("that file isn't Headroom data");
  if(S.teams.length&&!confirm("Use the teams in "+fh.name+"? They replace the teams in this browser. Download a backup first if you need yours."))return;
  for(const e of EXT.slice()){try{if(fh.isSameEntry&&await fh.isSameEntry(e.fh)){EXT=EXT.filter(x=>x!==e);EXTC=null;await saveWatch();}}catch(x){}}
  adopt(d);await connect(fh,d);setSetup();if(tab==="dash"&&S.teams.length>1&&on("multiTeam"))tab="lead";msg={ok:"Connected to "+fh.name+". Changes from anyone using it show up here within about a minute."};}
 catch(e){if(e.name!=="AbortError")msg={err:"Couldn't open the shared file: "+e.message};}render();}
/* asks the browser for permission again after a restart */
async function shareReconnect(){const fh=SYNC.saved;if(!fh)return;try{const p=await fh.requestPermission({mode:"readwrite"});if(p!=="granted"){msg={err:"Headroom needs permission to edit "+fh.name+" to keep it in sync."};render();return;}
  let b=null;try{b=JSON.parse((await kvGet("base"))||"null");}catch(e){}SYNC.fh=fh;SYNC.base=b;SYNC.lastMod=0;await syncNow();msg={ok:"Reconnected to "+fh.name+"."};}
 catch(e){msg={err:"Couldn't reconnect: "+e.message};}render();}
/* stops syncing on this computer; the shared file is left as it is */
async function shareStop(){SYNC.fh=null;SYNC.saved=null;SYNC.base=null;SYNC.state="off";try{await kvDel("fh");}catch(e){}try{await kvDel("base");}catch(e){}msg={ok:"Stopped sharing. Your data stays in this browser; the shared file is untouched."};render();}
/* the sync status chip in the header */
function renderSync(){const el=$("#syncChip");if(!el)return;if(EXT.some(e=>e.blocked)&&!(SYNC.fh||SYNC.saved)){el.innerHTML=`<button class="small" data-act="watchReconnect">Reconnect to watched files</button>`;return;}const n=esc((SYNC.fh||SYNC.saved||{}).name||"");
 if(SYNC.fh&&SYNC.state==="ok"){const t=new Date(SYNC.at).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit",second:"2-digit"});el.innerHTML=`<span class="chip c-ok" title="Shared file ${n}">Shared · synced ${t}${SYNC.pending?" · update waiting":""}</span>`;}
 else if(SYNC.fh&&SYNC.state==="err")el.innerHTML=`<span class="chip c-bad" title="${esc(SYNC.err)}">Sync problem: ${esc(SYNC.err).slice(0,60)}</span>`;
 else if(SYNC.saved)el.innerHTML=`<button class="small" data-act="shareReconnect">Reconnect to ${n}</button>`;
 else el.innerHTML="";}
document.addEventListener("focusout",()=>{if(SYNC.pending){SYNC.pending=false;setTimeout(rerender,0);}});
setInterval(()=>{if(SYNC.fh&&document.visibilityState==="visible")syncNow();},15000);
window.addEventListener("focus",()=>{if(SYNC.fh)syncNow();});
/* opens the small IndexedDB store that keeps file handles (handles can't go in localStorage) */
let IDBC=null;
/* one shared connection; a failed or stuck open is dropped so the next call tries again */
function idb(){if(IDBC)return IDBC;IDBC=new Promise((res,rej)=>{const timer=setTimeout(()=>rej(new Error("the browser's database didn't open")),4000);const r=indexedDB.open("headroom",1);const ok=res,no=rej;res=v=>{clearTimeout(timer);ok(v);};rej=e=>{clearTimeout(timer);no(e);};r.onupgradeneeded=()=>r.result.createObjectStore("kv");
 r.onsuccess=()=>{const d=r.result;/* let the database be deleted or upgraded from another tab */d.onversionchange=()=>{d.close();IDBC=null;};d.onclose=()=>{IDBC=null;};res(d);};r.onerror=()=>{IDBC=null;rej(r.error);};}).catch(e=>{IDBC=null;throw e;});return IDBC;}
/* one IndexedDB transaction */
async function kvTx(mode,fn){const d=await idb();return new Promise((res,rej)=>{const t=d.transaction("kv",mode);const q=fn(t.objectStore("kv"));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||new Error("the database write was stopped"));});}
const kvSet=(k,v)=>kvTx("readwrite",s=>s.put(v,k)),kvGet=k=>kvTx("readonly",s=>s.get(k)),kvDel=k=>kvTx("readwrite",s=>s.delete(k));
/* remembers the watched files across browser restarts */
async function saveWatch(){try{await kvSet("watch",EXT.map(e=>({id:e.id,fh:e.fh})));}catch(e){console.warn(e);}}
/* re-reads one watched file if it changed; errors are kept on the entry and shown, never thrown */
async function readExt(e,force){try{const f=await e.fh.getFile();if(!force&&f.lastModified===e.lastMod&&e.teams)return false;if(f.size>MAXFILE)throw new Error("the file is over "+(MAXFILE>>20)+" MB");const txt=await f.text();if(!txt.trim())throw new Error("the file is empty, maybe still syncing");
  const raw=JSON.parse(txt),r=parseExt(raw,e.name);
  const cnt=Object.create(null);arr(isObj(raw)?raw.log:[]).slice(-200).forEach(l=>{const w=isObj(l)&&typeof l.who==="string"?l.who.slice(0,80).trim():"";if(w&&w!=="Sample data"&&w!=="Someone"&&w!==me())cnt[w]=(cnt[w]||0)+1;});e.owner=(Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0]||[""])[0];EXTC=null;e.teams=r.teams;e.settings=r.settings;e.lastMod=f.lastModified;e.at=Date.now();e.err="";e.need=0;return true;}
 catch(err){e.err=err&&err.message?err.message:String(err);e.need=err&&err.need||0;return true;}}
/* adds watched (read-only) files the person picks, skipping duplicates and the shared file itself */
async function watchAdd(given){try{const list=given||await showOpenFilePicker({types:FTYPES,multiple:true});let added=0;
  for(const fh of list){let dup=false;for(const e of EXT){try{if(e.fh&&fh.isSameEntry&&await fh.isSameEntry(e.fh))dup=true;}catch(x){}}if(SYNC.fh&&fh.isSameEntry){try{if(await fh.isSameEntry(SYNC.fh))dup=true;}catch(x){}}if(dup)continue;const e={id:uid(),fh,name:fh.name,teams:null,at:0,lastMod:0,err:""};await readExt(e,true);EXT.push(e);added++;}
  await saveWatch();setSetup();EXTC=null;if(!S.teams.length){const x=extTeams();if(x.length===1){S.active=x[0].id;tab="dash";}else if(x.length)tab="lead";}
  msg={ok:"Watching "+added+" more file"+(added===1?"":"s")+". "+(S.teams.length?"Their teams appear on the Leadership tab, view only.":"Pick a team in the header to see its Dashboard, calendar and My sprint, view only.")};}
 catch(err){if(err.name!=="AbortError")msg={err:"Couldn't add the file: "+err.message};}render();}
/* re-reads every watched file; re-renders unless someone is typing */
async function watchPoll(force){if(!EXT.length)return;let ch=false;for(const e of EXT){if(!e.fh||e.blocked)continue;if(await readExt(e,force))ch=true;}if(ch){PPH={};const ae=document.activeElement;if(!(ae&&(ae.tagName==="TEXTAREA"||(ae.tagName==="INPUT"&&!["checkbox","color","button","file"].includes(ae.type)))))rerender();}}
/* asks again for read permission on watched files after a restart */
async function watchReconnect(){for(const e of EXT){if(!e.blocked)continue;try{if((await e.fh.requestPermission({mode:"read"}))==="granted"){e.blocked=false;await readExt(e,true);}}catch(err){e.err=err.message;}}render();}
/* on start-up: restores watched files that still have permission */
async function initWatch(){if(!canShare()||!window.indexedDB)return;try{const list=await kvGet("watch");if(!Array.isArray(list))return;
  EXT=list.filter(x=>x&&x.fh).map(x=>({id:x.id||uid(),fh:x.fh,name:x.fh.name,teams:null,at:0,lastMod:0,err:"",blocked:true}));
  for(const e of EXT){if((await e.fh.queryPermission({mode:"read"}))==="granted"){e.blocked=false;await readExt(e,true);}}render();}catch(err){console.warn(err);}}
setInterval(()=>{if(EXT.length&&document.visibilityState==="visible")watchPoll(false);},30000);
window.addEventListener("focus",()=>{if(EXT.length)watchPoll(false);});
/* on start-up: reconnects to the shared file if permission is still granted */
async function initShare(){if(!canShare()||!window.indexedDB)return;try{const fh=await kvGet("fh");if(!fh)return;SYNC.saved=fh;
  if((await fh.queryPermission({mode:"readwrite"}))==="granted"){let b=null;try{b=JSON.parse((await kvGet("base"))||"null");}catch(e){}SYNC.fh=fh;SYNC.base=b;await syncNow();}
  renderSync();}catch(e){console.warn(e);}}
window.__headroomTest={shareCreate,shareOpen,syncNow,merge3,watchAdd:(l)=>watchAdd(l),watchPoll:()=>watchPoll(true)};

