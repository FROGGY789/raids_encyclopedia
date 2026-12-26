#!/usr/bin/env python3
"""상용구 사전 자료 → data/etc/phr.json (고른 것 · 조합) · data/etc/phr-all.json (전체 상용구 이름 · 찾을 때만 받음) · assets/phr/<아이콘 번호>.webp
 python3 -I tools/phrase-build.py <한국 서버 csv 폴더>      없는 표는 그 폴더에 내려받음 (Ra-Workspace/ffxiv-datamining-ko csv/<표>.csv)
 고른 목록은 tools/data/phrase-pick.json { G: [[묶음, 그림글자, [상용구…]]], C: [[[상용구…], 한마디]] } — 게임 자료에 없는 말이 하나라도 있으면 멈춤
 phr.json  { n 전체 수, G: [[묶음, 그림글자, [[글, 게임 안 묶음, 설명, 아이콘 번호, 열쇠]…]]], C: [[[글…], 한마디]], T: 문장으로 끝낼 때 쓰는 상용구 [글…] }
 phr-all.json { G: [[게임 안 묶음, [글…]]] }
"""
import csv, json, os, re, sys, io, urllib.request
from concurrent.futures import ThreadPoolExecutor
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); KO = sys.argv[1]; csv.field_size_limit(10 ** 9)
def get(u, t=25): return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=t).read()
def sheet(n):
    p = os.path.join(KO, n + '.csv')
    if not os.path.exists(p): b = get('https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/' + n + '.csv'); open(p + '.part', 'wb').write(b); os.replace(p + '.part', p)
    r = list(csv.reader(open(p, encoding='utf-8-sig'))); return r[1], r[2], r[3:]
_, _, CP = sheet('Completion'); G, L = {}, []
for r in CP:
    if r[2] == '0' and r[4].strip('【】'): G[int(r[1])] = (r[4].strip('【】'), r[3])
for r in CP:
    if r[2] != '0' and r[4] and int(r[1]) in G: L.append((G[int(r[1])][0], r[4], 'c' + r[0]))
for g, (n, lk) in G.items():
    m = re.match(r'(\w+)(?:\[(.*)\])?$', lk or '', re.S)
    if not m: continue
    s, a = m.groups(); N, Y, T = sheet(s); rg, cols = [], []
    for p in re.sub(r'</?Value>', '', a or '').split(','):
        p = p.strip()
        if p.startswith('col-'): cols.append(int(p[4:]))
        elif re.match(r'^\d+-\d+$', p): rg.append(tuple(map(int, p.split('-'))))
        elif re.match(r'^\d+$', p) and p != '0': rg.append((int(p), int(p)))
    ci = [c + 1 for c in cols] if cols else [N.index('Name')] if 'Name' in N else [N.index('Singular')] if 'Singular' in N else [next(i for i, y in enumerate(Y) if y == 'str')]
    for r in T:
        i = int(r[0].split('.')[0]) if r[0] else -1
        if rg and not any(x <= i <= y for x, y in rg): continue
        for c in ci:
            if c < len(r) and r[c] not in ('', '0', 'True', 'False'): L.append((n, r[c], s + r[0]))
seen, A, H = set(), {}, {}; IDS = {}; n = 0
for g, t, i in L:
    t = re.sub(r'<[^>]+>', '', t).strip()
    if t: IDS.setdefault(t, []).append((g, i))
    if not t or (g, t) in seen: continue
    seen.add((g, t)); A.setdefault(g, []).append(t); H.setdefault(t, (g, i)); n += 1
if n < 6000: sys.exit('확인 실패: 상용구가 %d개뿐' % n)
IC = {}
for s in ('Action', 'Companion', 'Mount', 'Weather'):
    N, _, T = sheet(s); k = N.index('Icon'); IC[s] = {r[0]: int(r[k] or 0) for r in T}
