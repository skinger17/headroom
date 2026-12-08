"""A story's past across sprints (taken out, reasons, coming back), the removals log, and lead time.

    python3 tests/deep/history.py
"""
import asyncio, os, pathlib, sys
from playwright.async_api import async_playwright

APP = (pathlib.Path(__file__).resolve().parents[2] / "Headroom.html").as_uri()
R = []
def check(name, ok, detail=""):
    R.append(bool(ok)); print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail and not ok else ""))

HEAD = '"Number","Short description","Assigned to","Points","State","Created","Closed","Released on"'
def csv(*rows): return "\n".join([HEAD, *rows])
R1 = '"R1","Refunds","Ananya Rao","5","Ready","2026-01-02","",""'
D1 = '"D1","Done one","Ananya Rao","3","Complete","{c}","{d}",""'

SETUP = """(()=>{const T=newTeam("Team A");T.team=[{id:'a1',name:'Ananya Rao',role:'Developer',pct:100,aliases:[]}];
 const d=new Date(),f=n=>{const x=new Date(d);x.setDate(d.getDate()+n);return iso(x);};
 T.sprints=[{id:'s1',name:'Sprint 1',start:f(-30),end:f(-17),goal:'',att:{},events:[],stories:[],pct:{},committed:null},
            {id:'s2',name:'Sprint 2',start:f(-3),end:f(10),goal:'',att:{},events:[],stories:[],pct:{},committed:null}];
 T.current='s1';S.teams.push(T);S.active=T.id;save();render();return [f(-29),f(-25),f(-20),f(-2)];})()"""

async def paste(pg, text, asof=None):
    await pg.evaluate("tab='stories';render()"); await pg.fill("#paste", text)
    if asof: await pg.fill("#asof", asof)
    await pg.click("[data-act=readPaste]"); await pg.click("[data-act=doImport]")

async def main():
    async with async_playwright() as p:
        kw = {"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}
        b = await p.chromium.launch(**kw); errors = []
        pg = await b.new_page(viewport={"width": 1280, "height": 900})
        pg.on("pageerror", lambda e: errors.append(str(e))); pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto(APP); await pg.evaluate("localStorage.clear()"); await pg.reload()
        await pg.wait_for_function("typeof S==='object'&&S&&Array.isArray(S.teams)")
        d = await pg.evaluate(SETUP)
        await paste(pg, csv(R1, D1.format(c="2026-01-01", d=d[1])), d[0])
        await paste(pg, csv(D1.format(c="2026-01-01", d=d[1])), d[1])
        check("import says a story was taken out", "taken out: record why" in await pg.inner_text("body"))
        await pg.evaluate("""(()=>{const sp=S.sprints.find(x=>x.id==='s1');const c=sp.changes.find(x=>x.type==='removed');sp.remWhy={};sp.remWhy[remKey(c)]={why:'capacity',note:'',po:true};save();})()""")
        await pg.evaluate("S.current='s2';save();render()")
        await paste(pg, csv(R1.replace("Ready", "Work in progress")), d[3])
        line = await pg.evaluate("pastLine(S.sprints.find(x=>x.id==='s2'),'R1')")
        check("a story that comes back shows when and why it was taken out", "taken out of Sprint 1" in line and "no capacity left" in line, line)
        await pg.evaluate("tab='stories';render()")
        check("the stories list shows it", "Back: taken out of Sprint 1" in await pg.inner_text("body"))
        await pg.evaluate("tab='trends';sub.trends='removed';render()")
        body = await pg.inner_text("body")
        check("Taken out log counts reasons", "No capacity left" in body and "Every story taken out" in body)
        other = await pg.evaluate("""(()=>{const sp=S.sprints.find(x=>x.id==='s1');const c=sp.changes.find(x=>x.type==='removed');sp.remWhy[remKey(c)].why='other';return remNeedsNote(sp).length})()""")
        check("Other without a note asks for one", other == 1)
        await pg.evaluate("tab='trends';sub.trends='lead';render()")
        body = await pg.inner_text("body")
        check("lead time shows a median in days", "Lead time, median" in body and "days" in body, body[:300])
        lt = await pg.evaluate("""ltDays({created:'2026-01-01',closed:'2026-01-11',state:'Complete'})""")
        check("lead time counts calendar days", lt == 10, str(lt))
        rel = await pg.evaluate("""ltDays({created:'2026-01-01',closed:'2026-01-11',released:'2026-01-21',state:'Complete'})""")
        check("Released on is used when present", rel == 20, str(rel))
        check("percentiles", await pg.evaluate("quant([1,2,3,4,100],0.5)===3&&Math.round(quant([1,2,3,4,100],0.85))===42"))
        # capacity outlook: planned leave in a sketched sprint lowers its capacity
        await pg.evaluate("""(()=>{const m=S.team[0];const d=new Date();d.setDate(d.getDate()+20);const x=new Date(d);x.setDate(d.getDate()+6);m.leave=[{id:'lvx',from:iso(d),to:iso(x),half:false}];save();})()""")
        await pg.evaluate("localStorage.setItem(KEY+'.outlook','3');tab='team';render()")
        body = await pg.inner_text("body")
        check("outlook shows sprints, months and people", "Capacity outlook" in body and "not created yet" in body and "By month" in body and "Ananya Rao" in body)
        ol = await pg.evaluate("""(()=>{const f=today(),t=new Date(parseIso(f));t.setMonth(t.getMonth()+3);const r=outlookSprints(f,iso(t));return r.map(x=>({real:x.real,off:sliceCap(x.sp,x.sp.start,x.sp.end).off,pts:sliceCap(x.sp,x.sp.start,x.sp.end).pts}));})()""")
        check("sketched sprints follow the real ones", ol[0]["real"] and not ol[-1]["real"] and len(ol) >= 6, str(ol))
        check("leave shows in the sprint it falls in", any(x["off"] >= 4 for x in ol if not x["real"]), str(ol))
        mo = await pg.evaluate("""(()=>{const sp=S.sprints.find(x=>x.id==='s2'),m=S.team[0],d=workingDays(sp).filter(x=>x>today()).slice(0,2);sp.att[m.id]={};d.forEach(x=>sp.att[m.id][x]='P');
          const a=d[0],b=d[1],sl=sliceCap(sp,a,b),whole=sliceCap(sp,sp.start,sp.end),parts=addCap(sliceCap(sp,sp.start,a),sliceCap(sp,addDays(a,1),sp.end));sp.att[m.id]={};return {off:sl.off,whole:whole.hrs,parts:parts.hrs};})()""")
        check("leave marked in a sprint's grid counts in the slice", mo["off"] == 2, str(mo))
        check("slices of a sprint add up to the sprint", abs(mo["whole"] - mo["parts"]) < 0.01, str(mo))
        await pg.select_option("select[data-act=outlook]", "1")
        check("horizon choice is kept in this browser", await pg.evaluate("localStorage.getItem(KEY+'.outlook')==='1'"))
        check("no page errors", not errors, "; ".join(errors[:3]))
        await b.close()
    print(f"{sum(R)} of {len(R)} passed"); sys.exit(0 if all(R) else 1)

asyncio.run(main())
