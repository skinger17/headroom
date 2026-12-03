import asyncio,tempfile
from playwright.async_api import async_playwright
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from common import PAGE, PAGE_FILE, LAUNCH, OUT, ROOT
async def main():
  async with async_playwright() as p:
    ctx=await p.chromium.launch_persistent_context(tempfile.mkdtemp(),**LAUNCH);errs=[]
    a=ctx.pages[0];a.on("pageerror",lambda e:errs.append(str(e)[:200]))
    await a.goto(PAGE);await a.click("[data-act=setupDemo]");await a.wait_for_timeout(800)
    b=await ctx.new_page();b.on("pageerror",lambda e:errs.append(str(e)[:200]));await b.goto(PAGE);await b.wait_for_timeout(1000)
    await a.evaluate("S.teams[0].name='Changed in tab A';save();render()");await a.wait_for_timeout(1200)
    seenB=await b.evaluate("S.teams[0].name")
    await b.evaluate("S.teams[1].name='Changed in tab B';save();render()");await b.wait_for_timeout(1200)
    seenA=await a.evaluate("S.teams.map(t=>t.name).join('|')")
    c=await ctx.new_page();await c.goto(PAGE);await c.wait_for_timeout(1000)
    final=await c.evaluate("S.teams.map(t=>t.name).join('|')")
    print("tab B saw A's change:",seenB=="Changed in tab A","| tab A after B:",seenA,"| reopened:",final,"| errors:",errs or "none")
    await ctx.close()
asyncio.run(main())
