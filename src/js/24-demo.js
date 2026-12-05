/* ---------- demo ---------- */
function demoTeam(names,v,goal,P,po){
 S.team=names.map(([n,r],j)=>({id:uid(),name:n,role:r,pct:100,aliases:[],company:["Northwind","Contoso","Fabrikam"][(j+v)%3]}));if(S.team[5])S.team[5].pct=80;
 let start=today();let g=0;while(parseIso(start).getDay()!==1&&g++<7)start=addDays(start,-1);start=addDays(start,-49);
 const titles=["Login with SSO","Export report as PDF","Fix timeout on search","Add audit log","Refactor payment client","Dark mode for settings","Bulk upload users","Cache product list","Email digest","Accessibility fixes on forms","Rate-limit public API","Improve onboarding copy","Mobile layout for dashboard","Retry failed webhooks","Upgrade date library"];
 let k=1000+v*300;const pts=[1,2,3,3,5,5,8,2,3,5,13,3];
 for(let i=0;i<4;i++){const sp={id:uid(),name:"Sprint "+(21+i),start,end:endFromLength(start,10),goal:i===3?goal:"",att:{},events:[],stories:[],pct:{}};
  const wd=workingDays(sp);S.team.forEach((m,j)=>{sp.att[m.id]={};if((i+j)%4===0)sp.att[m.id][wd[2+j%5]]="P";if(j===1&&i===3)wd.slice(3,8).forEach(d=>sp.att[m.id][d]="P");});
  const cur=i===3,t=today(),pos=wd.filter(d=>d<=t).length;
  if(cur)sp.att[S.team[2].id][wd[Math.max(0,Math.min(pos-1,wd.length-1))]]="P";
  const plan=[[[5,5,3,2],[5,3,3],[5,3,3],[3,3,2],[3,2],[8,2]],[[3,3,2],[5,3],[3,3,2],[3,2],[3,3]],[[5,5,5,3],[8,5],[5,5,3],[5,3,3],[5,3,2],[3,3,3],[5,5]]][v];
  S.team.forEach((m,j)=>{plan[j].forEach((p,q)=>{const id=P+(k++);
   const doneBy=cur?((v===1?(q>=1||j%2===0)&&pos>2+q:v===0?(q>=1||j%3===0)&&pos>2+q*1.5:q>=1&&pos>2+q*2)?wd[Math.max(1,Math.min(pos-2,1+q*2+j%2))]:null):((q+j+i)%(v===2?3:5)!==(v===2?2:4)?wd[Math.min(wd.length-1,2+((q*3+j)%8))]:null);
   const started=cur&&!doneBy&&q===0;const upd=doneBy||(cur?(started&&j!==2?wd[Math.max(0,pos-1)]:(j===2&&q===0?wd[1]:wd[Math.max(0,pos-2)])):wd[1]);
   sp.stories.push({id,title:titles[(k+q)%titles.length],assignee:m.name,pid:m.id,points:p,unpointed:false,state:doneBy?"Complete":started?"Work in progress":"Ready",closed:doneBy||"",updated:upd,created:sp.start,firstSeen:sp.start,doneSeen:doneBy});});});
  sp.stories.forEach(st=>st.openedBy=po);
  if(i<3){const left=sp.stories.filter(x=>x.state!=="Complete");if(i===2)S._carry=left.slice(0,1);}
  if(i===3&&S._carry){S._carry.forEach(x=>sp.stories.push(Object.assign({},x,{state:"Work in progress",closed:"",doneSeen:null,firstSeen:sp.start,updated:wd[Math.max(0,pos-1)]})));delete S._carry;}
  sp.committed=sp.stories.map(x=>x.id);sp.approvals={};sp.changes=[];
  /* mid-sprint additions, some approved */
  const adders=[["Vikram Shah","Urgent client report","",3],["Support desk","Hotfix: invoice rounding","",2],[po,"Partner API change","approved",5],["Vikram Shah","Exec dashboard tweak","",2],["Ananya Rao","Tech debt: flaky test","approved",1]];
  const nAdd=[[1,2,1,2],[0,1,0,0],[2,3,2,3]][v][i];for(let a=0;a<nAdd;a++){const [by,ti,st,p]=adders[(i*2+a)%adders.length];const id=P+(k++);const day=wd[Math.min(wd.length-1,2+a*2)];
   const owner=cur&&a===1?null:S.team[(i+a+3)%S.team.length];const dn=!cur&&a===0?wd[Math.min(wd.length-1,6+a)]:null;
   sp.stories.push({id,title:ti,assignee:owner?owner.name:"",pid:owner?owner.id:null,points:p,unpointed:false,state:dn?"Complete":"Ready",closed:dn||"",updated:dn||day,created:day,firstSeen:day,doneSeen:dn,openedBy:by});
   if(st)sp.approvals[id]={status:st,note:by===po?"PO, agreed in stand-up":"Scrum Master OK"};}
  if(i!==1){const r=sp.stories[2];sp.changes.push({type:"reestimated",id:r.id,title:r.title,from:r.points,to:r.points+2,owner:r.pid,date:wd[3]});r.points+=2;}
  if(i===1){sp.changes.push({type:"removed",id:"STRY0"+k,title:"Old onboarding survey",points:3,owner:S.team[4].id,date:wd[4]});}
  S.sprints.push(sp);start=addDays(sp.end,1);g=0;while(parseIso(start).getDay()!==1&&g++<7)start=addDays(start,1);}
 /* Payments: stories left blocked at the end of earlier sprints, one back and unblocked, one back and still blocked */
 if(v===0){const [,s22,s23,s24]=S.sprints,open=sp=>sp.stories.filter(x=>x.state!=="Complete"&&!x.closed);
  const a=open(s22).slice(-2),c=open(s23).slice(-1);a.concat(c).forEach(x=>{x.blocked=true;x.state="Blocked";});
  const w=workingDays(s24),cp=(x,st,bl)=>Object.assign({},x,{state:st,blocked:bl,closed:"",doneSeen:null,firstSeen:s24.start,updated:w[0]});
  [[a[0],"Work in progress",false],[c[0],"Blocked",true]].forEach(([x,st,bl])=>{if(!x)return;s24.stories.push(cp(x,st,bl));s24.committed.push(x.id);});}
 /* Payments: a backlog snapshot, some items ready and some not */
 if(v===0){const d=k=>addDays(today(),-k),B=[["PAY2001","Saved cards: let customers remove a card",5,1,1,d(3)],["PAY2002","Refund status in the customer portal",3,1,1,d(6)],["PAY2003","Retry failed card payments overnight",8,1,1,d(2)],["PAY2004","Apple Pay at checkout",13,1,1,d(9)],["PAY2005","Show card expiry warnings",3,0,1,d(12)],["PAY2006","Partial refunds for split orders",0,1,1,d(20)],["PAY2007","Invoice PDF redesign",5,1,1,d(140)],["PAY2008","Currency rounding fix for JPY",2,1,1,d(1)],["PAY2009","3-D Secure on saved cards",21,1,1,d(4)],["PAY2010","Payment links by SMS",5,1,0,d(15)],["PAY2011","Chargeback evidence upload",8,1,1,d(7)],["PAY2012","Settlement report export",5,1,1,d(30)]];
  activeT().backlog={at:new Date().toISOString(),cols:{ac:true,desc:true,dep:false,updated:true,rank:true},more:0,items:B.map(([id,title,pts,ac,desc,up],i)=>({id,title,points:pts,unpointed:!pts,state:"Ready",blocked:i===10,updated:up,epic:i<5?"Checkout":"Payments ops",ac:!!ac,desc:!!desc,dep:null,rank:i+1}))};
  activeT().backlogLog=[{at:new Date(Date.now()-14*864e5).toISOString(),n:12,ready:3,pts:13},{at:new Date(Date.now()-7*864e5).toISOString(),n:12,ready:4,pts:18},{at:new Date().toISOString(),n:12,ready:6,pts:36}];}
 S.current=S.sprints[3].id;}
