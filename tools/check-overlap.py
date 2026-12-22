"""Nested jars may stand tight, but nothing may touch (docs/design-rules.md). Draws every statement of the curriculum (steps,
goals, givens, book pages) as its own level draws it, in a real browser, and measures for every vessel:
  - its contents against its own glass, lid, bottles, wax seal and flame (edge to edge, strokes included);
  - whether every point of its contents is inside its glass;
  - its contents against each other.
Drawn as in the proof and as on parchment cards (ink outlines). Fails (exit 1) if anything touches, crosses or leaves its glass,
or if a statement with a jar has less than MIN px between any two parts.
Needs the dev server: npx vite --port 4310. Usage: check-overlap.py [level...] [--list=N]
(N closest kinds of pair to print; every level takes some minutes, one level seconds)
After design/opus11/scripts/overlap.py."""
import sys, re
from playwright.sync_api import sync_playwright
BASE = 'http://localhost:4310/logic-alchemist/'
MIN = 3.5
N = int(next((a[7:] for a in sys.argv if a.startswith('--list=')), 8))
ONLY = [a for a in sys.argv[1:] if not a.startswith('--')]

# the layout with every node's drawing in a group that names it: rewritten as the page loads it, no file is touched
SIG = re.compile(r'export function layout\((\w+), (\w+)\) \{')
def instrument(route):
    r = route.fetch(); t = r.text()
    assert len(SIG.findall(t)) == 1, 'layout() not found in vessels.ts'
    t = SIG.sub(lambda m: 'export function layout(n, st) {\n const b = layoutInner(n, st);\n return Object.create(b, { draw: { value: (x, y) => `<g data-node="${n.t}">${b.draw(x, y)}</g>` } });\n}\nfunction layoutInner(%s, %s) {' % m.groups(), t)
    route.fulfill(response=r, body=t)

