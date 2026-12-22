"""Proof rows in a real browser: nothing in a row is cut off, and nothing sticks out of it. Every level with its model proof on
the page, and once more with its Twin Retorts still open:
  - the picture: every painted line (strokes included) lies inside the top and bottom of its cell, which clips it;
  - the step number, the reading and the justification lie inside the row.
Exit 1 on a failure. Needs the dev server: npx vite --port 4310. Usage: check-rows.py [level...]"""
import sys,json
ONLY=sys.argv[1:]; failed=0
sys.path.insert(0,'/home/claude/outputs/claude/dev/workbench-v2/scripts')
import shoot
from playwright.sync_api import sync_playwright
SET="""open=>{const S=window.__store;const ses=S.getState().session;const L=window.__level(ses.levelId);const sol=L.solution;const cur=ses.history[ses.index];let lines=sol.slice(0,-1),depth=lines.length?lines[lines.length-1].depth:0,pairs;
if(open){const k=sol.findIndex(l=>l.source.kind==='rule'&&l.source.rule==='orE');if(k<0)return false;const s=sol[k].source;lines=sol.slice(0,k);depth=sol[k].depth+1;pairs=[{or:s.lines[0],starts:[s.subproofs[0][0],s.subproofs[1][0]],active:1,changed:2}]}
S.setState({session:{...ses,history:[{...cur,lines,depth,pairs,lastAdded:undefined}],index:0}});return true}"""
JS="""()=>{const out=[];let n=0;document.querySelectorAll('.sheet .row').forEach(r=>{const f=r.querySelector('.formula');if(!f)return;n++;const rb=r.getBoundingClientRect();if(!rb.width)return;
const id=(r.classList.contains('goalrow')?'goal':r.classList.contains('ghost')?'hint':'step '+(r.querySelector('.num')?.textContent||'').trim());
const fb=f.getBoundingClientRect();let top=1e9,bot=-1e9;f.querySelectorAll('svg path,svg circle,svg ellipse,svg rect,svg polygon,svg line,svg polyline').forEach(e=>{if(e.closest('.qhalo,defs,clipPath')||/qhit/.test(e.getAttribute('class')||''))return;const fill=e.getAttribute('fill'),st=e.getAttribute('stroke');if((fill==='none'||fill==='transparent')&&(!st||st==='none'))return;
const b=e.getBoundingClientRect();if(!b.width&&!b.height)return;let sw=0;if(st&&st!=='none'){const m=e.getScreenCTM();sw=parseFloat(e.getAttribute('stroke-width')||'1')*Math.hypot(m.a,m.b)/2}top=Math.min(top,b.top-sw);bot=Math.max(bot,b.bottom+sw)});
if(top<fb.top-1)out.push([id,'picture cut at the top',+(fb.top-top).toFixed(1)]);if(bot>fb.bottom+1)out.push([id,'picture cut at the bottom',+(bot-fb.bottom).toFixed(1)]);
for(const c of ['num','say','just','pill']){const e=r.querySelector(':scope>.rowbtn>.'+c+',:scope>.'+c);if(!e)continue;const b=e.getBoundingClientRect();if(!b.width)continue;const over=Math.max(b.right-rb.right,rb.left-b.left);if(over>0)out.push([id,c+' sticks out',+over.toFixed(1)]);if(e.scrollWidth>e.clientWidth+1&&e.clientWidth)out.push([id,c+' text wider than its cell',e.scrollWidth-e.clientWidth])}});return [n,out]}"""
with sync_playwright() as p:
  b=p.chromium.launch()
  for W in (390,1280):
    n=0;bad=[]
    for l in shoot.CUR:
      if not l.get('goal') or (ONLY and l['id'] not in ONLY): continue
      ctx=b.new_context(viewport={'width':W,'height':844})
      ctx.add_init_script("try{localStorage.clear();localStorage.setItem('logic-alchemist',%s);sessionStorage.setItem('logic-alchemist.open-level',%s);}catch(e){}"%(json.dumps(json.dumps(shoot.save_for(l['id']))),json.dumps(l['id']+'@14')))
      ctx.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(status=200,content_type='text/css',body=shoot.FONT_CSS))
      pg=ctx.new_page(); pg.goto(shoot.BASE); pg.wait_for_function('()=>window.__store'); pg.evaluate("id=>{const S=window.__store;if(S.getState().session?.levelId!==id)S.getState().openLevel(id)}",l['id'])
      for open_ in (False,True):
        if not pg.evaluate(SET,open_): continue
        pg.wait_for_timeout(250); k,o=pg.evaluate(JS); n+=k; bad+=[(l['id']+(' (retorts open)' if open_ else ''),*x) for x in o]
      ctx.close()
    failed+=len(bad); print(W,n,'rows, failing',len(bad)); [print('  ',*x) for x in bad]
  b.close()
sys.exit(1 if failed else 0)
