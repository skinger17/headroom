"""End-to-end and negative tests for the 2.20 features: split import, user IDs, capacity off, story history, lead time,
capacity outlook, shared sprints, stories moving with people, PODs and the team map. Hostile names, crafted files,
empty states and wrong clicks.

    python3 tests/deep/negative.py
"""
import asyncio, os, pathlib, sys, time
from playwright.async_api import async_playwright

APP = (pathlib.Path(__file__).resolve().parents[2] / "Headroom.html").as_uri()
R = []
def check(name, ok, detail=""):
    R.append(bool(ok)); print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail and not ok else ""))

XSS = "<img src=x onerror=window.__xss=1>"
HEAD = '"Number","Short description","Assigned to","Points","State","Sprint","Opened by","Created","Closed","Team or module","Released on"'

# every tab and sub-tab, for every team; reports throws and NaN/undefined/[object Object] on screen
VIEWS = r"""()=>{const out=[];const subs={dash:['today','standup','po','plan','blockers','unplanned','retro','cap','burn','flags','backlog','email'],lead:['overview','compare','risks','deps','epics','companies','pods'],trends:['overview','sources','people','spill','lead','removed','table']};
 const tabs=['dash','sprint','stories','team','me','trends','lead','settings'];const was=S.active;
 for(const T of S.teams){S.active=T.id;for(const t of tabs){for(const s of (subs[t]||[null])){tab=t;if(s)sub[t]=s;let err=null;try{render();}catch(e){err=String(e&&e.stack||e).slice(0,200);}
   const txt=document.querySelector('#main').innerText;const bad=(txt.match(/\bNaN\b|\bundefined\b|\bInfinity\b|\[object Object\]/g)||[]);if(err||bad.length)out.push({team:T.name.slice(0,20),t,s,err,bad:bad.slice(0,3)});}}}
 S.active=was;return out;}"""

SETUP = """(()=>{const d=new Date(),f=n=>{const x=new Date(d);x.setDate(d.getDate()+n);return iso(x);};
 const mk=(n,ppl)=>{const T=newTeam(n);T.team=ppl.map((p,i)=>({id:n.replace(/\\W/g,'')+i,name:p,role:'Developer',pct:100,aliases:[]}));
  T.sprints=[{id:n.replace(/\\W/g,'')+'s',name:'Sprint 7',start:f(-3),end:f(10),goal:'',att:{},events:[],pct:{},committed:null,stories:[]}];T.current=T.sprints[0].id;S.teams.push(T);return T;};
 const A=mk('Team A',['Ananya Rao','Karan Mehta']),B=mk('Team B',['Liu Wei']);S.active=A.id;
 S.settings.features=cleanFeatures(Object.assign({},S.settings.features,{multiTeam:true}));S.settings.privacy.names=true;save();render();return [A.id,B.id];})()"""

async def paste(pg, text, split=None):
    await pg.evaluate("tab='stories';render()")
    await pg.evaluate("t=>{const e=document.querySelector('#paste');e.value=t;e.dispatchEvent(new Event('input',{bubbles:true}));}", text)
    await pg.click("[data-act=readPaste]")
    if split is not None and await pg.locator("input[data-act=splitMode]").count():
        await pg.check(f"input[data-act=splitMode][value={'split' if split else 'one'}]")

async def views_ok(pg, label):
    bad = await pg.evaluate(VIEWS)
    check(f"{label}: every tab renders cleanly", not bad, str(bad[:3]))

