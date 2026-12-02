/* ---------- features and the setup guide ---------- */
/* Each module can be switched off in Settings → Features. Off only hides it: its data stays and comes back when it's switched on. */
const FEATURES=[
 ["standup","Daily stand-up","A 15-minute timer and a quick way to record each story's update. Blockers are raised on the spot.","Most teams want this. It replaces the 'what did you do yesterday' round with the board."],
 ["qa","Separate developers and testers","Dev and QA capacity, and the waiting-for-test queue.","Turn on if testers are part of the team and testing is often squeezed at the end."],
 ["retro","Suggested retro actions","Suggestions from the sprint's data, each with its evidence, and whether things improved later.","Useful from the second sprint, once there is something to compare."],
 ["unplanned","Unplanned work","A reserve for incidents and support, and a log of what came in.","Turn on for teams that also run the business: support, incidents, run tasks."],
 ["multiTeam","Several teams and a leadership view","The Leadership tab: every team's health side by side, risks across teams, and a report to download.","Turn on if you look after more than one team, or a manager wants one view."],
 ["deps","Dependencies between teams","Blockers that wait on another team, accept or decline with a date, and the Scrum of Scrums board.","Needs several teams, in this file or watched files."],
 ["companies","People from several companies","A Company for each person and Leadership → Companies.","For programs staffed by several vendors or partners. Shows company totals only."],
 ["epics","Epics across teams","Leadership → Epics: features that span several teams.","Needs an Epic or Feature column in the export."]];
/* defaults for a new team set up through the guide; existing data keeps everything on */
const FEATURE_START={standup:true,qa:true,retro:true,unplanned:false,multiTeam:false,deps:false,companies:false,epics:false};
function on(k){const f=S.settings.features;return !f||f[k]!==false;}
function cleanFeatures(x){return Object.fromEntries(FEATURES.map(([k])=>[k,isObj(x)&&typeof x[k]==="boolean"?x[k]:true]));}

let WIZ=null;
function wizStart(){WIZ={step:1,a:{team:(activeT()||{}).name||"",sprintDays:S.settings.sprintDays,focusHours:S.settings.focusHours,estimation:S.settings.estimation,hoursPerPoint:S.settings.hoursPerPoint,
 features:S.teams.length?Object.fromEntries(FEATURES.map(([k])=>[k,on(k)])):Object.assign({},FEATURE_START)}};tab="wizard";}
/* reads what's on screen into WIZ before moving between steps */
function wizRead(){const a=WIZ.a,v=id=>{const e=$("#"+id);return e?e.value:null;};
 if(WIZ.step===1){if(v("wz-team")!=null)a.team=v("wz-team").trim().slice(0,80);a.sprintDays=Math.round(num(v("wz-days"),a.sprintDays,1,60));a.focusHours=num(v("wz-focus"),a.focusHours,0.5,24);
  a.hoursPerPoint=num(v("wz-hpp"),a.hoursPerPoint,0.1,100);const r=document.querySelector("input[name=wz-est]:checked");if(r)a.estimation=r.value==="relative"?"relative":"hours";}
 if(WIZ.step===2)document.querySelectorAll("input[data-wz-f]").forEach(c=>{if(FEATURES.some(([k])=>k===c.dataset.wzF))a.features[c.dataset.wzF]=c.checked;});}
function wizApply(){const a=WIZ.a,st=S.settings;st.sprintDays=a.sprintDays;st.focusHours=a.focusHours;st.estimation=a.estimation;st.hoursPerPoint=a.hoursPerPoint;st.features=cleanFeatures(a.features);
 if(a.team){const T=activeT();if(T&&!isExt(T)){if(T.name!==a.team){logChange("Renamed team "+T.name+" to "+a.team);T.name=a.team;}}else{const N=newTeam(a.team);S.teams.push(N);S.active=N.id;logChange("Added team "+a.team);}}
 logChange("Set up Headroom: "+FEATURES.filter(([k])=>st.features[k]).map(f=>f[1].toLowerCase()).join(", "));setSetup();save();}
