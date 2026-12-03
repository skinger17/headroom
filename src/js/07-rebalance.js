/* ---------- rebalance ---------- */
function suggestions(sp){const t=today(),from=sprintStatus(sp)==="active"?t:null;
 const ppl=activeTeam().map(m=>{const open=personStories(sp,m.id).filter(s=>stState(s)==="open");return {m,cap:capPts(sp,m,from),work:from?openWork(sp,m):sum(open,s=>s.points),open};});
 ppl.forEach(p=>p.spare=p.cap-p.work);const out=[];
 ppl.filter(p=>p.spare<-0.5).sort((a,b)=>a.spare-b.spare).forEach(p=>{
  const cands=p.open.filter(s=>!inTest(s)).sort((a,b)=>(startedLike(a)-startedLike(b))||(a.points-b.points));
  for(const s of cands){if(p.spare>=-0.5||out.length>=6)break;if(!s.points)continue;
   const rec=ppl.filter(q=>q!==p&&q.spare>=s.points).sort((a,b)=>b.spare-a.spare)[0];
   if(rec){out.push({s,from:p.m,to:rec.m,started:startedLike(s)});p.spare+=s.points;rec.spare-=s.points;}}});
 return out;}

