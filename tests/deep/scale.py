"""Scale and offline: a 20-team program, render timings per tab, report time, save size; and proof the
page makes no network requests and triggers no Content Security Policy violations."""
import asyncio, time
from playwright.async_api import async_playwright
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from common import PAGE, PAGE_FILE, LAUNCH, OUT, ROOT

GROW = """(()=>{const base=JSON.parse(JSON.stringify(S.teams));const out=[];for(let i=0;i<20;i++){const t=JSON.parse(JSON.stringify(base[i%base.length]));
 t.id='t'+i;t.name='Team '+(i+1);t.team=t.team.concat(JSON.parse(JSON.stringify(t.team)).map((m,k)=>Object.assign(m,{id:m.id+'b'+i,name:m.name+' '+i})));
 t.team.forEach((m,k)=>{if(!m.id.includes('b'))m.id=m.id+'a'+i;});
 const old=t.sprints;for(let r=1;r<=4;r++)old.forEach(sp=>{});t.team.forEach(m=>{});
 t.sprints.forEach(sp=>{sp.stories.forEach(s=>{s.pid=t.team.find(m=>m.name===s.assignee)?.id||s.pid;});sp.stories=sp.stories.concat(JSON.parse(JSON.stringify(sp.stories)).map(s=>Object.assign(s,{id:s.id+'x'})));});
 out.push(t);}S.teams=out;S.active=out[0].id;S=wrap(JSON.parse(JSON.stringify(S)));save();
 return {teams:S.teams.length,people:S.teams.reduce((a,T)=>a+T.team.length,0),stories:S.teams.reduce((a,T)=>a+T.sprints.reduce((b,s)=>b+s.stories.length,0),0),bytes:JSON.stringify(S).length};})()"""
TIME = """(t,s)=>{tab=t;if(s)sub[t]=s;const a=performance.now();render();return Math.round(performance.now()-a);}"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        pg = await b.new_page(); errs = []; reqs = []; csp = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.on("request", lambda r: reqs.append(r.url) if not r.url.startswith(("file:", "data:", "blob:")) else None)
        pg.on("console", lambda m: csp.append(m.text) if "Content Security Policy" in m.text else None)
        await pg.goto(PAGE); await pg.click("[data-act=setupDemo]")
        await pg.evaluate("document.addEventListener('securitypolicyviolation',e=>{window.__csp=(window.__csp||[]).concat(e.violatedDirective+' '+e.blockedURI)})")
        size = await pg.evaluate(GROW); print("program:", size)
        times = {}
        for t, s in [("dash","today"),("dash","po"),("dash","plan"),("dash","standup"),("sprint",None),("stories",None),("team",None),("trends","overview"),("trends","table"),("lead","overview"),("lead","compare"),("lead","risks"),("lead","deps"),("lead","epics"),("lead","companies"),("settings",None)]:
            times[f"{t}/{s or ''}"] = await pg.evaluate(TIME, [t, s]) if False else await pg.evaluate("([t,s])=>{tab=t;if(s)sub[t]=s;const a=performance.now();render();return Math.round(performance.now()-a);}", [t, s])
        rep = await pg.evaluate("(()=>{let h=null;const o=window.downloadText;window.downloadText=(x)=>{h=x;};const a=performance.now();downloadReport();window.downloadText=o;return [Math.round(performance.now()-a),h?h.length:0];})()")
        sv = await pg.evaluate("(async()=>{const a=performance.now();save();await new Promise(r=>setTimeout(r,50));return Math.round(performance.now()-a);})()")
        for k, v in sorted(times.items(), key=lambda x: -x[1]): print(f"  {k:20s} {v} ms")
        print("report:", rep[0], "ms,", rep[1] // 1024, "KB;  save:", sv, "ms")
        # click around the real UI too, for network/CSP
        for sel in ["[data-tab=dash]", "[data-tab=lead]", "[data-tab=team]", "[data-tab=stories]"]:
            if await pg.locator(sel).count(): await pg.click(sel); await pg.wait_for_timeout(200)
        v = await pg.evaluate("window.__csp||[]")
        print("network requests:", reqs or "none"); print("CSP violations:", (v + csp) or "none"); print("page errors:", errs or "none")
        print("slowest tab:", max(times.values()), "ms")
        await b.close()

asyncio.run(main())
