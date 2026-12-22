"""The size rule (docs/design-rules.md) in a real browser: lists every level whose proof rows or goal draw a fact smaller
than full size (34 px fact = 28 px stone). Needs the dev server: npx vite --port 4310. Usage: measure-sizes.py <width> [level...]"""
import sys,json
sys.path.insert(0,'/home/claude/outputs/claude/dev/workbench-v2/scripts')
import shoot
from playwright.sync_api import sync_playwright
W=int(sys.argv[1]); only=sys.argv[2:]
JS="""()=>{const out=[];document.querySelectorAll('.row').forEach(r=>{const s=r.querySelector('.formula svg');if(!s)return;
const vb=(s.getAttribute('viewBox')||'').split(' ').map(Number);const b=s.getBoundingClientRect();if(!b.width)return;
const f=r.querySelector('.formula');const k=b.width/vb[2];
out.push({goal:r.classList.contains('goalrow'),seal:!!r.closest('.seal'),retort:!!r.closest('.w4retort'),fact:+(34*k).toFixed(1),w:Math.round(b.width),h:Math.round(b.height),cell:Math.round(f.clientWidth),sc:f.scrollWidth>f.clientWidth+2})});return out}"""
with sync_playwright() as p:
  b=p.chromium.launch(); res={}
  for l in shoot.CUR:
    if not l.get('goal') or (only and l['id'] not in only): continue
    ctx=b.new_context(viewport={'width':W,'height':844},device_scale_factor=1)
    ctx.add_init_script("try{localStorage.clear();localStorage.setItem('logic-alchemist',%s);sessionStorage.setItem('logic-alchemist.open-level',%s);}catch(e){}"%(json.dumps(json.dumps(shoot.save_for(l['id'],{'tutorial':{'off':True,'tips':False,'acked':[],'levels':[],'tipsSeen':[]}}))),json.dumps(l['id']+'@14')))
    ctx.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(status=200,content_type='text/css',body=''))
    pg=ctx.new_page(); pg.goto(shoot.BASE); pg.wait_for_function('()=>window.__store'); pg.evaluate("id=>{const S=window.__store;if(S.getState().session?.levelId!==id)S.getState().openLevel(id)}",l['id']); pg.wait_for_timeout(500)
    try:
      pg.evaluate("n=>{const S=window.__store;const ses=S.getState().session;const L=window.__level(ses.levelId);const lines=L.solution.slice(0,L.solution.length-1);const cur=ses.history[ses.index];const depth=lines.length?lines[lines.length-1].depth:0;S.setState({session:{...ses,history:[{...cur,lines,depth,lastAdded:undefined}],index:0}});}",0)
      pg.wait_for_timeout(350); res[l['id']]=pg.evaluate(JS)
    except Exception as e: print(l['id'],'ERR',str(e)[:120])
    ctx.close()
  b.close()
for k,v in res.items():
  bad=[x for x in v if x['fact']<33.8]
  if bad: print(k,'min',min(x['fact'] for x in bad),'| goal',[ (x['fact'],x['w']) for x in bad if x['goal']],'| rows',len([x for x in bad if not x['goal'] and not x['seal'] and not x['retort']]),'| in seal/retort',len([x for x in bad if x['seal'] or x['retort']]), min([x['fact'] for x in bad if x['seal'] or x['retort']] or [0]))
print('levels measured',len(res))
