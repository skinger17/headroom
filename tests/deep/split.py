"""Split one export across teams by who's on them, capacity planning off, and names for user IDs in Opened by.

    python3 tests/deep/split.py
"""
import asyncio, os, pathlib, sys
from playwright.async_api import async_playwright

APP = (pathlib.Path(__file__).resolve().parents[2] / "Headroom.html").as_uri()
R = []
def check(name, ok, detail=""):
    R.append(bool(ok)); print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail and not ok else ""))

# sample data only: made-up people and IDs
CSV = "\n".join([
 '"Number","Short description","Assigned to","Points","State","Sprint","Opened by","Created"',
 '"A1","Login page","Ananya Rao (ar1042)","5","Work in progress","Sprint 7","pk2001","2026-01-01"',
 '"A2","Logout","Karan Mehta (km1077)","3","Ready","Sprint 7","ar1042","2026-01-01"',
 '"B1","Vendor API","Liu Wei (lw3300)","8","Ready","Sprint 7","pk2001","2026-01-01"',
 '"B2","Vendor docs","Priya Kapoor (pk2001)","2","Complete","Sprint 7","lw3300","2026-01-01"',
 '"X1","Stray story","Sam Outsider (so9999)","1","Ready","Sprint 7","so9999","2026-01-01"',
 '"U1","Nobody yet","","2","Ready","Sprint 7","pk2001","2026-01-01"',
 '"S1","Shared person","Dev Shah (ds5000)","3","Ready","Sprint 7","ar1042","2026-01-01"',
])

SETUP = """(()=>{const mk=(name,people)=>{const T=newTeam(name);T.team=people.map(([n,p])=>({id:uid(),name:n,role:"Developer",pct:p,aliases:[]}));
 const t=today(),ns={id:uid(),name:"Sprint 7",start:addWorkDays?t:t,end:t,goal:"",att:{},events:[],stories:[],pct:{},committed:null};
 T.sprints=[ns];T.current=ns.id;return T;};
 const A=mk("Team A",[["Ananya Rao",100],["Karan Mehta",100],["Dev Shah",70]]),B=mk("Team B",[["Liu Wei",100],["Priya Kapoor",100],["Dev Shah",30]]);
 S.teams.push(A,B);S.active=A.id;
 /* sprint dates: two working weeks around today */
 const d=new Date();const s=new Date(d);s.setDate(d.getDate()-3);const e=new Date(d);e.setDate(d.getDate()+10);
 [A,B].forEach(T=>{T.sprints[0].start=iso(s);T.sprints[0].end=iso(e);});save();render();return [A.id,B.id];})()"""