function viewWizard(){if(!WIZ)wizStart();const a=WIZ.a,n=WIZ.step;
 const steps=["Your team","What you need","Next steps"].map((l,i)=>`<li ${i+1===n?'aria-current="step"':""} class="${i+1<n?"done":i+1===n?"now":""}"><span>${i+1}</span>${l}</li>`).join("");
 let h=banner()+`<div class="card wiz"><div class="row" style="gap:12px;align-items:center;margin-bottom:6px">${LOGO(36)}<div><h2 style="margin:0;font-size:20px">Set up Headroom</h2><div class="muted small-t">Three short steps. Everything here can be changed later in Settings.</div></div></div><ol class="steps">${steps}</ol>`;
 const tip=t=>`<div class="tip">${ICON.tip}<span>${t}</span></div>`;
 if(n===1){h+=`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">
  <div><label>Team name<br><input id="wz-team" value="${esc(a.team)}" placeholder="Payments" style="width:100%"></label>${tip("Use the name people already call the team. Add more teams later under Team and leave.")}</div>
  <div><label>Sprint length in working days<br><input id="wz-days" type="number" min="1" max="60" value="${esc(a.sprintDays)}" style="width:100%"></label>${tip("Two-week sprints are 10 working days. Weekends and the holidays in Settings are skipped.")}</div>
  <div><label>Focus hours per person per day<br><input id="wz-focus" type="number" min="0.5" max="24" step="0.5" value="${esc(a.focusHours)}" style="width:100%"></label>${tip("Hours a person really spends on sprint work. 6 of 8 is common; meetings and email take the rest.")}</div>
  <div><fieldset style="border:0;padding:0;margin:0"><legend>How the team sizes stories</legend>
   <label><input type="radio" name="wz-est" value="hours" ${a.estimation!=="relative"?"checked":""}> Points tied to hours: 1 point = <input id="wz-hpp" aria-label="Hours per point" type="number" min="0.1" max="100" step="0.5" value="${esc(a.hoursPerPoint)}" style="width:70px"> hours</label><br>
   <label><input type="radio" name="wz-est" value="relative" ${a.estimation==="relative"?"checked":""}> Relative points (Fibonacci, t-shirt)</label></fieldset>${tip("With relative points, Headroom learns how many points the team finishes per hour from its finished sprints.")}</div></div>`;}
 if(n===2){h+=`<p class="small-t" style="margin-top:0">Pick what your team needs now. Capacity, leave, stories, burndown, scope changes, blockers and trends are always on.</p><div class="feat">`+
  FEATURES.map(([k,l,d,t])=>`<label class="featrow"><input type="checkbox" data-wz-f="${k}" ${a.features[k]?"checked":""}><span><b>${esc(l)}</b><span class="small-t">${esc(d)}</span><span class="small-t muted">${esc(t)}</span></span></label>`).join("")+`</div>`+tip("Turning something off later only hides it. Its data stays and comes back when you turn it on again.");}
 if(n===3){const T=activeT(),sp=sprint(),hasSt=!!(sp&&(sp.stories||[]).length);
  const step=(done,title,detail,act,attrs,label)=>`<div class="flag row" style="justify-content:space-between;flex-wrap:nowrap;align-items:flex-start;padding:10px 0"><div><span aria-hidden="true" style="display:inline-block;width:20px;font-weight:700;color:${done?"var(--ok)":"var(--muted)"}">${done?"✓":"○"}</span><b>${title}</b><div class="muted small-t" style="margin-left:20px">${detail}</div></div>${act?`<button class="small" data-act="${act}" ${attrs}>${label}</button>`:""}</div>`;
  h+=`<p style="margin-top:0">${esc(T?T.name:"Your team")} is ready. Here's the order most teams follow:</p>`+
   step(!!sp,"Create the sprint","Name, start date and length. Headroom works out the working days.","go",'data-tab="sprint"',"New sprint")+
   step(hasSt,"Paste a stories export","From ServiceNow, Jira or Azure DevOps. The first paste offers everyone in Assigned to as your team; untick anyone who isn't on it.","go",'data-tab="stories"',"Stories")+
   step(!!(T&&T.team.some(m=>m.role)),"Check roles and % on team","Roles are left for you to confirm. Add anyone the export didn't name, such as testers.","go",'data-tab="team"',"Team and leave")+
   step(false,"Mark known leave","Planned days off and holidays now; unplanned days off as they happen.","go",'data-tab="team"',"Leave calendar")+
   (a.features.standup?step(false,"Run the first stand-up","Dashboard → Stand-up: start the timer, pick a person, record each story in a tap or two.","sub",'data-g="dash" data-k="standup"',"Stand-up"):"")+
   tip("Paste the export once a day, ideally just before the stand-up. That keeps the burndown and the numbers everyone sees up to date.");}
 h+=`<div class="row" style="justify-content:space-between;margin-top:16px"><div>${n>1&&n<3?`<button data-act="wizBack">Back</button>`:""}</div><div class="row">${n<3?`<button data-act="wizSkip">Skip for now</button>`:""}<button class="primary" data-act="${n<3?"wizNext":"wizDone"}">${n===1?"Next":n===2?"Save and continue":"Go to the dashboard"}</button></div></div></div>`;
 return h;}

