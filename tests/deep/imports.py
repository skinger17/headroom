"""Import torture: messy ServiceNow/Excel exports pasted into a fresh sprint."""
import asyncio, time, json
from playwright.async_api import async_playwright
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from common import PAGE, PAGE_FILE, LAUNCH, OUT, ROOT

H = "Number\tShort description\tAssigned to\tStory points\tState\tCreated"
def rows(n, sep="\t", start=1):
    names = ["Ann Lee", "Bob Roy", "Chitra Iyer", "Dev Patel"]
    return "\n".join(sep.join([f"STRY{i:05d}", f"Story {i}", names[i % 4], str([1, 2, 3, 5, 8][i % 5]), ["Ready", "Work in progress", "Complete", "Testing"][i % 4], "2026-11-20"]) for i in range(start, start + n))

CASES = [
 ("tabs, normal", H + "\n" + rows(8), 8),
 ("comma CSV with quotes, commas and line breaks in titles", 'Number,Short description,Assigned to,Story points,State\nS1,"Fix, then ship",Ann Lee,3,Ready\nS2,"Two\nlines",Bob Roy,5,Complete\nS3,"He said ""hi""",Ann Lee,2,Ready', 3),
 ("semicolon CSV (European Excel)", "Number;Short description;Assigned to;Story points;State\nS1;A;Ann Lee;3;Ready\nS2;B;Bob Roy;2,5;Ready", 2),
 ("BOM and Windows line endings", "﻿" + (H + "\n" + rows(3)).replace("\n", "\r\n"), 3),
 ("Excel serial dates", "Number\tShort description\tAssigned to\tStory points\tState\tCreated\tClosed\nS1\tA\tAnn Lee\t3\tComplete\t46340\t46345", 1),
 ("day-first dates", "Number\tShort description\tAssigned to\tStory points\tState\tCreated\nS1\tA\tAnn Lee\t3\tReady\t25/11/2026\nS2\tB\tBob Roy\t2\tReady\t03/12/2026", 2),
 ("no points column (refused with a clear message)", "Number\tShort description\tAssigned to\tState\nS1\tA\tAnn Lee\tReady\nS2\tB\tBob Roy\tReady", 0),
 ("no assignee column (refused with a clear message)", "Number\tShort description\tStory points\tState\nS1\tA\t3\tReady", 0),
 ("duplicate story IDs", H + "\nS1\tA\tAnn Lee\t3\tReady\t2026-11-20\nS1\tA again\tBob Roy\t5\tReady\t2026-11-20", 1),
 ("odd header case, spaces, order, extra columns", "  STATE \tsomething else\tnumber\tASSIGNED TO\tshort DESCRIPTION\tStory Points\nReady\tx\tS1\tAnn Lee\tA\t3", 1),
 ("people not on the team", H + "\nS1\tA\tZed Unknown\t3\tReady\t2026-11-20\nS2\tB\t\t2\tReady\t2026-11-20", 2),
 ("empty rows and trailing tabs", H + "\n\nS1\tA\tAnn Lee\t3\tReady\t2026-11-20\t\t\n\n\t\t\t\n", 1),
 ("header only", H, 0),
 ("not a table at all", "hello, this is just some text pasted by mistake", 0),
 ("hostile text", H + "\nS1\t<img src=x onerror=window.__xss=1>\tAnn Lee\t3\tReady\t2026-11-20\nS2\t=HYPERLINK(\"x\")\tBob Roy\t2\tReady\t2026-11-20", 2),
 ("ServiceNow labels", H + "\nS1\tA\tAnn Lee\tMed (4)\tReady\t2026-11-20\nS2\tB\tBob Roy\tHigh - 8\tReady\t2026-11-20\nS3\tC\tAnn Lee\ttrivial (1)\tReady\t2026-11-20", 3),
 ("very long title", H + "\nS1\t" + "x" * 20000 + "\tAnn Lee\t3\tReady\t2026-11-20", 1),
 ("unicode names", H + "\nS1\tA\tZoë Łukasz\t3\tReady\t2026-11-20\nS2\tB\tअनन्या राव\t2\tReady\t2026-11-20", 2),
 ("5,000 rows", H + "\n" + rows(5000), 5000),
]

SETUP = """(()=>{S.teams=[];const T=newTeam('Torture');S.teams.push(T);S.active=T.id;['Ann Lee','Bob Roy','Chitra Iyer','Dev Patel'].forEach(n=>T.team.push({id:uid(),name:n,role:'Developer',pct:100,aliases:[],company:''}));tab='sprint';render();})()"""

async def main():
    out = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        for name, text, expect in [c for c in CASES if len(__import__("sys").argv)<2 or c[0].startswith(__import__("sys").argv[1])]:
            pg = await b.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
            await pg.goto(PAGE)
            await pg.click("[data-act=setupDemo]")
            await pg.evaluate(SETUP)
            await pg.fill("#sn", "S1"); await pg.fill("#ss", await pg.evaluate("addDays(today(),-3)")); await pg.fill("#sl", "10"); await pg.click("[data-act=createSprint]")
            await pg.evaluate("tab='stories';render()")
            await pg.evaluate("t=>{const e=document.querySelector('#paste');e.value=t;e.dispatchEvent(new Event('input',{bubbles:true}));}", text)
            t0 = time.time()
            await pg.click("[data-act=readPaste]")
            msgs = await pg.evaluate("[...document.querySelectorAll('.err,.note,.ok')].map(e=>e.innerText.slice(0,160)).join(' | ')")
            can = await pg.locator("[data-act=doImport]").count()
            if can:
                # several modules / required choices: pick the first option of any empty select
                await pg.evaluate("document.querySelectorAll('select').forEach(s=>{if(!s.value&&s.options.length>1){s.value=s.options[1].value;s.dispatchEvent(new Event('change',{bubbles:true}));}})")
                await pg.click("[data-act=doImport]")
            dt = time.time() - t0
            got = await pg.evaluate("sprint()?liveStories(sprint()).length:0")
            await pg.evaluate("tab='stories';render()")
            txt = await pg.inner_text("#main")
            await pg.evaluate("tab='dash';sub.dash='today';render()")
            txt += await pg.inner_text("#main")
            bad = [w for w in ("NaN", "undefined", "[object Object]") if w in txt]
            xss = await pg.evaluate("window.__xss||0")
            pts = await pg.evaluate("sprint()?liveStories(sprint()).slice(0,4).map(s=>s.points):[]")
            ok = not errs and not bad and not xss and got == expect
            out.append({"case": name, "ok": ok, "expected": expect, "got": got, "secs": round(dt, 2), "points": pts, "errors": errs, "bad": bad, "xss": xss, "messages": msgs[:300]})
            print(("PASS " if ok else "FAIL ") + f"{name}: {got}/{expect} stories, {dt:.2f}s, points {pts} {('ERR '+errs[0]) if errs else ''} {bad or ''} {'' if ok else msgs[:240]}", flush=True)
            await pg.close()
        await b.close()
    json.dump(out, open(str(OUT / "imports.json"), "w"), indent=1)
    sys.exit(0 if all(o["ok"] for o in out) else 1)

asyncio.run(main())
