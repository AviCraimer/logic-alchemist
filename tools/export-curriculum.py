"""Export the curriculum's checked level data to JSON.

Usage: python3 export-curriculum.py <curriculum tools/v2 dir> <levels.json> [<world.json>]
Runs the curriculum's own checker first; refuses to export a failing level.
Opus 7 extras (oath, speech, dashed) are exported when present; the game skips levels it cannot play yet.
The Library: `volume` (the Opus of the level's volume) and `hintPages` (the book hint) for Opus 3–8 and B.1.
Opus 9 (quantifiers; format: curriculum/predicate/EXPORT-FORMAT.md): formula strings may contain `A x (…)` and white
stones `wsN`; proof rules WS (Alkahest seal), AI (Distillation), AE (Decantation); new level flags `tomeOpen`, `unlocksTome`.
Optional: --volumes=<volumes.json> also writes the Library volumes (Opus 3–9) with page readings and the book hints.
"""
import sys, json
VOLOUT = [a[10:] for a in sys.argv if a.startswith('--volumes=')]
sys.argv = [a for a in sys.argv if not a.startswith('--volumes=')]
sys.path.insert(0, sys.argv[1])
import levels as LV, engine as E, world as W
C = E.Campaign()
out = []
for L in LV.L:
    errs, warn, rows = E.check_level(C, L)
    assert not errs, (L['id'], errs)
    proof = []
    for d, ft, rule, cites in L['proof']:
        cs = [list(c) if isinstance(c, tuple) else c for c in cites]
        proof.append({'d': d, 'f': ft, 'rule': rule, 'cites': cs})
    keep = {k: L[k] for k in ('id','world','title','role','goal','par','tests','supply','new','novelty','star','hint') if k in L}
    keep.update(keep=L.get('keep', []), given=L.get('given', []), book=L.get('book', []), claims=L.get('claims', []),
                unlockBefore=L.get('unlock_before', []), unlockAfter=L.get('unlock_after', []),
                deciphers=L.get('deciphers', []), materials=L['_mats'], proof=proof)
    # Opus 7 data the game does not play yet (Turba sessions): exported as-is so the loader can skip it safely.
    # oath: testimony biconditionals; speech: mask -> words; dashed: wet-ink line numbers (1-based), not counted in par.
    if L.get('oath'): keep['oath'] = L['oath']
    if L.get('speech'): keep['speech'] = L['speech']
    if L.get('_dashed'): keep['dashed'] = L['_dashed']
    # The Library (v2 with volumes.py): the Opus whose volume the level reads from, and the page ids its book hint marks
    # (the pages its model proof adds; the checker fails if they differ from its own `book` list). Pages: volumes.json.
    if L.get('volume'): keep['volume'] = L['volume']
    if L.get('volume'): keep['hintPages'] = list(L.get('_hint', []))
    # Opus 9 (EXPORT-FORMAT.md §3): the tome flags (provisional)
    if 'tome_open' in L: keep['tomeOpen'] = bool(L['tome_open'])
    if L.get('unlocks_tome'): keep['unlocksTome'] = True
    # Opus 10.1: a goal-free workbook level (EXPORT-FORMAT.md §A): goal/par/star null, all found volumes, full cabinet,
    # the proof is a SAMPLE SESSION (tests only) and `inscribable` lists the distinct inscriptions it allows.
    if L.get('workbook'):
        keep['workbook'] = True
        keep['volume'] = 'allFound'
        keep['hintPages'] = []
        keep['materials'] = list(L['bench'])
        keep['inscribable'] = list(L.get('_inscribable', []))
    out.append(keep)
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
print(len(out), 'levels')

if len(sys.argv) > 3:
    json.dump({'materials': {k: list(v) for k, v in W.M.items()}, 'signs': {k[1:]: list(v) for k, v in W.SYM.items()},
               'families': W.FAM}, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
    print('world written')

if VOLOUT:
    import volumes as V
    hints = {k['id']: k['hintPages'] for k in out if 'hintPages' in k and not k.get('workbook')}
    used = {}
    for lid, ps in hints.items():
        for p_ in ps: used.setdefault(p_, []).append(lid)
    vols = []
    for op, v in sorted(V.VOLUMES.items()):
        # (Opus 10, EXPORT-FORMAT §C) a page restored to a volume in a later Opus carries fromOpus; the volume its chapters
        fo = getattr(V, 'from_opus', lambda pid: op)
        pages = [dict(id=pid, formula=f, text=text, reading=E.show(E.parse(f)), role=role, usedBy=sorted(set(used.get(pid, [])), key=lambda x: [int(t) if t.isdigit() else t for t in x.split('.')]),
                      **({'fromOpus': fo(pid)} if fo(pid) != op else {}))
                 for pid, f, text, role in v['pages']]
        chapters = [dict(id=c['id'], title=c['title'], prose=c['prose'], fromOpus=c['fromOpus'], pages=list(c['pages'])) for c in v.get('chapters', [])]
        vols.append(dict(opus=op, title=v['title'], voice=v['voice'], pages=pages, **({'chapters': chapters} if chapters else {})))
    json.dump(dict(volumes=vols, hints=hints,
                   rule=('A goal level may add pages only from the volume its `volume` field names (provisional: its own Opus volume; '
                         'Opus 10 reads Leges Lapidum, volume 9), and only pages whose fromOpus (absent: the volume\'s own Opus) is at '
                         'most the level\'s Opus. The workbook (volume: "allFound") reads every found volume under the same fromOpus '
                         'rule. A page with fromOpus stays out of the Library until the player wins the last level of the Opus before it '
                         '(Leges Lapidum\'s restored leaves appear on the win of 9.10). Earlier volumes stay readable in the library.')
                   if any('fromOpus' in p_ for v_ in vols for p_ in v_['pages']) else
                   'A level may add pages only from its own Opus volume (provisional); earlier volumes stay readable in the library.'),
              open(VOLOUT[0], 'w'), ensure_ascii=False, indent=1)
    print('volumes written:', len(vols))