JS = r"""async(only)=>{
 const S='/logic-alchemist/src/';const V=await import(S+'art/vessels.ts');const I=await import(S+'levels/index.ts');
 const vols=(await import(S+'levels/volumes.json')).default.volumes;const jobs=new Map();const failed=[];
 for(const L of I.ALL_LEVELS){if(only.length&&!only.includes(L.id))continue;const add=(f,what)=>{const flat=L.orderFree;const k=JSON.stringify(f)+flat;if(!jobs.has(k))jobs.set(k,{f,flat,where:L.id+' '+what})};
  L.solution.forEach((l,i)=>add(l.formula,'step '+(i+1)));(L.sample||[]).forEach((l,i)=>add(l.formula,'sample '+(i+1)));if(!L.workbook)add(L.goal,'goal');L.givens.forEach(f=>add(f,'given'));L.book.forEach(f=>add(f,'book'));
  const v=vols.find(v=>v.opus===L.volume);if(v)for(const p of v.pages){if((p.fromOpus||0)>L.world||!p.formula)continue;try{add(I.parseC(p.formula),'page '+p.id)}catch(e){failed.push(p.id+' '+e)}}}
 const host=document.createElement('div');host.style.cssText='position:absolute;left:0;top:0';document.body.appendChild(host);
 const out=[];const STEP=1.4,CELL=9;
 for(const j of jobs.values())for(const [on,style] of [['proof',V.SHEET],['card',V.CARD]]){
  const s=V.svgFor(V.nodeOf(j.f,j.flat),style);host.innerHTML=s.markup;const svg=host.firstElementChild;const inv=svg.getScreenCTM().inverse();
  const alpha=(e,k)=>{let a=1;for(let p=e;p&&p!==svg;p=p.parentElement)a*=parseFloat(p.getAttribute('opacity')||'1');return a*parseFloat(e.getAttribute(k)||'1')};
  const read=e=>{const fill=e.getAttribute('fill')||'#000',st=e.getAttribute('stroke')||'none';const fa=fill==='none'||fill==='transparent'?0:alpha(e,'fill-opacity'),sa=st==='none'?0:alpha(e,'stroke-opacity');
   if(Math.max(fa,sa)<.3)return null;let n;try{n=e.getTotalLength()}catch(x){return null}if(!n)return null;
   const m=inv.multiply(e.getScreenCTM());const k=Math.hypot(m.a,m.b);const hs=sa>=.3?parseFloat(e.getAttribute('stroke-width')||'1')*k/2:0;const c=Math.max(3,Math.min(1200,Math.ceil(n*k/STEP)));const pts=[];
   for(let i=0;i<=c;i++){const p=e.getPointAtLength(n*i/c);pts.push([m.a*p.x+m.c*p.y+m.e,m.b*p.x+m.d*p.y+m.f])}
   const glint=fa<.3&&/^#fff/i.test(st);const part=e.closest('.qlid')?'bottle':fill==='#8E2B22'?'seal':/^#(FF8A2C|FFE27A)$/.test(fill)||st==='#6B5A4A'?'flame':glint?'glint':'glass';
   return {pts,hs,part}};
  const G='path,circle,ellipse,rect,polygon,polyline,line';
  const all=[...svg.querySelectorAll(G)].filter(e=>!e.closest('.qhalo')&&!e.closest('[clip-path]')&&!e.closest('clipPath,defs')&&!/qhit/.test(e.getAttribute('class')||''));
  const info=new Map(all.map(e=>[e,read(e)]));
  const near=(A,B)=>{let best=99,at=null;const g=new Map();for(const b of B)for(const p of b.pts){const k=Math.floor(p[0]/CELL)+','+Math.floor(p[1]/CELL);let q=g.get(k);if(!q)g.set(k,q=[]);q.push([p[0],p[1],b.hs,b.part])}
   for(const a of A)for(const p of a.pts){const X=Math.floor(p[0]/CELL),Y=Math.floor(p[1]/CELL);for(let i=-1;i<2;i++)for(let l=-1;l<2;l++){const q=g.get((X+i)+','+(Y+l));if(q)for(const b of q){const d=Math.hypot(p[0]-b[0],p[1]-b[1])-a.hs-b[2];if(d<best){best=d;at=[Math.round(p[0]),Math.round(p[1]),b[3]]}}}}
   return [best,at]};
  const put=(vessel,child,vs,d,at,outN)=>out.push({where:j.where,on,vessel,child,vs,d:+d.toFixed(2),at,out:outN,size:[s.w,s.h],jar:/"kind":"(all|ex)"/.test(JSON.stringify(j.f))});
  for(const P of svg.querySelectorAll('[data-node]')){
   const kids=[...P.querySelectorAll('[data-node]')].filter(k=>k.parentElement.closest('[data-node]')===P);if(!kids.length)continue;
   const ownE=all.filter(e=>e.closest('[data-node]')===P);const own=ownE.map(e=>info.get(e)).filter(x=>x&&x.part!=='glint');
   const kp=kids.map(k=>[...k.querySelectorAll(G)].filter(e=>info.get(e)).map(e=>info.get(e)));
   // inside the glass: the vessel's own closed, faintly filled shapes
   const glass=ownE.filter(e=>{const f=parseFloat(e.getAttribute('fill-opacity')||'1');return e.tagName==='path'&&f<.5&&f>0&&/Z/.test(e.getAttribute('d')||'')});
   const pt=svg.createSVGPoint();
   kids.forEach((k,i)=>{const [d,at]=near(kp[i],own);let outN=0;for(const a of kp[i])for(let q=0;q<a.pts.length;q+=3){pt.x=a.pts[q][0];pt.y=a.pts[q][1];if(!glass.some(g=>g.isPointInFill(pt)))outN++}
    put(P.dataset.node,k.dataset.node,at?at[2]:'',d,at,outN);
    for(let m=i+1;m<kids.length;m++){const [e,b]=near(kp[i],kp[m]);put(P.dataset.node,k.dataset.node+'|'+kids[m].dataset.node,'neighbour',e,b,0)}})}
 }
 host.remove();return {n:jobs.size,out,failed}}"""

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1400, 'height': 900})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.route(re.compile(r'/src/art/vessels\.ts'), instrument)
    pg.goto(BASE); pg.wait_for_timeout(1500); r = pg.evaluate(JS, ONLY); b.close()
if errs or r['failed'] or not r['out']: sys.exit('could not check: %s' % (errs + r['failed']))
bad = 0
print(r['n'], 'statements,', len(r['out']), 'pairs')
for on in ('proof', 'card'):
    for name, jar in (('with a jar', True), ('without a jar', False)):
        S = [x for x in r['out'] if x['on'] == on and x['jar'] == jar]
        if not S: continue
        fails = [x for x in S if x['d'] < 0 or x['out'] or (jar and x['d'] < MIN)]; bad += len(fails)
        print(f"\n{on}, {name}: {len(S)} pairs; touching {sum(x['d'] < 0 for x in S)}; outside its glass {sum(x['out'] > 0 for x in S)}; closest {min(x['d'] for x in S)} px; failing {len(fails)}")
        kinds = {}
        for x in sorted(S, key=lambda x: (not x['out'], x['d'])): kinds.setdefault((x['vessel'], x['child'], x['vs']), []).append(x)
        for k, v in list(kinds.items())[:N]:
            x = v[0]; print('  ', x['d'], 'OUT' if x['out'] else '', f"{k[0]} > {k[1]} vs {k[2]} ({len(v)}), e.g. {x['where']} {x['size']} at {x['at']}")
sys.exit(1 if bad else 0)
