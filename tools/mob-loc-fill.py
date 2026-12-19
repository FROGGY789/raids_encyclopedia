# tools/mob-loc-fill.py — 마물 자리(지도 좌표)가 비어 있는 마물을 여러 자료에서 찾아 채우기
# 사용: python3 -I tools/mob-loc-fill.py <자료 폴더> [--write] [--report <파일>]
#   자료 폴더 안:
#     tc/monsters.json            마물 이름 번호 → positions[{zoneid, x, y, level, fate}]  (지도 좌표)
#     gt/doc/*.json               {mob:{id(= 종류×10^10 + 이름 번호), zoneid, coords:[x,y,z], lvl}}
#     cgw/pages*/*.json           위키 API 묶음(마물 문서) — {{NPC location info|지역|x,y|레벨}}
#     cgw/hl/hl.json              위키 API 묶음(토벌수첩 문서) — [[이름]] X n || [[지역]] - [[소지역]] {{coords|x, y}}
#   (받은 자료는 믿지 않는 자료 → JSON/글자로만 읽음)
#
# 규칙
#   · 이미 있는 자리(z.m)는 건드리지 않음. 그 마물이 그 지역에 자리가 하나도 없을 때만 채움.
#   · 마물이 사는 지역 목록(idx.json z)에 있는 지역의 자리만 받음(이름이 같은 다른 마물 · 다른 지역 자료 거름).
#   · 위키 자료는 영어 이름 + 지역 이름이 둘 다 맞을 때만 받음.
#   · 2.5 지도칸 안의 점끼리 한 자리로 묶음. 서로 다른 자료 2곳 이상이 같은 자리를 가리키면 확인된 자리,
#     한 곳뿐이면 z.m 줄 끝(7번째 칸)에 표시: 1 = 자료 한 곳(소수 좌표) · 2 = 위키 글 한 곳뿐(정수 좌표, 1~2칸 어긋날 수 있음).
#   · 소수 좌표 자료가 있는 (마물, 지역)에서는 위키 글에만 있는 자리를 넣지 않음.
#   · 좌표 우선순위: 소수 좌표(tc · gt) 평균 > 위키 정수 좌표 평균. 0.1 단위로 반올림.
#   · 채운 지역은 z.o(자리 없는 마물 목록)에서 뺌.
#   · 토벌수첩(hunt.json): 대상 레벨이 0 이면 마물 레벨로 채움 · 소지역이 따로 지도가 있는 곳(던전 등)이고
#     그곳에 자리가 생겼으면 [그 지역, 0] 을 나오는 곳에 덧붙임.
#   · 자료 이름 · 사이트 이름은 데이터 파일에 남기지 않음.
import json, glob, os, re, sys, math, statistics

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'mob')
args = sys.argv[1:]
if not args: print(__doc__ if False else 'usage: python3 -I tools/mob-loc-fill.py <src dir> [--write] [--report file]'); sys.exit(1)
SRC = args[0]; WRITE = '--write' in args
REPORT = args[args.index('--report') + 1] if '--report' in args else None

def rj(p):
    with open(p, encoding='utf-8') as f: return json.load(f)

# ---------- 사이트 자료 ----------
idx = rj(os.path.join(ROOT, 'idx.json')); ids = []; s = 0
for d in idx['i']: s += d; ids.append(s)
ZI = idx['ZI']
KO = dict(zip(ids, idx['k'].split('|')))
LV = dict(zip(ids, idx['l'].split('|')))
EN = dict(zip(ids, rj(os.path.join(ROOT, 'idx-en.json'))['e'].split('|')))
MZ = {i: [ZI[int(t, 36)] for t in z.split('.') if t] for i, z in zip(ids, idx['z'].split('|'))}
ZONES = {z['id']: z for z in rj(os.path.join(ROOT, 'zones.json'))['Z']}
ZF = {}
for f in glob.glob(os.path.join(ROOT, 'z', '*.json')):
    z = rj(f); ZF[z['id']] = z
HAVE = {}  # (mob, zone) → [(x, y)]
for zid, z in ZF.items():
    for m in z['m']: HAVE.setdefault((m[0], zid), []).append((m[1], m[2]))
HUNT = rj(os.path.join(ROOT, 'hunt.json'))

def norm(n):
    n = (n or '').lower().replace('\u2019', "'").replace('’', "'").strip()
    n = re.sub(r'^the\s+', '', n)
    return re.sub(r'\s+', ' ', n)
ZEN = {}
for zid, z in ZONES.items(): ZEN.setdefault(norm(z['en']), []).append(zid)
BYEN = {}
for i in ids:
    if EN.get(i): BYEN.setdefault(norm(EN[i]), []).append(i)
