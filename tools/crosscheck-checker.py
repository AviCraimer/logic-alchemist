"""The curriculum's checker (engine.py) and the game's (src/core/proof.ts) must agree. This writes test/fixtures/crosscheck.json:
proofs, valid and invalid, each with engine.py's verdict (the first step it rejects, or none). test/crosscheck.test.ts runs the
game's checker over the same proofs and compares.

The proofs: every model proof of the campaign, the curriculum's Opus 11 negative tests and feat routes, copies of the Opus 8-11
model proofs with something broken, and random walks (steps of every quantifier rule, some wrong, under each of the four
samenesses). Everything is seeded, so the same checker always writes the same file.

Run it again whenever engine.py or its rules change (the test notices: the file holds engine.py's hash):
  python3 tools/crosscheck-checker.py [curriculum v2 dir]"""
import sys, json, random, copy, hashlib, io, contextlib, os, re
V2 = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/outputs/claude/curriculum/v2'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'test', 'fixtures', 'crosscheck.json')
sys.dont_write_bytecode = True
sys.path.insert(0, V2); os.chdir(V2)
import engine as E, levels as LV, world as W
SAME = {'strict': (0, 0, 0), 'orderfree': (1, 0, 0), 'bind': (1, 1, 0), 'bind2': (1, 1, 1)}
NAME = {v: k for k, v in SAME.items()}
R = random.Random(11)
BENCH = ['cit', 'sap', 'gol', 'pyr']

def ser(f, shuffle=False):
    """a formula in the curriculum's syntax; shuffle: conjuncts in another order"""
    k = f[0]
    if k == 'A': return f[1]
    if k == '#': return '#'
    if k == 'ws': return '[' + f[1] + ']'
    if k == '~': return '~' + ser(f[1], shuffle)
    if k in ('all', 'ex'): return ('A ' if k == 'all' else 'E ') + f[1] + ' (' + ser(f[2], shuffle) + ')'
    xs = [ser(x, shuffle) for x in f[1:]]
    if k == '&' and shuffle: R.shuffle(xs)
    return '(' + (' ' + k + ' ').join(xs) + ')'

def verdict(rows, same, bench):
    """engine.py's first rejected step (1-based), 0 if the proof is valid; premises are BOOK rows, so only logic is judged"""
    C = E.Campaign(); C.orderfree, C.orderless, C.orderless_ex = map(bool, SAME[same])
    book = [r[1] for r in rows if r[2] == 'BOOK']
    L = dict(id='x', world=11, workbook=True, book=[], proof=rows, bench=bench, _x=book)
    # (a workbook reads the volumes; here its pages are the case's own premises)
    old = E.V.pages; E.V.pages = lambda k, w=None: [('p', b) for b in book] if k == 3 else []
    try: errs, _, _ = E.check_level(C, L)
    finally: E.V.pages = old
    bad = [int(m.group(1)) for e in errs for m in [re.match(r'(\d+): (?!untainted|false of the stone)', e)] if m]
    unsound = [e for e in errs if 'untainted' in e or 'false of the stone' in e]
    return (min(bad) if bad else 0), unsound, errs

cases = []
seen = set()
def add(kind, rows, same, bench, note=''):
    rows = [(d, f, 'BOOK' if r in E.PREM else r, list(c)) for d, f, r, c in rows]
    # (engine.py trusts its data for the depth of an opening row; the game checks it: not compared)
    h = 0
    for d, _, r, _ in rows:
        if r in ('AS', 'WS') and not 1 <= d <= h + 1: return
        h = min(d, h) if r not in ('AS', 'WS') else d
    # (nor the order a Projection's or a Cibation's two steps are cited in: the game always names the alembic or the bond first)
    def order(r, c):
        op = {'>E': '>', '<>E': '<>'}.get(r)
        if op and len(c) == 2 and all(isinstance(x, int) and 1 <= x <= len(rows) for x in c):
            a, b = (E.parse(rows[x - 1][1])[0] for x in c)
            if a != op and b == op: return [c[1], c[0]]
        return c
    rows = [(d, f, r, order(r, c)) for d, f, r, c in rows]
    k = json.dumps([rows, same, sorted(bench)])
    if k in seen: return
    seen.add(k)
    try: v, uns, errs = verdict(rows, same, sorted(bench))
    except Exception as e: return   # a row engine.py can't even read
    truth = all(E.val(E.parse(r[1])) for r in rows if r[2] == 'BOOK' and not E.whites(E.parse(r[1])) and not E.hiddens(E.parse(r[1])))
    assert v or not truth or not uns, ('engine.py accepts a proof that is false in the world', rows, uns)
    cases.append(dict(kind=kind, note=note, same=same, bench=sorted(bench), bad=v, twin=twin(rows, same) if v and any('already has its pouch' in e for e in errs) else False,
                      proof=[[d, f, r, [list(x) if isinstance(x, tuple) else x for x in c]] for d, f, r, c in rows]))