N, _, T = sheet('Emote'); a, b = N.index('TextCommand'), N.index('Icon'); IC['TextCommand'] = {r[a]: int(r[b] or 0) for r in T if r[a] != '0'}
_, _, T = sheet('ClassJobCategory'); CC = {r[0]: r[1] for r in T}; N, _, T = sheet('Action'); cj = N.index('ClassJobCategory') + 1; AJ = {r[0]: CC.get(r[cj], '') for r in T}   # 한국 표는 뒤쪽 칸 이름이 한 칸 밀려 있음
if AJ['16158'] != '건브레이커': sys.exit('확인 실패: Action 직업 칸')
JOB = {r[1] for r in sheet('ClassJob')[2] if r[1] and r[1] != '모험가'}
def best(t):   # 같은 이름이 여럿이면 그림 · 직업이 있는 것
    def v(x):
        m = re.match(r'([A-Za-z]+)(\d+)', x[1]); ic = IC.get(m[1], {}).get(m[2], 0); return (ic > 405, bool(m[1] == 'Action' and set(AJ.get(m[2], '').split()) & JOB))
    return max(IDS[t], key=v)
P = json.load(open(R + '/tools/data/phrase-pick.json', encoding='utf8')); bad = [t for _, _, l in P['G'] for t in l if t not in H] + [t for w, _ in P['C'] for t in w if t not in H]
if bad: sys.exit('게임 자료에 없는 말: ' + ', '.join(bad))
if len(set(t for _, _, l in P['G'] for t in l)) != sum(len(l) for _, _, l in P['G']): sys.exit('두 묶음에 같은 말이 있음')
def row(t):
    g, i = best(t); m = re.match(r'([A-Za-z]+)(\d+)', i); s, d = m.groups(); ic = IC.get(s, {}).get(d, 0); j = [x for x in AJ.get(d, '').split() if x in JOB] if s == 'Action' and g == '기술' else []; j = j[-1] if j and len(j) < 3 else ''
    return [t, g, j + ' 기술' if j else '감정 표현' if s == 'TextCommand' and ic else g, ic if ic > 405 else 0, i]
O = {'n': n, 'G': [[a, b, [row(t) for t in l]] for a, b, l in P['G']], 'C': P['C'], 'I': {}}
IN = set(t for _, _, l in P['G'] for t in l); X = {}      # 조합에만 나오는 말
for w, _ in P['C']:
    for t in w:
        if t not in IN and t not in X: X[t] = row(t)
O['X'] = list(X.values()); del O['I']
D = R + '/assets/phr'; os.makedirs(D, exist_ok=True)
from PIL import Image
def pic(i):
    f = '%s/%d.webp' % (D, i)
    if os.path.exists(f): return 1
    s = '%06d' % i
    for u in ('_hr1', ''):
        try: im = Image.open(io.BytesIO(get('https://v2.xivapi.com/api/asset?format=png&path=ui/icon/%s000/%s%s.tex' % (s[:3], s, u)))).convert('RGBA'); im.save(f, 'WEBP', quality=88, method=6); return 1
        except Exception: pass
    print('그림 없음', i); return 0
I = sorted({r[3] for _, _, l in O['G'] for r in l if r[3]} | {r[3] for r in O['X'] if r[3]})
with ThreadPoolExecutor(12) as t: print('그림', sum(t.map(pic, I)), '/', len(I))
for l in [l for _, _, l in O['G']] + [O['X']]:
    for r in l:
        if r[3] and not os.path.exists('%s/%d.webp' % (D, r[3])): r[3] = 0
w = lambda f, o: open(R + '/data/etc/' + f, 'w', encoding='utf8').write(json.dumps(o, ensure_ascii=False, separators=(',', ':')))
os.makedirs(R + '/data/etc', exist_ok=True); w('phr.json', O); w('phr-all.json', {'G': [[g, l] for g, l in A.items()]})
print(n, '개 가운데', sum(len(l) for _, _, l in O['G']), '개 · 조합', len(O['C']), '· 그림 없는 말', [r[0] for _, _, l in O['G'] for r in l if not r[3]][:200])
