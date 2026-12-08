"""Random-data stress test: mutate the demo program with odd and hostile values, load it through
wrap() (the same validation a file or backup goes through), then render every tab and sub-tab and
build the leadership report. Fails on page errors, NaN/undefined/Infinity/[object Object] in visible
text, script injection, and people's names in Leadership or the report when names are hidden."""
import asyncio, json, sys, time
from playwright.async_api import async_playwright
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from common import PAGE, PAGE_FILE, LAUNCH, OUT, ROOT

N = int(sys.argv[1]) if len(sys.argv) > 1 else 200

MUTATE = r"""
(seed)=>{let s=seed>>>0;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;},pick=a=>a[Math.floor(r()*a.length)];
 const WEIRD=['<img src=x onerror=window.__xss=1>','Zoë Ünïcode-Łukasz','a'.repeat(400),'\'"&;<b>','$& $1','‮RTL','😀🚀',' ','__proto__','constructor','toString'];
 const NUMS=[0,-1,-5,0.5,1e9,NaN,Infinity,null,'',"13","abc",undefined,999];
 const d=JSON.parse(JSON.stringify(S));
 d.settings.privacy.names=r()<0.5;
 for(const k of Object.keys(d.settings.features||{}))if(r()<0.25)d.settings.features[k]=!d.settings.features[k];
 if(r()<0.5)d.settings.rules={loadWarn:pick(NUMS),loadBad:pick(NUMS),sdWarn:pick([0,50,85,300]),sdBad:pick([0,70,100]),spillWarn:pick(NUMS),offShort:pick(NUMS)};
 if(r()<0.2)d.settings.focusHours=pick(NUMS);
 if(r()<0.2)d.settings.sprintDays=pick(NUMS);
 if(r()<0.1)d.settings.workWeek=pick([[],[0],[1,2,3,4,5],[0,1,2,3,4,5,6],'x']);
 if(r()<0.3){const extra=JSON.parse(JSON.stringify(d.teams[Math.floor(r()*d.teams.length)]));extra.id='x'+seed;extra.name=pick(WEIRD);d.teams.push(extra);}
 for(const T of d.teams){
  if(r()<0.08)T.team=[];
  if(r()<0.1)T.name=pick(WEIRD);
  for(const m of T.team||[]){if(r()<0.1)m.name=pick(WEIRD);if(r()<0.1)m.pct=pick(NUMS);if(r()<0.05)m.company=pick(WEIRD);if(r()<0.05)m.aliases=[pick(WEIRD),'Dev','ALL'];}
  if(r()<0.05)T.team.push(JSON.parse(JSON.stringify(T.team[0]||{id:'dup',name:'Dup'})));
  /* 2.20: capacity planning off, PODs, user IDs, moved stories */
  if(r()<0.3)T.noCap=pick([true,false,'yes',1]);
  if(r()<0.5)T.pods=pick([[{id:'p1',name:'ITSM'},{id:'p2',name:pick(WEIRD)}],[{id:'__proto__',name:'X'}],[{id:'p1',name:'A'},{id:'p1',name:'B'}],'x',[{name:''}],[{id:'p3',name:'No POD'}]]);
  for(const m of T.team||[]){if(r()<0.4)m.pod=pick(['p1','p2','missing','__proto__',5,'']);}
  if(r()<0.2)T.idNames=pick([{ab123:'Ananya Rao','__proto__':'x'},'bad',{x:5},{[pick(WEIRD)]:pick(WEIRD)}]);
  for(const sp of T.sprints||[]){
   if(r()<0.05)sp.stories=[];
   if(r()<0.2)sp.movedIn=pick([{S1:{t:'missing',c:true}},'x',{'__proto__':{t:'a'}},{[pick(WEIRD)]:{t:5,c:'y'}}]);
   if(r()<0.2)sp.movedOut=pick([{S2:{t:d.teams[0].id,c:false}},[],null]);
   for(const st of sp.stories||[]){if(r()<0.1)st.module=pick(['ITSM','ITOM',pick(WEIRD),5]);if(r()<0.05)st.released=pick(['2099-01-01','x','2020-01-01']);if(r()<0.05)st.created=pick(['2030-01-01','','bad']);}
   if(r()<0.03)sp.end=sp.start;
   if(r()<0.03){const t=sp.start;sp.start=sp.end;sp.end=t;}
   if(r()<0.03)sp.start='2026-13-45';
   if(r()<0.05)sp.goal=pick(WEIRD);
   if(r()<0.05)sp.att={};
   for(const id of Object.keys(sp.att||{}))for(const dd of Object.keys(sp.att[id]||{}))if(r()<0.05)sp.att[id][dd]=pick(['P','HD','O','','Z',5]);
   for(const st of sp.stories||[]){
    if(r()<0.05)st.points=pick(NUMS);
    if(r()<0.05)st.title=pick(WEIRD);
    if(r()<0.04)st.state=pick(['','Blocked','On Hold','weird','Complete']);
    if(r()<0.03)st.pid=pick(['nobody','',null]);
    if(r()<0.03)st.closed=pick(['','2099-01-01','bad']);
    if(r()<0.03)st.epic=pick(WEIRD);
    if(r()<0.02)st.id=pick(WEIRD);
   }
   if(r()<0.05&&sp.stories&&sp.stories.length)sp.stories.push(JSON.parse(JSON.stringify(sp.stories[0])));
  }
  if(r()<0.04)T.sprints=[];
  for(const b of T.blockers||[]){if(r()<0.2)b.text=pick(WEIRD)+' '+((T.team[0]||{}).name||'');if(r()<0.1)b.kind=pick(['team','outside','impediment','bogus']);if(r()<0.1)b.onTeam=pick(['',d.teams[0].id,'missing']);if(r()<0.1)b.onText=pick(WEIRD);if(r()<0.1)b.raised=pick(['','2020-01-01','x']);if(r()<0.1)b.notes=pick(WEIRD);}
  for(const a of T.actions||[]){if(r()<0.2)a.text=pick(WEIRD);if(r()<0.1)a.owner=pick(['team','nobody',(T.team[0]||{}).id]);}
 }
 if(r()<0.1)d.active='missing';
 S=wrap(d);save();
 return {names:S.settings.privacy.names,people:[...new Set(S.teams.flatMap(t=>(t.team||[]).map(m=>m.name)).filter(n=>n&&n.trim().length>=3&&!WEIRD.includes(n)))]};}
"""