async def main():
    async with async_playwright() as p:
        kw = {"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}
        b = await p.chromium.launch(**kw); errors = []
        pg = await b.new_page(viewport={"width": 1280, "height": 900})
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto(APP); await pg.evaluate("localStorage.clear()"); await pg.reload()
        await pg.wait_for_function("typeof S==='object'&&S&&Array.isArray(S.teams)")
        ids = await pg.evaluate(SETUP.replace("addWorkDays?t:t", "t"))
        await pg.evaluate("tab='stories';render()")
        await pg.fill("#paste", CSV); await pg.click("[data-act=readPaste]")
        check("split option shows with two teams", await pg.locator("input[data-act=splitMode][value=split]").count() == 1)
        await pg.check("input[data-act=splitMode][value=split]")
        txt = await pg.inner_text("main") if await pg.locator("main").count() else await pg.inner_text("body")
        check("plan lists both teams", "Team A" in txt and "Team B" in txt)
        check("outsider is listed", "Sam Outsider" in txt)
        check("unassigned story asks where to go", "no assignee" in txt)
        await pg.click("[data-act=doSplit]")
        st = await pg.evaluate("""(()=>{const g=n=>S.teams.find(t=>t.name===n);const ids=T=>T.sprints[0].stories.map(s=>s.id).sort().join(",");
          const A=g("Team A"),B=g("Team B");return {a:ids(A),b:ids(B),by:Object.fromEntries(A.sprints[0].stories.concat(B.sprints[0].stories).map(s=>[s.id,s.openedBy])),
          asg:A.sprints[0].stories.map(s=>s.assignee),al:A.team.find(m=>m.name==="Ananya Rao").aliases,act:S.active===A.id,map:Object.assign({},A.idNames,B.idNames),msg:msg&&msg.ok};})()""")
        check("Team A gets its people's stories, the shared person's and the unassigned one", st["a"] == "A1,A2,S1,U1", st["a"])
        check("Team B gets its people's stories", st["b"] == "B1,B2", st["b"])
        check("outsider left out by default", "X1" not in st["a"] + st["b"])
        check("assignee keeps the name, not the ID", all("(" not in a for a in st["asg"]), str(st["asg"]))
        check("ID learned as another name", "ar1042" in st["al"], str(st["al"]))
        check("Opened by shows names", st["by"].get("A1") == "Priya Kapoor" and st["by"].get("A2") == "Ananya Rao" and st["by"].get("B2") == "Liu Wei", str(st["by"]))
        check("the selected team is unchanged", st["act"])
        toast = await pg.inner_text("body")
        check("message names both teams", "Imported into Team A" in toast and "Team B (" in toast)

        # route the outsider to Team B on a second paste; a story losing its assignee stays where it was
        csv2 = CSV.replace('"A2","Logout","Karan Mehta (km1077)"', '"A2","Logout",""').replace('"B1","Vendor API","Liu Wei (lw3300)"', '"B1","Vendor API",""')
        await pg.evaluate("tab='stories';render()"); await pg.fill("#paste", csv2); await pg.click("[data-act=readPaste]")
        check("split choice is remembered", await pg.is_checked("input[data-act=splitMode][value=split]"))
        await pg.select_option("select[data-act=splitRoute]", label="Add to Team B")
        await pg.click("[data-act=doSplit]")
        st = await pg.evaluate("""(()=>{const g=n=>S.teams.find(t=>t.name===n);const ids=T=>T.sprints[0].stories.map(s=>s.id).sort().join(",");return {a:ids(g("Team A")),b:ids(g("Team B")),bt:g("Team B").team.map(m=>m.name)};})()""")
        check("unassigned stories stay with their team", "A2" in st["a"] and "B1" in st["b"], str(st))
        check("routed outsider joins Team B with their story", "Sam Outsider" in st["bt"] and "X1" in st["b"], str(st))

        # review fixes: bracketed names still match, false IDs, a story moving out of a team that gets nothing else
        u = await pg.evaluate("""(()=>{const A=S.teams.find(t=>t.name==='Team A');return withTeam(A,()=>{A.team.push({id:'pq',name:'Priya (P2)',role:'',pct:100,aliases:['Ananya R (ar77)']});
          const r=[!!matchPerson('Priya (P2)'),matchPerson('Ananya R (ar77)')==='pq',splitId('Kumar, Ravi (Jr.)').id,splitId('Ops (L2)').id,splitId('Ana Rao (ar1042)').id];A.team.pop();return r;});})()""")
        check("names with brackets still match people and other names", u[0] and u[1], str(u))
        check("Jr. and L2 aren't IDs, ar1042 is", u[2] == "" and u[3] == "" and u[4] == "ar1042", str(u))
        csv3 = "\n".join([CSV.split("\n")[0], '"B2","Vendor docs","Ananya Rao (ar1042)","2","Complete","Sprint 7","lw3300","2026-01-01"'])
        await pg.evaluate("tab='stories';render()"); await pg.fill("#paste", csv3); await pg.click("[data-act=readPaste]")
        check("plan says the story moves team", "moves from Team B to Team A" in await pg.inner_text("body"))
        await pg.click("[data-act=doSplit]")
        mv = await pg.evaluate("""(()=>{const g=n=>S.teams.find(t=>t.name===n).sprints[0];return {a:g('Team A').stories.map(s=>s.id),b:g('Team B').stories.map(s=>s.id)};})()""")
        check("a moved story is in one team only", "B2" in mv["a"] and "B2" not in mv["b"], str(mv))
        # someone on two teams keeps a story where it already is
        await pg.evaluate("""(()=>{const B=S.teams.find(t=>t.name==='Team B'),A=S.teams.find(t=>t.name==='Team A');A.sprints[0].stories=A.sprints[0].stories.filter(s=>s.id!=='S1');
          B.sprints[0].stories.push({id:'S1',title:'Shared person',assignee:'Dev Shah',pid:null,points:3,unpointed:false,state:'Ready',openedBy:'',closed:'',updated:'',created:'',firstSeen:today()});save();})()""")
        await pg.evaluate("tab='stories';render()"); await pg.fill("#paste", CSV); await pg.click("[data-act=readPaste]"); await pg.click("[data-act=doSplit]")
        sh = await pg.evaluate("""S.teams.find(t=>t.name==='Team B').sprints[0].stories.some(s=>s.id==='S1')&&!S.teams.find(t=>t.name==='Team A').sprints[0].stories.some(s=>s.id==='S1')""")
        check("a person on two teams keeps a story in the team it's in", sh)

        # capacity planning off
        await pg.evaluate(f"S.active={ids[1]!r};tab='team';render()")
        await pg.check("input[data-act=noCap][value=off]")
        nc = await pg.evaluate("activeT().noCap===true")
        check("switch sets the team flag", nc)
        await pg.evaluate("tab='dash';sub.dash='today';render()")
        body = await pg.inner_text("body")
        check("dashboard says capacity planning is off", "capacity planning is off" in body)
        check("no Capacity sub-tab", await pg.locator("[data-act=sub][data-k=cap], button:has-text('Capacity')").count() == 0 or "Over capacity" not in body)
        lead = await pg.evaluate("(()=>{const r=teamStats(S.teams.find(t=>t.name==='Team B'));return {cap:r.cap,over:r.over.length,why:r.why.join('|'),short:r.short}})()")
        check("Leadership skips its capacity", lead["cap"] == 0 and lead["over"] == 0 and "capacity planning off" in lead["why"] and lead["short"] is None, str(lead))
        await pg.evaluate("tab='lead';sub.lead='overview';render()")
        check("Leadership card shows capacity planning off", "Capacity planning off" in await pg.inner_text("body"))
        await pg.evaluate("sub.lead='compare';render()")
        check("Compare shows capacity planning off", "Capacity off" in await pg.inner_text("body"))
        await pg.evaluate(f"S.active={ids[1]!r};tab='dash';sub.dash='plan';render()")
        await pg.evaluate(f"S.active={ids[1]!r};tab='dash';sub.dash='email';render()")
        # survives a reload (storage keeps the flag and the ID map)
        await pg.evaluate("save()"); await asyncio.sleep(0.5); await pg.reload(); await pg.wait_for_function("typeof S==='object'&&S&&S.teams.length===2")
        kept = await pg.evaluate("(()=>{const B=S.teams.find(t=>t.name==='Team B');return B.noCap===true})()")
        check("flag survives a reload", kept)
        # shared sprint calendar: a new team takes the open sprints, a new sprint goes to every team
        await pg.evaluate(f"S.active={ids[0]!r};tab='team';render()")
        await pg.fill("#newTeam", "Team C"); await pg.click("[data-act=addTeam]")
        c = await pg.evaluate("(()=>{const C=S.teams.find(t=>t.name==='Team C');return {n:C.sprints.map(x=>x.name),cur:!!C.sprints.find(x=>x.id===C.current),active:S.active===C.id}})()")
        check("a new team gets the running sprint", c["n"] == ["Sprint 7"] and c["cur"] and c["active"], str(c))
        await pg.evaluate("tab='dash';sub.dash='today';render()")
        check("its dashboard doesn't ask for a sprint", "Create your first sprint" not in await pg.inner_text("body") and "no sprints yet" not in await pg.inner_text("body"))
        await pg.evaluate("(()=>{const C=S.teams.find(t=>t.name==='Team C');C.team=[{id:'c1',name:'Zed Person',role:'',pct:100,aliases:[]}];C.sprints=[];C.current=null;save();tab='dash';render();})()")
        check("a team with no sprints is offered another team's", "Use Team A's sprints" in await pg.inner_text("body"))
        await pg.click("[data-act=copySprints]")
        check("copying adds the sprint", await pg.evaluate("S.teams.find(t=>t.name==='Team C').sprints.length===1"))
        await pg.evaluate("tab='sprint';render()")
        check("new sprint form offers all teams", await pg.locator("#sAll").is_checked())
        await pg.click("[data-act=createSprint]")
        nn = await pg.evaluate("S.teams.map(t=>t.sprints.length)")
        check("a new sprint is created in every team", nn == [2, 2, 2], str(nn))
        # people who move take their open stories, and their commitment, to the new team
        await pg.evaluate("""(()=>{const A=S.teams.find(t=>t.name==='Team A'),sp=A.sprints[0];sp.committed=sp.stories.map(x=>x.id);S.active=A.id;tab='team';save();render();})()""")
        kid = await pg.evaluate("S.teams.find(t=>t.name==='Team A').team.find(m=>m.name==='Karan Mehta').id")
        await pg.select_option(f"#mv-{kid}", label="Team C")
        await pg.click(f"[data-act=movePerson][data-id='{kid}']")
        mv = await pg.evaluate("""(()=>{const g=n=>S.teams.find(t=>t.name===n);const a=g('Team A').sprints[0],c=g('Team C').sprints.find(x=>x.name==='Sprint 7');
          const r=teamStats(g('Team C'));return {a:a.stories.map(s=>s.id),c:c.stories.map(s=>s.id),cc:c.committed,ac:a.committed,rem:(a.changes||[]).filter(x=>x.type==='removed'&&x.id==='A2').length,cpts:r.committed};})()""")
        check("a moved person's story moves to the new team", "A2" in mv["c"] and "A2" not in mv["a"], str(mv))
        check("its commitment goes with it, out of the old team", "A2" not in mv["ac"], str(mv))
        check("the old team doesn't log it as taken out", mv["rem"] == 0, str(mv))
        # a normal paste of each team's own export keeps the move
        cid = await pg.evaluate("S.teams.find(t=>t.name==='Team C').id")
        await pg.evaluate(f"S.active={cid!r};(()=>{{const C=activeT();C.current=C.sprints.find(x=>x.name==='Sprint 7').id;}})();tab='stories';render()")
        await pg.fill("#paste", "\n".join([CSV.split("\n")[0], '"C9","Team C own","Zed Person","2","Ready","Sprint 7","","2026-01-01"']))
        await pg.click("[data-act=readPaste]")
        if await pg.locator("input[data-act=splitMode][value=one]").count(): await pg.check("input[data-act=splitMode][value=one]")
        await pg.click("[data-act=doImport]")
        c2 = await pg.evaluate("(()=>{const c=S.teams.find(t=>t.name==='Team C').sprints.find(x=>x.name==='Sprint 7');return {ids:c.stories.map(s=>s.id),com:c.committed,rem:(c.changes||[]).filter(x=>x.type==='removed').length}})()")
        check("the new team's own paste keeps the moved story, committed", "A2" in c2["ids"] and "C9" in c2["ids"] and "A2" in (c2["com"] or []) and c2["rem"] == 0, str(c2))
        aid = await pg.evaluate("S.teams.find(t=>t.name==='Team A').id")
        await pg.evaluate(f"S.active={aid!r};tab='stories';render()")
        await pg.fill("#paste", CSV); await pg.click("[data-act=readPaste]")
        if await pg.locator("input[data-act=splitMode][value=one]").count(): await pg.check("input[data-act=splitMode][value=one]")
        await pg.click("[data-act=doImport]")
        a2 = await pg.evaluate("S.teams.find(t=>t.name==='Team A').sprints[0].stories.some(s=>s.id==='A2')")
        check("the old team's paste doesn't take it back", not a2)
        # PODs inside a team: Team A → ITSM / ITOM → people; stories count by module column or assignee's POD
        await pg.evaluate(f"S.active={aid!r};tab='team';render()")
        for n in ["ITSM", "ITOM"]:
            await pg.fill("#newPod", n); await pg.click("[data-act=addPod]")
        pods = await pg.evaluate("activeT().pods.map(p=>p.name)")
        check("PODs are added to a team", pods == ["ITSM", "ITOM"], str(pods))
        anan = await pg.evaluate("activeT().team.find(m=>m.name==='Ananya Rao').id")
        itsm = await pg.evaluate("activeT().pods[0].id")
        await pg.evaluate("([m,p])=>document.querySelector(`[data-act=podMember][data-id=\"${m}\"][data-pod=\"${p}\"]`).click()", [anan, itsm])
        st = await pg.evaluate("""(()=>{const T=activeT(),sp=T.sprints[0];sp.stories.push({id:'M1',title:'Module story',assignee:'',pid:null,points:4,unpointed:false,state:'Ready',module:'ITOM',openedBy:'',closed:'',updated:'',created:'',firstSeen:today()});
          const r=podStats(sp,T);return r.map(x=>[x.name,x.people.length,x.planned]);})()""")
        check("stories count per POD by assignee and by module column", ["ITSM", 1, 5] in st and ["ITOM", 0, 4] in st, str(st))
        # someone in two PODs: capacity shared, stories count in the first POD, listed in both
        itom = await pg.evaluate("activeT().pods[1].id")
        await pg.evaluate("tab='team';render()")
        await pg.evaluate("([m,p])=>document.querySelector(`[data-act=podMember][data-id=\"${m}\"][data-pod=\"${p}\"]`).click()", [anan, itom])
        two = await pg.evaluate(f"""(()=>{{const T=activeT(),m=T.team.find(x=>x.id==={anan!r}),sp=T.sprints[0];const r=podStats(sp,T),g=n=>r.find(x=>x.name===n);
          return {{pods:podsOf(m,T).map(p=>p.name),main:podOf(m,T).name,itsmP:g('ITSM').people.length,itomP:g('ITOM').people.length,itsmPl:g('ITSM').planned,full:capPts(sp,m),itomCap:g('ITOM').cap,open:!!document.querySelector('details[open] [data-act=podMember]')}}}})()""")
        check("a person can be in two PODs, the first one main", two["pods"] == ["ITSM", "ITOM"] and two["main"] == "ITSM", str(two))
        check("they show in both PODs; their story counts once, in the main POD", two["itsmP"] == 1 and two["itomP"] == 1 and two["itsmPl"] == 5, str(two))
        check("their capacity is shared between the PODs", abs(two["itomCap"] - two["full"] / 2) < 0.01, str(two))
        check("the tick-box list stays open after a tick", two["open"], str(two))
        await pg.evaluate("tab='dash';sub.dash='today';render()")
        check("dashboard shows By POD", "By POD" in await pg.inner_text("body"))
        await pg.evaluate("tab='lead';sub.lead='overview';render()")
        check("Leadership team card lists PODs", "PODs: ITSM" in await pg.inner_text("body"))
        await pg.evaluate(f"S.active={aid!r};tab='team';render()")
        await pg.click(f"[data-act=delPod][data-id='{itsm}']")
        check("removing a POD keeps its people, in their other POD", await pg.evaluate(f"(()=>{{const m=activeT().team.find(m=>m.id==={anan!r});return m.pod===m.pods[0]&&activeT().pods.length===1&&podsOf(m,activeT()).map(p=>p.name).join()==='ITOM'}})()"))
        await pg.evaluate("save()"); await asyncio.sleep(0.4); await pg.reload(); await pg.wait_for_function("typeof S==='object'&&S&&S.teams.length>=3")
        check("PODs survive a reload", await pg.evaluate(f"S.teams.find(t=>t.id==={aid!r}).pods.map(p=>p.name).join()==='ITOM'"))
        # existing teams on an old sprint are offered the running one, one by one or all at once from Leadership
        await pg.evaluate("""(()=>{const mk=(n)=>{const T=newTeam(n);T.team=[{id:'x'+n,name:n+' Person',role:'',pct:100,aliases:[]}];const d=new Date(),f=k=>{const x=new Date(d);x.setDate(d.getDate()+k);return iso(x);};
          T.sprints=[{id:'old'+n,name:'Old sprint',start:f(-40),end:f(-27),goal:'',att:{},events:[],stories:[],pct:{},committed:null}];T.current='old'+n;S.teams.push(T);return T;};const D=mk('Team D'),E=mk('Team E');S.active=D.id;save();tab='dash';sub.dash='today';render();})()""")
        check("a team on an old sprint is offered the running one", "Use the same sprints here" in await pg.inner_text("body"))
        await pg.click("[data-act=copySprints]")
        dd = await pg.evaluate("(()=>{const D=S.teams.find(t=>t.name==='Team D'),c=D.sprints.find(x=>x.id===D.current);return c.start<=today()&&c.end>=today()})()")
        check("it switches to the running sprint", dd)
        await pg.evaluate("tab='lead';sub.lead='overview';render()")
        check("Leadership lists teams out of step", "Team E has no sprint running" in await pg.inner_text("body"))
        await pg.click("[data-act=lineUp]")
        ee = await pg.evaluate("(()=>{const E=S.teams.find(t=>t.name==='Team E'),c=E.sprints.find(x=>x.id===E.current);return c.start<=today()&&c.end>=today()&&teamsOutOfStep().length===0})()")
        check("one click lines every team up", ee)
        check("no page errors", not errors, "; ".join(errors[:3]))
        await b.close()
    print(f"{sum(R)} of {len(R)} passed"); sys.exit(0 if all(R) else 1)

asyncio.run(main())
