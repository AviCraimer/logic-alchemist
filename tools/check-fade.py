"""The edge fade (docs/design-rules.md, "Wide pictures show that they continue") in a real browser. Every level with its model proof
on the page: each proof row and goal is scrolled to its middle, end and back, and must fade exactly on the sides with more to
scroll to. Also checks that the page itself never scrolls sideways. Exit 1 on a failure.
Needs the dev server: npx vite --port 4310. Usage: check-fade.py [level...]"""
import sys,json
ONLY=sys.argv[1:]; failed=0
sys.path.insert(0,'/home/claude/outputs/claude/dev/workbench-v2/scripts')
import shoot
from playwright.sync_api import sync_playwright
JS="""async()=>{const out=[];const raf=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
for(const f of document.querySelectorAll('.row .formula')){const end=f.scrollWidth-f.clientWidth;const row=f.closest('.row');const st=()=>({m:f.dataset.more||'',mask:(getComputedStyle(f).maskImage||'none')!=='none',fl:f.style.getPropertyValue('--fl'),fr:f.style.getPropertyValue('--fr')});
const ov=getComputedStyle(f).overflowX;const r={end,ov,goal:row.classList.contains('goalrow'),ghost:row.classList.contains('ghost'),seal:!!row.closest('.seal'),retort:!!row.closest('.w4retort')};
r.start=st();if(end>1){f.scrollLeft=end/2;await raf();r.mid=st();f.scrollLeft=99999;await raf();r.fin=st();f.scrollLeft=0;await raf();r.back=st()}out.push(r)}
const d=document.documentElement;return {rows:out,page:d.scrollWidth-d.clientWidth}}"""
J=json
with sync_playwright() as p:
  b=p.chromium.launch(); tot={}
  for W in (390,1280):
    c=dict(rows=0,scroll=0,goal=0,seal=0,retort=0,bad=[]); 
    for l in shoot.CUR:
      if not l.get('goal') or (ONLY and l['id'] not in ONLY): continue
      ctx=b.new_context(viewport={'width':W,'height':844})
      ctx.add_init_script("try{localStorage.clear();localStorage.setItem('logic-alchemist',%s);sessionStorage.setItem('logic-alchemist.open-level',%s);}catch(e){}"%(J.dumps(J.dumps(shoot.save_for(l['id']))),J.dumps(l['id']+'@14')))
      ctx.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(status=200,content_type='text/css',body=''))
      pg=ctx.new_page(); pg.on('pageerror',lambda e:print('ERR',l['id'],str(e)[:150])); pg.goto(shoot.BASE); pg.wait_for_function('()=>window.__store'); pg.evaluate("id=>{const S=window.__store;if(S.getState().session?.levelId!==id)S.getState().openLevel(id)}",l['id'])
      pg.evaluate("()=>{const S=window.__store;const ses=S.getState().session;const L=window.__level(ses.levelId);const lines=L.solution.slice(0,-1);const cur=ses.history[ses.index];S.setState({session:{...ses,history:[{...cur,lines,depth:lines.length?lines[lines.length-1].depth:0,lastAdded:undefined}],index:0}});}")
      pg.wait_for_timeout(300); r=pg.evaluate(JS)
      if r['page']>1: c['bad'].append((l['id'],'page scrolls',r['page']))
      for x in r['rows']:
        c['rows']+=1
        if x['end']<=1:
          if x['start']['mask']: c['bad'].append((l['id'],'mask without scroll',x))
          continue
        c['scroll']+=1
        for k in('goal','seal','retort'): c[k]+=x[k]
        big=x['end']>4
        ok=x['start']['m']=='r' and x['start']['mask'] and x['fin']['m']=='l' and x['back']['m']=='r' and (not big or x['mid']['m']=='l r')
        if not ok: c['bad'].append((l['id'],x))
      ctx.close()
    print(W,{k:v for k,v in c.items() if k!='bad'},'failing',len(c['bad'])); failed+=len(c['bad']); [print('  ',x) for x in c['bad'][:12]]
  b.close()
sys.exit(1 if failed else 0)
