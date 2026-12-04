/* ---------- Blocked stories across sprints ---------- */
/* A story blocked at the end of a finished sprint goes on the list. Later pastes settle it:
   back and not blocked (or done) = resolved in that sprint; back and blocked = still blocked.
   A story that never comes back can be closed by hand as resolved or dropped. Built from the sprints' own stories, so nothing extra is stored but the hand closes. */
function blockedRegister(T){T=T||activeT();if(!T)return {items:[],bySprint:[]};
 return withTeam(T,()=>memo("blkreg",T.id,()=>{const t=today(),sps=sortedSprints().filter(x=>x.start<=t&&(x.stories||[]).length),reg=new Map(),bySprint=[];
  const close=T.blockClose||{};
  sps.forEach(sp=>{const fin=sprintStatus(sp)==="finished",row={sp,blocked:[],resolvedHere:[]};
   liveStories(sp).forEach(s=>{const e=reg.get(s.id),b=isBlocked(s);
    if(e&&e.since!==sp){/* a story from the list shows up again */
     if(b){e.status="back";e.lastSp=sp;}
     else if(e.status!=="resolved"){e.status="resolved";e.resolvedSp=sp;e.done=stState(s)==="done";row.resolvedHere.push(e);}}
    if(b&&fin){const x=e&&e.status!=="resolved"?e:{id:s.id,title:s.title,points:s.points,firstSp:sp,blockedIn:[]};
     x.since=sp;x.lastSp=sp;x.status="waiting";x.title=s.title||x.title;x.points=s.points;x.resolvedSp=null;if(!x.blockedIn.includes(sp))x.blockedIn.push(sp);reg.set(s.id,x);row.blocked.push(x);}});
   if(fin||row.resolvedHere.length)bySprint.push(row);});
  /* closed by hand, unless it came back blocked after the close */
  reg.forEach(e=>{const c=close[e.id];if(!c||e.status==="resolved")return;if(e.status==="back"&&e.lastSp.start>(c.at||"").slice(0,10))return;e.status=c.status==="dropped"?"dropped":"closed";e.closed=c;});
  return {items:[...reg.values()],bySprint};}));}
function blockedOpen(T){return blockedRegister(T).items.filter(e=>e.status==="waiting"||e.status==="back");}
/* the card on Dashboard → Blockers */
function viewCarried(){const T=activeT();if(!T)return "";const R=blockedRegister(T);if(!R.items.length)return "";
 const open=R.items.filter(e=>e.status==="waiting"||e.status==="back").sort((a,b)=>a.firstSp.start<b.firstSp.start?-1:1),
  done=R.items.filter(e=>e.status!=="waiting"&&e.status!=="back").sort((a,b)=>((b.resolvedSp||{}).start||(b.closed||{}).at||"")>((a.resolvedSp||{}).start||(a.closed||{}).at||"")?1:-1).slice(0,8);
 const n=e=>e.blockedIn.length,where=e=>e.status==="back"?`back in ${esc(e.lastSp.name)}, still blocked`:`not in a sprint since ${esc(e.lastSp.name)}`;
 let h=`<div class="card"><h2>Blocked stories from earlier sprints ${open.length?`<span class="chip c-warn">${open.length} open</span>`:""}</h2>
  <p class="muted small-t">Stories still blocked when their sprint ended. Take them out of the new sprint as you like: when one comes back in a later export and isn't blocked, it moves to resolved by itself.</p>`;
 h+=open.length?`<div class="scroll"><table><thead><tr><th>Story</th><th>Pts</th><th>Blocked since</th><th>Now</th><th></th></tr></thead><tbody>${open.map(e=>`<tr><td><b>${esc(e.id)}</b> ${esc(e.title)}</td><td>${fmt(e.points)}</td><td>${esc(e.firstSp.name)}${n(e)>1?` <span class="muted small-t">· blocked at the end of ${n(e)} sprints</span>`:""}</td><td class="small-t">${where(e)}</td>
   <td>${ro()?"":`<div class="row" style="flex-wrap:nowrap"><button class="small" data-act="blockClose" data-k="resolved" data-id="${esc(e.id)}" aria-label="Mark ${esc(e.id)} resolved outside a sprint">Resolved</button><button class="small" data-act="blockClose" data-k="dropped" data-id="${esc(e.id)}" aria-label="Drop ${esc(e.id)} from the list">Drop</button></div>`}</td></tr>`).join("")}</tbody></table></div>`
  :`<p style="margin:0">None open. Every story blocked at the end of a sprint has since moved on.</p>`;
 if(done.length)h+=`<h3>Moved on</h3>${done.map(e=>`<div class="flag"><span class="chip ${e.status==="dropped"?"":"c-ok"}" style="margin:0 6px 0 0">${e.status==="resolved"?(e.done?"Done":"Unblocked"):e.status==="dropped"?"Dropped":"Resolved"}</span><b>${esc(e.id)}</b> ${esc(e.title)} <span class="muted small-t">· ${e.status==="resolved"?"in "+esc(e.resolvedSp.name):e.closed&&e.closed.at?"marked "+esc(niceDate(e.closed.at.slice(0,10))):""} · blocked since ${esc(e.firstSp.name)}</span>${e.closed&&!ro()?` <button class="small" data-act="blockReopen" data-id="${esc(e.id)}">Reopen</button>`:""}</div>`).join("")}`;
 const rows=R.bySprint.slice(-6);
 if(rows.length)h+=`<h3>Sprint by sprint</h3><div class="scroll"><table><thead><tr><th>Sprint</th><th>Blocked at the end</th><th>Of those, moved on since</th><th>Unblocked in this sprint</th></tr></thead><tbody>${rows.map(r=>{const moved=r.blocked.filter(e=>e.status!=="waiting"&&e.status!=="back").length;const run=sprintStatus(r.sp)!=="finished";return `<tr><td>${esc(r.sp.name)}</td><td>${run?'<span class="muted">still running</span>':r.blocked.length+(r.blocked.length?` <span class="muted small-t">(${fmt(sum(r.blocked,e=>e.points))} pts)</span>`:"")}</td><td>${r.blocked.length?moved+" of "+r.blocked.length:"–"}</td><td>${r.resolvedHere.length}</td></tr>`;}).join("")}</tbody></table></div>`;
 return h+`</div>`;}