def twin(rows, same):
    """EXPORT-FORMAT E2.2: engine.py knows a bottle by what Fixation writes, the game by its place in the ∃ step. They differ only on a lid whose bottles are interchangeable"""
    if same != 'bind2': return False
    for d, f, r, c in rows:
        if r != 'EIN': continue
        try: k, vs, b = E.block(E.parse(rows[c[0] - 1][1]))
        except Exception: continue
        nq = lambda g: E.obind(g, E.canon, ('all', 'ex'))
        outs = [nq(E.nest('ex', [w for w in vs if w != v], E.subst(b, v, 'hs0'))) for v in vs if k == 'ex' and v in E.terms(b)]
        if len({repr(o) for o in outs}) < len(outs): return True
    return False

# ---- 1. the model proofs, each under its level's sameness
C = E.Campaign(); model = []
for L in LV.L:
    L2 = copy.deepcopy(L)
    for u in L.get('unlock_before', []): E._unlock(C, u)
    same = NAME[(int(C.orderfree), int(C.orderless), int(C.orderless_ex))]
    errs, _, _ = E.check_level(C, L2); assert not errs, (L['id'], errs)
    if any(r[2] == 'CLAIM' for r in L['proof']): continue
    rows = [(d, f, r, c) for d, f, r, c in L['proof']]
    if any(r[2] == 'RECALL' and r[0] for r in rows): continue
    model.append((L['world'], rows, same, L2.get('bench') or [m for m in L2['_mats'] if m in W.M]))
    add('model ' + L['id'], rows, same, model[-1][3])
# ---- 2. the Opus 11 negative tests and the feat routes
with contextlib.redirect_stdout(io.StringIO()):
    N = {}; exec(compile(open('negtest.py').read(), 'negtest.py', 'exec'), N); F = {}; exec(compile(open('feats.py').read(), 'feats.py', 'exec'), F)
for k, c in N['cases11'].items():
    # the reason counts too: a case engine.py rejects only for its goal, a test or a Recall is judged by other tests here
    add('negtest ' + k, LV.P(c[3]), 'bind2' if c[0] in ('11.10',) else 'bind', [], c[4] or '')