lvnums = lambda s: [int(x) for x in re.findall(r'\d+', str(s or ''))]

# ---------- 받은 자료 → 후보 점 ----------
C = {}  # (mob, zone) → [(x, y, lv, src)]
# Map 시트(번호 → 'f1d5/01' 같은 지도 이름): 자료 점의 지도가 그 지역 지도와 같을 때만 받음(던전 층 · 다른 지도 거름)
MAPID = {}
p = os.path.join(SRC, 'xa', 'map.json')
if os.path.exists(p):
    for r in rj(p): MAPID[r['row_id']] = r['fields'].get('Id', '')
DROP = {}
LOST = set()  # 다른 지도(던전 다른 층 등)에만 점이 있어 못 넣은 (마물, 지역)
def add(mid, zid, x, y, lv, src, mp=None):
    try: x = float(x); y = float(y)
    except (TypeError, ValueError): return
    if not (1 <= x <= 44 and 1 <= y <= 44): return
    if zid not in MZ.get(mid, []): return
    z = ZONES.get(zid) or {}
    if mp is not None and MAPID and MAPID.get(mp) != z.get('map'): DROP['other map'] = DROP.get('other map', 0) + 1; LOST.add((mid, zid)); return
    c = round(41 / ((z.get('sf') or 100) / 100) / 2 + 1, 1)
    if src in ('tc', 'tco') and round(x, 1) == c and round(y, 1) == c: DROP['map centre'] = DROP.get('map centre', 0) + 1; return
    k = (mid, zid, round(x, 1), round(y, 1), 'tc' if src == 'tco' else src)
    if k in SEEN: return
    SEEN.add(k)
    C.setdefault((mid, zid), []).append((x, y, lv, src))
SEEN = set()

stat = {}
p = os.path.join(SRC, 'tc', 'monsters.json')
if os.path.exists(p):
    n = 0
    for k, v in rj(p).items():
        if not str(k).isdigit(): continue
        for q in (v.get('positions') or []):
            if isinstance(q, dict): add(int(k), q.get('zoneid'), q.get('x'), q.get('y'), q.get('level'), 'tc', q.get('map')); n += 1
    stat['tc'] = n
# 같은 자료의 옛 판(tcold/m_<판>.json) — 지금 판에서 빠진 마물이 옛 판에는 있는 경우가 많음
n = 0
for f in glob.glob(os.path.join(SRC, 'tcold', 'm_*.json')):
    try: D = rj(f)
    except Exception: continue
    for k, v in D.items():
        if not str(k).isdigit() or not isinstance(v, dict): continue
        for q in (v.get('positions') or []):
            if isinstance(q, dict): add(int(k), q.get('zoneid'), q.get('x'), q.get('y'), q.get('level') or None, 'tco', q.get('map')); n += 1
stat['tco'] = n
n = 0
for f in glob.glob(os.path.join(SRC, 'gt', 'doc', '*.json')):
    try: m = rj(f)['mob']
    except Exception: continue
    c = m.get('coords')
    if not isinstance(c, list) or len(c) < 2: continue
    mid = int(m['id']) % 10 ** 10; l = lvnums(m.get('lvl'))
    add(mid, m.get('zoneid'), c[0], c[1], max(l) if l else None, 'gt'); n += 1
stat['gt'] = n

# 위키 마물 문서
def pages(d):
    q = d.get('query', {}); red = {}
    for r in (q.get('redirects') or []) + (q.get('normalized') or []): red.setdefault(r['to'], []).append(r['from'])
    for pg in (q.get('pages') or {}).values():
        if 'revisions' not in pg: continue
        t = pg['title']; txt = pg['revisions'][0]['slots']['main']['*']
        names = {t} | set(red.get(t, []))
        for a in list(names): names |= set(red.get(a, []))
        yield t, names, txt