async def main():
    async with async_playwright() as p:
        kw = {"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}
        b = await p.chromium.launch(**kw); errors = []
        pg = await b.new_page(viewport={"width": 1280, "height": 900})
        pg.on("pageerror", lambda e: errors.append(str(e))); pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto(APP); await pg.evaluate("localStorage.clear()"); await pg.reload()
        await pg.wait_for_function("typeof S==='object'&&S&&Array.isArray(S.teams)")
        A, B = await pg.evaluate(SETUP)

        # ---- split import, negative ----
        await paste(pg, HEAD, split=True)
        check("header-only paste is refused with a message", "Couldn't find a header row" in await pg.inner_text("body"))
        rows = [
            f'"S1","{XSS}","Ananya Rao (ar1042)","5","Ready","Sprint 7","{XSS}","2026-01-01","","ITSM",""',
            '"S1","Duplicate id","Liu Wei (lw3300)","3","Ready","Sprint 7","ar1042","2026-01-01","","",""',
            '"__proto__","Proto id","__proto__ (x1234)","2","Ready","Sprint 7","","","","",""',
            '"S3","Stranger","Nobody Known (nk0001)","1","Ready","Sprint 7","","","","",""',
            '"S4","Bad points","Liu Wei","lots","Ready","Sprint 7","","bad-date","","",""',
            '"S5","Done before created","Karan Mehta","2","Complete","Sprint 7","","2026-02-10","2026-01-01","","2099-01-01"',
        ]
        await paste(pg, "\n".join([HEAD] + rows), split=True)
        body = await pg.inner_text("body")
        check("split plan lists the stranger and the proto name as outside", "Nobody Known" in body and "__proto__" in body)
        # untick every team: the import button is disabled
        for tid in (A, B):
            await pg.uncheck(f"input[data-act=splitTeam][data-id='{tid}']")
        check("unticking every team disables the import", await pg.is_disabled("[data-act=doSplit]"))
        for tid in (A, B):
            await pg.check(f"input[data-act=splitTeam][data-id='{tid}']")
        await pg.click("[data-act=doSplit]")
        st = await pg.evaluate("""(()=>{const g=n=>S.teams.find(t=>t.name===n);const a=g('Team A').sprints[0].stories,b=g('Team B').sprints[0].stories;
          return {a:a.map(s=>s.id),b:b.map(s=>s.id),s1:a.concat(b).filter(s=>s.id==='S1').length,proto:Object.prototype.hasOwnProperty.call(Object.prototype,'x1234')||({}).x1234!==undefined,
          ob:(a.find(s=>s.id==='S1')||{}).openedBy,pts:(b.find(s=>s.id==='S4')||{}).points,idn:JSON.stringify(g('Team A').idNames)}})()""")
        check("a repeated story id is imported once", st["s1"] == 1, str(st))
        check("names on no team are left out by default", "S3" not in st["a"] + st["b"] and "__proto__" not in st["a"] + st["b"], str(st))
        check("no prototype pollution from pasted names or ids", not st["proto"])
        check("unreadable points count as 0", st["pts"] == 0, str(st))
        check("pasted script stays text", await pg.evaluate("!window.__xss"))

        # ---- lead time with bad dates ----
        lt = await pg.evaluate("""[ltDays({created:'2026-02-10',closed:'2026-01-01',state:'Complete'}),ltDays({created:'',closed:'2026-01-01',state:'Complete'}),
          ltDays({created:'2026-01-01',closed:'2026-01-05',released:'2099-01-01',state:'Complete'}),ltDays({created:'2026-01-01',closed:'2026-01-05',released:'2025-12-01',state:'Complete'})]""")
        check("lead time ignores done-before-created, missing Created, future and too-early release dates", lt == [None, None, 4, 4], str(lt))

        # ---- PODs, negative ----
        await pg.evaluate(f"S.active={A!r};tab='team';render()")
        for n in [XSS, "No POD", "ITSM", "itsm", ""]:
            await pg.fill("#newPod", n); await pg.click("[data-act=addPod]")
        pods = await pg.evaluate("activeT().pods.map(p=>p.name)")
        check("PODs: No POD, duplicates (any case) and blank names are refused", pods == [XSS, "ITSM"], str(pods))
        await pg.evaluate("for(let i=0;i<40;i++){activeT().pods.push({id:'q'+i,name:'P'+i});}save();render()")
        await pg.fill("#newPod", "Extra"); await pg.click("[data-act=addPod]")
        check("no more than 30 PODs survive a reload", await pg.evaluate("(()=>{const d=JSON.parse(JSON.stringify(S));const w=wrap(d);return w.teams.find(t=>t.id===S.active).pods.length<=30})()"))
        await pg.evaluate("activeT().pods=activeT().pods.slice(0,2);save();render()")
        p0 = await pg.evaluate("activeT().pods[1].id")
        mid = await pg.evaluate("activeT().team[0].id")
        await pg.evaluate("([m,p])=>document.querySelector(`[data-act=podMember][data-id=\"${m}\"][data-pod=\"${p}\"]`).click()", [mid, p0])
        rn = pg.locator("input[data-act=podName]").nth(1)
        await rn.fill(XSS); await rn.dispatch_event("change")
        check("renaming a POD to another POD's name is refused", await pg.evaluate("activeT().pods[1].name==='ITSM'"))
        await pg.click(f"[data-act=delPod][data-id='{p0}']")
        check("removing a POD in use keeps the person, with no POD", await pg.evaluate(f"(()=>{{const m=activeT().team.find(m=>m.id==={mid!r});return m.pod===''&&m.pods.length===0&&activeT().pods.length===1}})()"))

        # ---- crafted file: junk in every new field ----
        crafted = await pg.evaluate("""(()=>{const d=JSON.parse(JSON.stringify(S));const T=d.teams[0];
          T.pods=[{id:'__proto__',name:'X'},{id:'p1',name:'A'},{id:'p1',name:'B'},{name:''},'bad',{id:'p9',name:'<b>x</b>'}];
          T.team[0].pod='__proto__';T.team[0].pods=['__proto__',{x:1}];T.team[1].pod={evil:1};T.team[1].pods='junk';T.idNames={'__proto__':'x',ok12:'Fine',long:'y'.repeat(5000),n:5};T.noCap='yes';
          T.sprints[0].movedIn={'__proto__':{t:'a'},S1:{t:5,c:'y'},S9:'bad'};T.sprints[0].movedOut='junk';
          T.sprints[0].stories.push({id:'J1',title:'junk',points:'x',state:5,module:{a:1},released:'nope',created:'2099-99-99'});
          const w=wrap(d),t=w.teams[0];return {pods:t.pods.map(p=>p.id+':'+p.name),pod0:t.team[0].pod,pod1:t.team[1].pod,idn:Object.keys(t.idNames),nameLen:Math.max(...Object.values(t.idNames).map(v=>v.length)),noCap:t.noCap,
           mi:Object.keys(t.sprints[0].movedIn),mo:JSON.stringify(t.sprints[0].movedOut),j:t.sprints[0].stories.find(s=>s.id==='J1')}})()""")
        check("crafted PODs: no __proto__ id, unique ids, blank and broken entries dropped",
              all(not x.startswith("__proto__") for x in crafted["pods"]) and len(set(x.split(":")[0] for x in crafted["pods"])) == len(crafted["pods"]) and len(crafted["pods"]) == 4 and not any(x.endswith(":") for x in crafted["pods"]), str(crafted["pods"]))
        check("crafted member POD values are cleaned", crafted["pod0"] == "" and crafted["pod1"] == "", str(crafted))
        check("crafted user-ID map is cleaned and capped", "__proto__" not in crafted["idn"] and "n" not in crafted["idn"] and crafted["nameLen"] <= 120, str(crafted["idn"]))
        check("capacity-off flag must be true, not 'yes'", crafted["noCap"] is False)
        check("crafted moved-story maps are cleaned", crafted["mi"] == [] and crafted["mo"] == "{}", str(crafted))
        check("a junk story is typed safely", crafted["j"]["points"] == 0 and crafted["j"]["module"] == "" and crafted["j"]["released"] == "" and crafted["j"]["created"] == "", str(crafted["j"]))
        # load it for real and draw everything
        await pg.evaluate("""(()=>{const d=JSON.parse(JSON.stringify(S));const T=d.teams[0];T.pods=[{id:'p9',name:'<img src=x onerror=window.__xss=1>'}];T.team.forEach(m=>m.pod='p9');
          T.sprints[0].stories.forEach(s=>s.module='<img src=x onerror=window.__xss=1>');T.name='<img src=x onerror=window.__xss=1>';S=wrap(d);save();})()""")
        await views_ok(pg, "hostile team and POD names")
        check("no script ran anywhere", await pg.evaluate("!window.__xss"))

        # ---- capacity off, outlook and history in empty and odd states ----
        await pg.evaluate("""(()=>{const T=S.teams[1];T.noCap=true;T.sprints=[];T.current=null;S.settings.sprintDays=40;S.settings.workWeek=[3];save();})()""")
        await views_ok(pg, "capacity off, no sprints, one working day a week, 40-day sprints")
        await pg.evaluate("""(()=>{const T=S.teams[0];T.team=[];save();})()""")
        await views_ok(pg, "a team with no people")
        await pg.evaluate("S.settings.workWeek=[1,2,3,4,5];S.settings.sprintDays=10;save()")

        # ---- shared sprints, negative ----
        res = await pg.evaluate("""(()=>{const A=S.teams[0],B=S.teams[1];B.sprints=[];B.current=null;
          const r1=copySprints(B,A).length,r2=copySprints(B,A).length,r3=copySprints(A,A).length,r4=copySprints(null,A).length;
          const x=A.sprints[0];const ov=overlaps(B,x.start,x.end);A.archived=true;const lu=lineUpAll();A.archived=false;
          return {r1,r2,r3,r4,ov,lu,cur:B.sprints.some(s=>s.id===B.current)}})()""")
        check("copying sprints twice adds nothing the second time; never into itself", res["r1"] == 1 and res["r2"] == 0 and res["r3"] == 0 and res["r4"] == 0, str(res))
        check("a team gets a selected sprint after copying", res["cur"], str(res))
        check("archived teams aren't used to line others up", res["lu"] == [], str(res))
        mv = await pg.evaluate("""(()=>{const A=S.teams[0],B=S.teams[1];A.team=[{id:'n1',name:'Same Name',role:'',pct:100,aliases:[],archived:true,link:'L1'}];
          B.team=[{id:'n2',name:'Same Name',role:'',pct:100,aliases:[],link:'L2'}];A.sprints[0].stories=[{id:'Z1',title:'z',assignee:'Same Name',pid:'n1',points:3,unpointed:false,state:'Ready',firstSeen:today()}];
          const dry=rehome(B,true);B.team[0].link='L1';const real=rehome(B);return {dry,real,inB:B.sprints[0].stories.some(s=>s.id==='Z1')}})()""")
        check("stories don't move to a different person who only shares a name", mv["dry"] == 0, str(mv))
        check("they move to the same person (same link)", mv["real"] == 1 and mv["inB"], str(mv))

        # ---- view-only: a watched copy of a team can't be changed ----
        ro = await pg.evaluate("""(()=>{const T=JSON.parse(JSON.stringify(S.teams[1]));T.id='ext1';T.name='Watched';EXT.push({id:'e1',name:'w.json',teams:[T],settings:S.settings,at:Date.now(),lastMod:1,err:''});EXTC=null;
          S.active='ext1';tab='team';render();const q=s=>document.querySelectorAll(s).length;const r={addPod:q('[data-act=addPod]'),pods:q('input[data-act=podName]'),cap:q('input[data-act=noCap]:not([disabled])')};
          tab='dash';render();r.copy=q('[data-act=copySprints]');EXT=[];EXTC=null;S.active=S.teams[0].id;return r;})()""")
        check("view-only teams show no POD, capacity or copy controls", ro == {"addPod": 0, "pods": 0, "cap": 0, "copy": 0}, str(ro))

        # ---- team map with PODs, names hidden: no single person identifiable ----
        mp = await pg.evaluate("""(()=>{const A=S.teams[0],B=S.teams[1];A.pods=[{id:'a',name:'Big'},{id:'b',name:'Solo'},{id:'c',name:'Pair'}];
          A.team=[1,2,3,4].map(i=>({id:'b'+i,name:'Big '+i,role:'Developer',pct:100,aliases:[],pod:'a'})).concat([{id:'s1',name:'Only One',role:'Developer',pct:100,aliases:[],pod:'b'},{id:'c1',name:'Pair 1',role:'Developer',pct:100,aliases:[],pod:'c'},{id:'c2',name:'Pair 2',role:'Developer',pct:100,aliases:[],pod:'c'}]);
          B.team=[{id:'bb',name:'Liu Wei',role:'Developer',pct:100,aliases:[]}];S.settings.privacy.names=false;save();tab='lead';sub.lead='pods';render();
          const svg=document.querySelector('svg.podmap'),t=svg?svg.textContent:'';return {has:!!svg,solo:/Solo/.test(t),only:/Only One/.test(document.querySelector('#main').innerText),big:/Big: 4 people/.test(t)&&/3 in smaller PODs/.test(t)&&!/Pair/.test(t)}})()""")
        check("team map draws PODs as counts when names are hidden", mp["has"] and mp["big"], str(mp))
        check("a one-person POD isn't named when names are hidden", not mp["solo"] and not mp["only"], str(mp))
        mp2 = await pg.evaluate("""(()=>{S.settings.privacy.names=true;render();const t=document.querySelector('svg.podmap').textContent;return /Big \\(4\\)/.test(t)&&/Only One/.test(t)})()""")
        check("with names on, the map lists people under each POD", mp2)

        # ---- speed: a 5,000-row export split across two teams ----
        big = "\n".join([HEAD] + [f'"B{i}","Story {i}","{"Big 1" if i%2 else "Liu Wei"}","3","Ready","Sprint 7","","2026-01-01","","",""' for i in range(5000)])
        await pg.evaluate("""(()=>{const B=S.teams[1];if(!B.sprints.length){copySprints(B,S.teams[0]);}S.active=S.teams[0].id;fixCurrent(S.teams[0]);save();})()""")
        t0 = time.time(); await paste(pg, big, split=True)
        await pg.click("[data-act=doSplit]"); el = time.time() - t0
        n = await pg.evaluate("S.teams.reduce((a,T)=>a+(T.sprints.find(x=>x.id===T.current)||{stories:[]}).stories.filter(s=>/^B\\d/.test(s.id)).length,0)")
        check("5,000 rows split across teams in under 20 s", n == 5000 and el < 20, f"{n} stories, {el:.1f}s")
        await views_ok(pg, "after the big split")

        check("no page errors", not errors, "; ".join(errors[:3]))
        await b.close()
    print(f"{sum(R)} of {len(R)} passed"); sys.exit(0 if all(R) else 1)

asyncio.run(main())