for k in ('there-and-back', 'jewellers-answer', 'full-purse'): add('feat ' + k, LV.P(F['FEATS'][k][1]), 'bind', ['sap'])
TWIN = 'E x E y (x.glows & y.glows)'
add('twin', [(0, TWIN, 'BOOK', []), (0, 'E y (hs1.glows & y.glows)', 'EIN', [1]), (0, 'E x (x.glows & hs2.glows)', 'EIN', [1]), (0, TWIN, 'EI', [3])], 'bind2', [])
# ---- 3. broken copies of the Opus 8-11 model proofs
TERMS = ['hs1', 'hs2', 'hs3', 'ws1', 'ws2', 'cit', 'sap', 'gol', 'sal']
def swapq(s): return re.sub(r'([AE]) ([xyz]) (\(?)([AE]) ([xyz]) ', lambda m: f'{m[4]} {m[5]} {m[3]}{m[1]} {m[2]} ', s, count=1)
def broken(rows):
    rows = [list(r) for r in rows]; i = R.randrange(len(rows)); d, f, r, c = rows[i]
    ts = sorted(set(re.findall(r'\b(?:hs\d+|ws\d+|cit|sap|gol|pyr|sti|rub)\b', f)))
    op = R.randrange(9)
    if op == 0 and c:
        c = list(c); j = R.randrange(len(c)); g = lambda: R.randint(1, max(1, i))
        c[j] = tuple(sorted((g(), g()))) if isinstance(c[j], tuple) else g(); rows[i][3] = c
    elif op == 1 and ts:
        a, b = R.choice(ts), R.choice(TERMS)
        for q in range(i, len(rows) if R.random() < .5 else i + 1):
            if rows[q][2] not in E.PREM: rows[q][1] = re.sub(r'\b%s\b' % a, b, rows[q][1])
    elif op == 2 and r not in E.PREM: rows[i][0] = max(0, d + R.choice((-1, 1)))
    elif op == 3 and r not in E.PREM: rows[i][1] = swapq(f)
    elif op == 4 and r in ('EI', 'EIN', 'AE', 'AI'): rows[i][2] = R.choice(['EI', 'EIN', 'AE', 'R'])
    elif op == 5 and i + 1 < len(rows) and r not in E.PREM: rows[i], rows[i + 1] = rows[i + 1], rows[i]
    elif op == 6 and ts:   # one place only
        m = R.choice(list(re.finditer(r'\b%s\b' % R.choice(ts), f)))
        if r not in E.PREM: rows[i][1] = f[:m.start()] + R.choice(TERMS) + f[m.end():]
    elif op == 7: rows.append([0, f, 'R', [i + 1]])
    elif op == 8 and r in ('EIN', 'AE'): rows.append([rows[-1][0], re.sub(r'\bhs\d+\b', R.choice(TERMS[:3]), f), r, c])
    else: return None
    return [tuple(x) for x in rows]
hot = [m for m in model if m[0] >= 8 for _ in range(4 if m[0] == 11 else 1)]
for _ in range(1500):
    w, rows, same, bench = R.choice(hot); b = broken(rows)
    if b and R.random() < .3: b = broken(b) or b
    if b: add('broken', b, R.choice(list(SAME)) if R.random() < .3 else same, bench)
# ---- 4. random walks
START = ['E x (x.glows & x.red)', 'E x E y (x.glows & rel.y.scr.x)', 'E x E y (x.hard & y.nail)', 'E x E y (x.glows & y.glows)', 'A x E y (rel.x.scr.y + rel.y.scr.x)', 'E y A x (rel.x.scr.y > x.nail)',
         'E x E y E z (rel.x.scr.y & rel.y.scr.z)', 'A x A y ((x.hard & y.nail) > rel.x.scr.y)', 'A x (x.glows > x.sun)', 'cit.yellow & rel.sap.scr.cit', 'E x (x.air > E y (rel.y.scr.x))', 'rel.sap.scr.cit & rel.cit.scr.gol', '~E x (rel.x.scr.x)']
