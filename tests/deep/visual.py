"""Look and feel: dark mode, phone width, keyboard focus and basic accessibility checks on every tab."""
import asyncio
from playwright.async_api import async_playwright
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from common import PAGE, PAGE_FILE, LAUNCH, OUT, ROOT
SHOTS = str(OUT / "shots") + "/"
A11Y = """(()=>{const out=[];document.querySelectorAll('#main button, nav button, header button').forEach(b=>{if(b.closest('details:not([open])'))return;const n=(b.innerText||'').trim()||b.getAttribute('aria-label')||b.title;if(!n)out.push('button with no name: '+b.outerHTML.slice(0,80));});
 document.querySelectorAll('#main input:not([type=hidden]):not(.sr), #main select, #main textarea').forEach(i=>{const id=i.id,lab=(id&&document.querySelector('label[for="'+id+'"]'))||i.closest('label');if(!lab&&!i.getAttribute('aria-label')&&!i.title&&!i.placeholder)out.push('field with no label: '+i.outerHTML.slice(0,90));});
 document.querySelectorAll('#main svg[role=img]').forEach(s=>{if(!s.getAttribute('aria-label'))out.push('chart with no description');});
 const w=document.documentElement.scrollWidth,vw=innerWidth;if(w>vw+2)out.push('page scrolls sideways: '+w+' > '+vw);
 return out;})()"""
TABS = [("dash","today"),("dash","po"),("dash","standup"),("sprint",None),("stories",None),("team",None),("me",None),("trends","overview"),("lead","overview"),("lead","compare"),("lead","risks"),("lead","deps"),("settings",None),("help","calc")]

async def run(p, name, viewport, scheme):
    b = await p.chromium.launch(**LAUNCH)
    pg = await b.new_page(viewport=viewport, color_scheme=scheme); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:150]))
    await pg.goto(PAGE); await pg.click("[data-act=setupDemo]")
    issues = {}
    for t, s in TABS:
        await pg.evaluate("([t,s])=>{tab=t;if(s)sub[t]=s;render();scrollTo(0,0);}", [t, s]); await pg.wait_for_timeout(120)
        r = await pg.evaluate(A11Y)
        if r: issues[f"{t}/{s or ''}"] = sorted(set(r))[:4]
        if (t, s) in [("lead","overview"),("lead","compare"),("dash","today"),("settings",None)]:
            await pg.screenshot(path=f"{SHOTS}{name}-{t}-{s or 'main'}.png", full_page=False)
    # keyboard: Tab moves focus through visible controls and focus is visible
    await pg.evaluate("tab='dash';sub.dash='today';render();document.activeElement.blur()")
    seen = []
    for _ in range(12):
        await pg.keyboard.press("Tab")
        seen.append(await pg.evaluate("(()=>{const e=document.activeElement;const cs=getComputedStyle(e);return e.tagName+':'+((e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,18))+':'+(cs.outlineStyle!=='none'||cs.boxShadow!=='none')})()"))
    await b.close()
    return issues, seen, errs

async def main():
    import os; os.makedirs(SHOTS, exist_ok=True)
    async with async_playwright() as p:
        for name, vp, sc in [("desktop-light", {"width":1280,"height":860}, "light"), ("desktop-dark", {"width":1280,"height":860}, "dark"), ("phone-light", {"width":390,"height":844}, "light"), ("phone-dark", {"width":390,"height":844}, "dark")]:
            issues, seen, errs = await run(p, name, vp, sc)
            print(f"== {name}: {len(issues)} tabs with issues, errors {errs or 'none'}")
            for k, v in issues.items(): print("  ", k, v)
            if name == "desktop-light": print("   keyboard focus:", seen)

asyncio.run(main())