/* replaces the data with three made-up teams */
function demo(){if(S.teams.length&&!confirm("Replace your current data with sample data? Download a backup first if you want to keep it."))return;
 S=wrap(defaults());const specs=[
  ["Payments",[["Ananya Rao","Developer"],["Karan Mehta","Developer"],["Ravi Kumar","Developer"],["Divya Nair","QA"],["Meera Iyer","Developer"],["Arjun Singh","Developer"]],"Customers can save a card at checkout","PAY","Neha Kapoor"],
  ["Mobile",[["Farah Ali","Developer"],["Rohan Das","Developer"],["Sneha Pillai","QA"],["Kabir Malhotra","Developer"],["Isha Verma","Developer"]],"Order tracking in the app, in beta","MOB","Tara Menon"],
  ["Platform",[["Dev Patel","Developer"],["Leela Joshi","Developer"],["Nikhil Rao","Developer"],["Pooja Sinha","QA"],["Vikram Bose","Developer"],["Anil Gupta","Developer"],["Ritu Sharma","Developer"]],"New cloud region ready for live traffic","PLT","Manav Kohli"]];
 specs.forEach(([n,people,goal,P,po],v)=>{const t=newTeam(n);S.teams.push(t);S.active=t.id;demoTeam(people,v,goal,P,po);
  const g=[["met","met","partly"],["met","met","met"],["partly","missed","missed"]][v];
  t.sprints.slice(0,3).forEach((x,i)=>{x.goal=x.goal||["Faster refunds","Wish list on mobile","Cheaper nightly builds"][i];x.goalStatus=g[i];});
  const sp=t.sprints;t.actions=[
   {id:uid(),text:"Agree an intake rule: nothing enters mid-sprint without the PO's yes",owner:"team",sprint:sp[0].id,status:v===1?"done":"open",createdAt:sp[0].end,doneAt:v===1?sp[1].end:null},
   {id:uid(),text:"Split any story over 5 points before planning",owner:t.team[0].id,sprint:sp[1].id,status:"open",createdAt:sp[1].end},
   {id:uid(),text:"Pair on the flaky test suite",owner:t.team[1].id,sprint:sp[2].id,status:"done",createdAt:sp[2].end,doneAt:sp[3].start}];
  const EP=[["Checkout","Refunds","Fraud checks"],["Order tracking","Wish list"],["Cloud region","Monitoring","Build pipeline"]][v];
  t.sprints.forEach(x=>x.stories.forEach((st,i)=>{st.epic=EP[i%EP.length];}));
  t.reserve=[10,0,15][v];t.sprints.forEach(x=>{x.importedAt=new Date(Date.now()-(v===2?3*864e5:36e5)).toISOString();});
  t.sprints.forEach((x,i)=>{const wd=workingDays(x);x.interrupts=[];if(v===1)return;const n=v===2?4:3;for(let q=0;q<n;q++){const d=wd[Math.min(wd.length-1,1+q*2)];if(d>today())continue;x.interrupts.push({id:uid(),date:d,hours:[6,4,8,5][q]*(v===2?2.4:1.4),type:["incident","support","incident","other"][q],note:["P2 incident on the order API","Access requests","P1 outage on login","Patch window"][q],by:""});}});
  const cur=t.sprints[3],others=S.teams;
  t.blockers=[{id:uid(),kind:"impediment",text:["Test environment down since the patch window","Waiting for licence keys for the reporting tool","Monitoring agent crashes on the new servers"][v],story:"",onTeam:"",onText:"",owner:t.team[2].id,raised:workingDays(cur)[2],due:"",status:"open",resolvedAt:"",by:""},
   {id:uid(),kind:"outside",text:["Firewall rule for the new integration","Finance to confirm cost centres","Cloud account access from security"][v],story:"",onTeam:"",onText:["Network team","Finance","Security team"][v],owner:t.team[0].id,raised:workingDays(cur)[4],due:addDays(today(),3),status:v===1?"resolved":"open",resolvedAt:v===1?today():"",by:""}];});
 /* cross-team dependencies once all three teams exist */
 const [A,B,C]=S.teams;A.blockers.push({id:uid(),kind:"team",text:"Higher API rate limit needed before we can load-test checkout",story:"PAY1013",onTeam:C.id,onText:"",owner:A.team[1].id,raised:workingDays(A.sprints[3])[3],due:addDays(today(),-1),status:"open",resolvedAt:"",by:""});
 C.blockers.push({id:uid(),kind:"team",text:"Monitoring dashboard needs crash events from the app",story:"",onTeam:B.id,onText:"",owner:C.team[0].id,raised:workingDays(C.sprints[3])[5],due:addDays(today(),4),status:"open",resolvedAt:"",by:""});
 C.blockers.find(x=>x.kind==="team").accept="accepted";C.blockers.find(x=>x.kind==="team").promised=addDays(today(),3);C.blockers.find(x=>x.kind==="team").respondedBy="Tara Menon";
 /* daily paste records, leave confirmations and a test queue */
 S.teams.forEach((T,v)=>{S.active=T.id;T.sprints.forEach((x,i)=>{const wd=workingDays(x),cur=sprintStatus(x)==="active";x.snaps={};x.confirm={};
   T.team.forEach((m,j)=>{if(!cur||j%3!==1||v===1)x.confirm[m.id]=new Date(parseIso(x.start).getTime()+36e6).toISOString();});
   if(cur){const op=x.stories.filter(st=>st.state!=="Complete");op.slice(0,v===2?4:2).forEach(st=>{st.state="Ready for testing";});}
   wd.filter(d=>d<=today()).forEach((d,k)=>{if(cur&&k===2&&v!==1)return;const live=liveStories(x);const done=sum(live.filter(st=>doneBy(st,x)&&(doneDate(st)||"9")<=d),st=>st.points),scope=sum(live.filter(st=>addedFrom(x,st)<=d),st=>st.points);
     x.snaps[d]={done,open:Math.max(0,scope-done),scope,n:live.length,test:Math.round(Math.max(0,scope-done)*Math.min(0.6,0.05+k*0.07))};});});});
 /* people across PODs: a Platform developer gives 20% to Mobile (planned), and a Payments tester closed a Mobile story nobody planned for */
 {const [PA,MO,PL]=S.teams,vb=PL.team.find(m=>m.name==="Vikram Bose");if(vb){vb.link=vb.id;pinPct(PL,vb);vb.pct=80;MO.team.push({id:uid(),name:vb.name,role:vb.role,company:vb.company,pct:20,aliases:[],archived:false,link:vb.id});}
  const cur=MO.sprints[MO.sprints.length-1],st=cur&&cur.stories.find(x=>x.state==="Complete"&&x.points>=2);if(st){st.assignee="Divya Nair";st.pid=null;}}
 S.log=[{id:uid(),at:new Date(Date.now()-36e5).toISOString(),who:"Sample data",team:"Payments",text:"Sample teams loaded"}];
 S.active=S.teams[0].id;save();msg={ok:"Sample data loaded: three teams with made-up names and numbers."};tab="lead";render();}

