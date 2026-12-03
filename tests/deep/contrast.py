import asyncio
from playwright.async_api import async_playwright
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from common import PAGE, PAGE_FILE, LAUNCH, OUT, ROOT
JS=r"""
(()=>{const P=c=>{const m=c.match(/[\d.]+/g);return m?m.map(Number):[0,0,0,1];};
const L=([r,g,b])=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b)};
const bg=e=>{let x=e,stack=[];while(x){const c=P(getComputedStyle(x).backgroundColor);if(c[3]===undefined)c[3]=1;if(c[3]>0)stack.push(c);if(c[3]>=1)break;x=x.parentElement;}
 let base=[255,255,255];if(stack.length&&stack[stack.length-1][3]>=1)base=stack.pop().slice(0,3);else base=P(getComputedStyle(document.body).backgroundColor).slice(0,3);
 for(const c of stack.reverse()){base=base.map((v,i)=>v*(1-c[3])+c[i]*c[3]);}return base;};
const out=[];const seen=new Set();
document.querySelectorAll('#main *').forEach(e=>{if(!e.childNodes.length)return;const t=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join('');if(!t)return;
 const cs=getComputedStyle(e);if(cs.visibility==='hidden'||e.offsetParent===null)return;let fg=P(cs.color);let op=1,x=e;while(x){op*=Number(getComputedStyle(x).opacity);x=x.parentElement;}
 const b=bg(e);const a=(fg[3]===undefined?1:fg[3])*op;fg=fg.slice(0,3).map((v,i)=>v*a+b[i]*(1-a));
 const l1=L(fg),l2=L(b),r=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);const big=parseFloat(cs.fontSize)>=24||(parseFloat(cs.fontSize)>=18.6&&cs.fontWeight>=700);
 if(r<(big?3:4.5)){const k=t.slice(0,30)+'|'+r.toFixed(2);if(!seen.has(k)){seen.add(k);out.push(r.toFixed(2)+' '+t.slice(0,40)+' <'+e.tagName.toLowerCase()+'.'+String(e.className).slice(0,20)+'>');}}});
return out.slice(0,25);})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(**LAUNCH)
    for sc in ["light","dark"]:
      pg=await b.new_page(viewport={"width":1280,"height":900},color_scheme=sc)
      await pg.goto(PAGE);await pg.click("[data-act=setupDemo]")
      allr=set()
      for t,s in [("dash","today"),("dash","po"),("sprint",None),("stories",None),("team",None),("trends","overview"),("lead","overview"),("lead","compare"),("lead","risks"),("lead","deps"),("lead","companies"),("lead","epics"),("settings",None)]:
        await pg.evaluate("([t,s])=>{tab=t;if(s)sub[t]=s;render();}",[t,s])
        for r in await pg.evaluate(JS): allr.add(f"{t}/{s or ''}: {r}")
        if t=="lead" and s=="overview":
          for k in ["load","done","blockers"]:
            await pg.evaluate("k=>{DRILL={k,team:liveTeams()[0].id};render();}",k)
            for r in await pg.evaluate(JS.replace("#main *","#main *, .drawer *")): allr.add(f"drill/{k}: {r}")
          await pg.evaluate("DRILL=null;render()")
      print("==",sc,len(allr));print("\n".join(sorted(allr)[:40]))
      await pg.close()
    await b.close()
asyncio.run(main())
