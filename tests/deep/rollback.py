import asyncio, subprocess, pathlib, tempfile, shutil
from playwright.async_api import async_playwright
exec(open('upgrade.py').read().split('async def main')[0].split('TAGS =')[0])
from upgrade import COUNT, RENDER
async def main():
  d=pathlib.Path(tempfile.mkdtemp());(d/"old.html").write_bytes(subprocess.run(["git","-C","/home/claude/headroom","show","v2.10.1:Headroom.html"],capture_output=True,check=True).stdout);shutil.copy("/home/claude/headroom/Headroom.html",d/"new.html")
  async with async_playwright() as p:
    ctx=await p.chromium.launch_persistent_context(str(d/"prof"),executable_path="/usr/bin/google-chrome");pg=ctx.pages[0];errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    await pg.goto((d/"new.html").as_uri());await pg.click("[data-act=setupDemo]");await pg.evaluate("S.settings.rules=cleanRules({sdWarn:80,sdBad:60});save()");await pg.wait_for_timeout(800);a=await pg.evaluate(COUNT)
    await pg.goto((d/"old.html").as_uri());await pg.wait_for_timeout(1500);b=await pg.evaluate(COUNT);bad=await pg.evaluate(RENDER);await pg.evaluate("save()");await pg.wait_for_timeout(800)
    await pg.goto((d/"new.html").as_uri());await pg.wait_for_timeout(1500);r=await pg.evaluate("JSON.stringify(S.settings.rules)")
    print("PASS" if a==b and not errs and not bad and '"sdWarn":80' in r else "FAIL", a==b, errs, bad, r)
    await ctx.close()
asyncio.run(main())