LOCRE = re.compile(r'\{\{\s*NPC location info\s*\|([^|{}]*)\|([^|{}]*)\|?([^|{}]*)\}\}', re.I)
n = 0
for f in sorted(glob.glob(os.path.join(SRC, 'cgw', 'pages*', '*.json'))):
    for t, names, txt in pages(rj(f)):
        mids = set()
        for nm in names: mids |= set(BYEN.get(norm(re.sub(r'\s*\(.*\)$', '', nm)), []))
        if not mids: continue
        locs = [(a.strip(), b.strip(), c.strip()) for a, b, c in LOCRE.findall(txt)]
        if not locs:
            ib = re.search(r'\|\s*location\s*=\s*([^\n|]*)\n.*?\|\s*coordinates\s*=\s*([^\n|]*)', txt, re.S)
            if ib: locs = [(ib.group(1).strip(), ib.group(2).strip(), '')]
        for zn, co, lv in locs:
            zn = re.sub(r'\[\[|\]\]', '', zn).split('|')[-1]
            xy = re.findall(r'\d+(?:\.\d+)?', co)
            if len(xy) < 2: continue
            for zid in ZEN.get(norm(zn), []):
                l = lvnums(lv)
                for mid in mids:
                    # 같은 이름 여러 마물: 레벨이 맞는 쪽만 (레벨 기록이 있을 때)
                    ml = lvnums(LV.get(mid))
                    if l and ml and not (min(ml) - 2 <= max(l) <= max(ml) + 2): continue
                    add(mid, zid, xy[0], xy[1], max(l) if l else None, 'cgw'); n += 1
stat['cgw'] = n

# 위키 토벌수첩 문서
HLRE = re.compile(r"\[\[([^\]|]+)(?:\|[^\]]*)?\]\]\s*X\s*\d+\s*\|\|\s*\[\[([^\]|]+)\]\][^|{]*?\{\{coords\|\s*([\d.]+)\s*,\s*([\d.]+)\s*\}\}")
n = 0
p = os.path.join(SRC, 'cgw', 'hl', 'hl.json')
if os.path.exists(p):
    for t, names, txt in pages(rj(p)):
        for row in txt.split('\n|-'):
            for nm, zn, x, y in HLRE.findall(row):
                for zid in ZEN.get(norm(zn), []):
                    for mid in BYEN.get(norm(nm), []): add(mid, zid, x, y, None, 'hl'); n += 1
stat['hl'] = n
FAM = {'tc': 'a', 'tco': 'a', 'gt': 'b', 'cgw': 'c', 'hl': 'c'}

# ---------- 정확도: 이미 자리가 있는 마물(순위 마물 제외)에서 자료마다 가장 가까운 점 ↔ 기존 점 거리 ----------
FL = dict(zip(ids, idx['f']))
acc = {}
for (mid, zid), P in C.items():
    H = HAVE.get((mid, zid))
    if not H or FL[mid] & 28: continue
    for src in {q[3] for q in P}:
        acc.setdefault(src, []).append(min((math.hypot(x - a, y - b), x - a, y - b) for x, y, _, s2 in P if s2 == src for a, b in H))
ACC = {}
for k, v in acc.items():
    d = sorted(e[0] for e in v)
    ACC[k] = {'pairs': len(d), 'mean': round(statistics.mean(d), 2), 'median': round(statistics.median(d), 2), 'p90': round(d[int(len(d) * .9)], 2),
              'bias_x': round(statistics.mean(e[1] for e in v), 2), 'bias_y': round(statistics.mean(e[2] for e in v), 2),
              'mean_within3': round(statistics.mean([e for e in d if e <= 3] or [0]), 2)}

# ---------- 묶기 · 채우기 ----------
def clusters(P, r=2.5):
    G = []
    for pt in P:
        hit = [g for g in G if any(math.hypot(pt[0] - q[0], pt[1] - q[1]) <= r for q in g)]
        ng = [pt]
        for g in hit: ng += g; G.remove(g)
        G.append(ng)
    return G
def lvstr(L, mid):
    L = [int(v) for v in L if v]
    if not L: return ''
    return str(L[0]) if min(L) == max(L) else '%d-%d' % (min(L), max(L))

ADD = {}  # zone → [rows]
rep = {'two': [], 'one': []}
for (mid, zid), P in sorted(C.items()):
    if (mid, zid) in HAVE: continue
    if not ZONES.get(zid, {}).get('map'): continue
    G = clusters(P)
    # 소수 좌표 자료가 있는 (마물, 지역)이면 위키 글에만 있는 자리는 뺌(정수 좌표라 덜 정확)
    if any(FAM[q[3]] in 'ab' for g in G for q in g): G = [g for g in G if any(FAM[q[3]] in 'ab' for q in g)]
    for g in G:
        fam = {FAM[q[3]] for q in g}
        fine = [q for q in g if q[3] in ('tc', 'tco', 'gt')]
        base = fine or g
        x = round(sum(q[0] for q in base) / len(base), 1); y = round(sum(q[1] for q in base) / len(base), 1)
        cnt = len([q for q in g if q[3] == 'tc']) or len(g)
        lv = lvstr([q[2] for q in g], mid)
        if not lv and len(MZ.get(mid, [])) == 1: lv = LV.get(mid, '')
        row = [mid, int(x) if x == int(x) else x, int(y) if y == int(y) else y, lv, cnt, 0]
        if len(fam) < 2: row.append(2 if fam == {'c'} else 1)
        ADD.setdefault(zid, []).append(row)
        rep['two' if len(fam) >= 2 else 'one'].append([mid, zid, row[1], row[2], ''.join(sorted(fam))])

