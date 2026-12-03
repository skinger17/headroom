import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome");pg=await b.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    await pg.goto("file:///home/claude/headroom/Headroom.html");await pg.click("[data-act=setupLocal]");await pg.wait_for_timeout(300)
    out=await pg.evaluate("""(()=>{const o=[];const subs={dash:['today','po','plan','blockers','retro'],lead:['overview','compare','risks','deps','epics','companies'],help:['start','calc']};
     for(const t of ['dash','sprint','stories','team','me','trends','lead','settings','help','wizard']){for(const s of (subs[t]||[null])){tab=t;if(s)sub[t]=s;try{render();}catch(e){o.push(t+'/'+s+' throws '+e);continue;}const x=document.querySelector('#main').innerText;if(/\\bNaN\\b|\\bundefined\\b/.test(x))o.push(t+'/'+s+' NaN');if(x.trim().length<20)o.push(t+'/'+s+' nearly empty: '+JSON.stringify(x));}}
     const T=newTeam('Solo');S.teams.push(T);S.active=T.id;for(const t of ['dash','sprint','stories','team','trends','lead']){tab=t;try{render();}catch(e){o.push('one team, no sprint: '+t+' throws '+e);}}
     return o;})()""")
    print(out or "all views fine", errs or "no errors")
    await b.close()
asyncio.run(main())