VIEWS = r"""
()=>{const out=[];const subs={dash:['today','standup','po','plan','blockers','unplanned','retro','cap','burn','flags','backlog','email'],lead:['overview','compare','risks','deps','epics','companies','pods'],help:['start','glossary','calc','share','faq'],trends:['overview','sources','people','spill','lead','removed','table']};
 const tabs=['dash','sprint','stories','team','me','trends','lead','settings','help'];
 for(const T of S.teams){S.active=T.id;
  for(const t of tabs){const ss=subs[t]||[null];for(const s of ss){tab=t;if(s)sub[t]=s;let err=null;try{render();}catch(e){err=String(e&&e.stack||e);}
   const txt=document.querySelector('#main').innerText;out.push({t,s,team:T.name.slice(0,20),err,bad:(txt.match(/\bNaN\b|\bundefined\b|\bInfinity\b|\[object Object\]/g)||[]).slice(0,3),lead:t==='lead'?txt:null});
   if(t==='lead'&&s==='overview'&&typeof DRILLK!=='undefined')for(const k of Object.keys(DRILLK))for(const d of [{k},{k,team:T.id}]){DRILL=d;let e2=null;try{render();}catch(e){e2=String(e&&e.stack||e);}const x=document.querySelector('#main').innerText;out.push({t:'drill',s:k+(d.team?'/team':''),team:T.name.slice(0,20),err:e2,bad:(x.match(/\bNaN\b|\bundefined\b|\bInfinity\b|\[object Object\]/g)||[]).slice(0,3),lead:x});DRILL=null;}}}}
 return out;}
"""

REPORT = r"""
()=>{let html=null;const orig=window.downloadText;window.downloadText=(text,type,name)=>{html=text;};try{downloadReport();}catch(e){return 'ERR:'+String(e&&e.stack||e).slice(0,300);}finally{window.downloadText=orig;}return html;}
"""


async def main():
    fails = []
    t0 = time.time()
    async with async_playwright() as p:
        b = await p.chromium.launch(**LAUNCH)
        for seed in range(1, N + 1):
            ctx = await b.new_context()
            pg = await ctx.new_page()
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.goto(PAGE)
            await pg.click("[data-act=setupDemo]")
            try:
                info = await pg.evaluate(MUTATE, seed)
            except Exception as e:
                fails.append((seed, ["load throws: "+str(e)[:300]])); await ctx.close(); continue
            res = await pg.evaluate(VIEWS)
            rep = await pg.evaluate(REPORT)
            xss = await pg.evaluate("window.__xss||0")
            problems = []
            if errs: problems.append("pageerror: " + errs[0][:200])
            if xss: problems.append("script injection ran")
            for r in res:
                if r["err"]: problems.append(f"{r['t']}/{r['s']} throws: {r['err'][:200]}")
                if r["bad"]: problems.append(f"{r['t']}/{r['s']} shows {r['bad']}")
            if rep and rep.startswith("ERR:"):
                problems.append("report throws: "+rep[4:200]); rep=None
            elif rep is None:
                problems.append("report not produced")
            else:
                import re
                plain = re.sub(r"<style[\s\S]*?</style>", " ", rep)
                plain = re.sub(r"<[^>]+>", " ", plain)
                if re.search(r"\bNaN\b|\bundefined\b|\[object Object\]", plain): problems.append("report shows NaN/undefined")
                if "<button" in rep or "<input" in rep: problems.append("report has controls")
            if not info["names"]:
                lead = " ".join(r["lead"] or "" for r in res if r["lead"])
                texts = [("leadership", lead)] + ([("report", plain)] if rep else [])
                for where, txt in texts:
                    for n in info["people"]:
                        if len(n) >= 4 and n not in ("null", "undefined", "constructor", "__proto__") and n in txt:
                            problems.append(f"name '{n[:30]}' visible in {where} with names hidden")
                            break
            if problems:
                fails.append((seed, sorted(set(problems))[:6]))
            await ctx.close()
            if seed % 25 == 0:
                print(f"{seed}/{N} seeds, {len(fails)} failing, {time.time()-t0:.0f}s", flush=True)
        await b.close()
    json.dump(fails, open(str(OUT / "fuzz-fails.json"), "w"), indent=1)
    print("FAILING SEEDS:", len(fails))
    for s, pr in fails[:15]:
        print(s, pr)
    sys.exit(1 if fails else 0)

asyncio.run(main())