def places(f): return [m.span() for m in re.finditer(r'\b(?:hs\d+|ws\d+|cit|sap|gol|pyr)\b', f)]
def walk():
    same = R.choice(['bind2', 'bind2', 'bind', 'bind', 'orderfree', 'strict']); rows = [(0, s, 'BOOK', []) for s in R.sample(START, R.randint(2, 4))]; opens = []
    lids = SAME[same]
    for _ in range(R.randint(4, 14)):
        n = len(rows); k = R.randrange(n) if R.random() < .5 else n - 1; f = E.parse(rows[k][1]); s = rows[k][1]; d = len(opens); row = None; wrong = R.random() < .15
        hs = sorted({t for r in rows for t in re.findall(r'\bhs\d+\b', r[1])}, key=lambda t: int(t[2:])); ws = [t for r in rows for t in re.findall(r'\[(ws\d+)\]', r[1])]
        new = f'hs{len(hs) + 1}'; op = R.choice(['EIN'] * 5 + ['EI'] * 5 + ['AE'] * 3 + ['AS', 'AS', 'WS', 'close', 'close', 'close', 'R', '&I', '&E', 'gone'])
        if op in ('EIN', 'AE') and f[0] in ('ex', 'all'):
            q, vs, b = E.block(f); v = R.choice(vs) if (lids[2 if q == 'ex' else 1] or wrong) else vs[0]
            t = R.choice([new] * 3 + hs) if op == 'EIN' else R.choice(BENCH + hs * 3 + ws * 3)
            if wrong: t = R.choice(TERMS)
            row = (d, ser(E.nest(q, [x for x in vs if x != v], E.subst(b, v, t)), R.random() < .2), op, [k + 1])
        elif op == 'EI' and places(s) and f[0] != 'ws':
            ps = places(s); t = R.choice([s[a:b] for a, b in ps]); mine = [p for p in ps if s[p[0]:p[1]] == t or (wrong and R.random() < .5)]
            pick = R.sample(mine, R.randint(1, len(mine))); v = next((x for x in 'zwvyx' if not re.search(r'[AE] %s\b' % x, s)), None)
            if v:
                for a, b in sorted(pick, reverse=True): s = s[:a] + v + s[b:]
                g = E.parse(f'E {v} ({s})')
                if lids[2] and g[2][0] == 'ex' and R.random() < .5: q, vs, b = E.block(g); vs = vs[1:] + vs[:1]; g = E.nest(q, vs, b)
                row = (d, ser(g), op, [k + 1])
        elif op == 'AS' and d < 3: row = (d + 1, ser(f) if f[0] != 'ws' else 'cit.yellow', 'AS', [])
        elif op == 'WS' and d < 3: row = (d + 1, f'[ws{len(ws) + 1}]', 'WS', [])
        elif op == 'close' and opens:
            a = opens[-1]; A = E.parse(rows[a][1])
            if n - 1 > a:
                if A[0] == 'ws' and not wrong:
                    last = rows[-1][1]; v = next((x for x in 'zwvyx' if not re.search(r'[AE] %s\b' % x, last)), 'x'); row = (d - 1, f'A {v} (' + re.sub(r'\b%s\b' % A[1], v, last) + ')', 'AI', [(a + 1, n)])
                elif A[0] != 'ws': row = (d - 1, f'({rows[a][1]}) > ({rows[-1][1]})', '>I', [(a + 1, n)])
        elif op == 'R' and f[0] != 'ws': row = (d, swapq(ser(f, True)) if R.random() < .4 else ser(f, True), 'R', [k + 1])
        elif op == '&I' and f[0] != 'ws' and E.parse(rows[-1][1])[0] != 'ws': row = (d, f'({s}) & ({rows[-1][1]})', '&I', [k + 1, n])
        elif op == '&E' and f[0] == '&': row = (d, ser(R.choice(f[1:])), '&E', [k + 1])
        elif op == 'gone' and hs: row = (d, re.sub(r'\bhs\d+\b', R.choice(hs), R.choice([r[1] for r in rows if 'hs' in r[1]])), 'R', [k + 1])
        if not row or len(row[1]) > 220: continue
        try: v, _, _ = verdict(rows + [row], same, BENCH)
        except Exception: continue
        if v: add('walk', rows + [row], same, BENCH); continue   # one wrong step on a valid proof, then the walk goes on without it
        rows.append(row)
        if row[2] in ('AS', 'WS'): opens.append(len(rows) - 1)
        elif row[2] in ('>I', 'AI'): opens.pop()
    add('walk', rows, same, BENCH)
for _ in range(700): walk()
json.dump(dict(engine=hashlib.sha256(open('engine.py', 'rb').read()).hexdigest(), cases=cases), open(OUT, 'w') if os.path.isdir(os.path.dirname(OUT)) else (os.makedirs(os.path.dirname(OUT)) or open(OUT, 'w')), ensure_ascii=False, separators=(',', ':'))
from collections import Counter
print(len(cases), 'proofs:', dict(Counter(c['kind'].split()[0] + (' invalid' if c['bad'] else ' valid') for c in cases)), 'interchangeable lids:', sum(c['twin'] for c in cases))
print('rejected by rule:', dict(Counter(c['proof'][c['bad'] - 1][2] for c in cases if c['bad'])))