# ---------- 결과 세기 ----------
def counts(extra):
    got = set(m for (m, z) in HAVE) | set(r[0] for rows in extra.values() for r in rows)
    pin = lambda mid, zid: (mid, zid) in HAVE or any(r[0] == mid for r in extra.get(zid, []))
    nol = [i for i in ids if i not in got]
    tot = miss = 0; mu = set()
    for b in HUNT['B']:
        for cells in b[4].values():
            for c in cells:
                for t in c[1]:
                    tot += 1
                    L = [l[0] for l in t[4] if l[0]] + [l[1] for l in t[4] if l[1] in ZONES]
                    if not any(pin(t[0], z) for z in L): miss += 1; mu.add(t[0])
    return len(nol), tot, miss, len(mu), nol, mu
b4 = counts({}); af = counts(ADD)
print('sources', stat, 'dropped', DROP)
print('accuracy vs existing points (map units)', ACC)
print('before: mobs without point %d/%d · hunt targets without pin %d/%d (unique %d)' % (b4[0], len(ids), b4[2], b4[1], b4[3]))
print('after : mobs without point %d/%d · hunt targets without pin %d/%d (unique %d)' % (af[0], len(ids), af[2], af[1], af[3]))
print('new rows', sum(len(v) for v in ADD.values()), 'confirmed(2+ sources)', len(rep['two']), 'single source', len(rep['one']),
      'mobs newly located', b4[0] - af[0], 'zones touched', len(ADD))

if REPORT:
    with open(REPORT, 'w', encoding='utf-8') as f:
        json.dump({'acc': ACC, 'stat': stat, 'before': b4[:4], 'after': af[:4], 'one': rep['one'], 'two': rep['two'],
                   'still_missing_hunt': sorted(af[5]), 'still_missing': af[4],
                   'other_map_only': sorted({m for (m, z) in LOST if m in set(af[4])})}, f, ensure_ascii=False)

if WRITE:
    for zid, rows in ADD.items():
        z = ZF[zid]; have = {(r[0], r[1], r[2]) for r in z['m']}
        rows = [r for r in rows if (r[0], r[1], r[2]) not in have]
        z['m'] = sorted(z['m'] + rows, key=lambda r: r[0])
        newm = {r[0] for r in rows}
        z['o'] = [o for o in z['o'] if o[0] not in newm]
        with open(os.path.join(ROOT, 'z', '%d.json' % zid), 'w', encoding='utf-8') as f:
            f.write(json.dumps(z, ensure_ascii=False, separators=(',', ':')))
    # 토벌수첩
    pin = lambda mid, zid: (mid, zid) in HAVE or any(r[0] == mid for r in ADD.get(zid, []))
    ch = 0
    for b in HUNT['B']:
        for cells in b[4].values():
            for c in cells:
                for t in c[1]:
                    if not t[5]:
                        # 레벨: 그 대상이 나오는 지역의 자리 레벨 → 없으면 한 지역에만 사는 마물의 레벨
                        zs = {l[0] for l in t[4]} | {l[1] for l in t[4] if l[1] in ZONES}
                        L = [n for z in zs for r in ZF.get(z, {}).get('m', []) if r[0] == t[0] for n in lvnums(r[3])]
                        v = (str(L[0]) if min(L) == max(L) else '%d-%d' % (min(L), max(L))) if L else (LV.get(t[0], '') if len(MZ.get(t[0], [])) == 1 else '')
                        if not v:  # 자리 없는 마물: 지역 파일의 o(레벨) 에서
                            L = [n for z in zs for o in ZF.get(z, {}).get('o', []) if o[0] == t[0] for n in lvnums(o[1])]
                            if L: v = str(L[0]) if min(L) == max(L) else '%d-%d' % (min(L), max(L))
                        if v: t[5] = v; ch += 1
                    zs = {l[0] for l in t[4]}
                    for l in list(t[4]):
                        a = l[1]
                        if a in ZONES and ZONES[a].get('map') and a not in zs and pin(t[0], a):
                            t[4].append([a, 0]); zs.add(a); ch += 1
    with open(os.path.join(ROOT, 'hunt.json'), 'w', encoding='utf-8') as f:
        f.write(json.dumps(HUNT, ensure_ascii=False, separators=(',', ':')))
    print('written zones', len(ADD), 'hunt changes', ch)
