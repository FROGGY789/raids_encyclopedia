#!/usr/bin/env python3
"""에우레카 「부르는 몹」이 모여 있는 자리: python3 -I tools/eu-trig-area.py <비공개 기록 폴더>
 로컬 전투 기록에서 몹 이름 · 체력 · 처음 보인 자리만 읽어 data/field/eureka.json 의 trig.ar = [[x, y, 반지름], …] 로 넣음.
 사람 이름 · 시각 · 기록 이름은 읽지도 남기지도 않음. 몹 레벨은 체력으로 가림(같은 이름 다른 레벨은 안 셈)."""
import json, glob, math, sys, collections
OUT = 'data/field/eureka.json'; d = json.load(open(OUT, encoding='utf8'))
SEEN = collections.defaultdict(list)
for p in glob.glob(sys.argv[1] + '/fights/*/act-*.json'):
    try: o = json.load(open(p, encoding='utf8'))
    except Exception: continue
    zn = str(o.get('zone', {}).get('name'))
    if '에우레카' not in zn: continue
    for e in o.get('enemies', []):
        q = (o.get('pos') or {}).get(e.get('id'))
        if q: SEEN[(next((z['ko'] for z in d['zones'] if z['ko'].split(':')[1].split()[0] in zn), ''), e.get('name'))].append((e.get('max'), q[0][1], q[0][2]))
# 레벨 → 체력 (한 레벨만 있는 몹에서 배움)
def clusters(L):
    G = []
    for pt in L:
        hit = [g for g in G if any(math.dist(pt, q) <= 1.6 for q in g)]
        n = [pt] + [q for g in hit for q in g]; G = [g for g in G if g not in hit] + [n]
    return G
for z in d['zones']:
    sf = z['sf'] / 100; f = lambda v, o: (v + o) * sf / 50 / sf + 41 / sf / 2 + 1
    HP = {}
    for n in z['nms']:
        t = n.get('trig') or {}; L = SEEN.get((z['ko'], t.get('ko')), [])
        c = collections.Counter(h for h, *_ in L)
        if len(c) == 1: HP.setdefault(int(t['lv']), next(iter(c)))
    for n in z['nms']:
        t = n.get('trig') or {}; L = SEEN.get((z['ko'], t.get('ko')), [])
        if not L: continue
        lv = int(t['lv']); lo = max([HP[k] for k in HP if k < lv] or [0]); hi = min([HP[k] for k in HP if k > lv] or [1e12]); want = HP.get(lv)
        P = [(f(x, z['ox']), f(y, z['oy'])) for h, x, y in L if (h == want if want else lo < h < hi)]
        A = []
        for g in clusters(P):
            xs = [a for a, _ in g]; ys = [b for _, b in g]; cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
            A.append([round(cx, 1), round(cy, 1), round(max(.8, max(math.dist((cx, cy), q) for q in g) + .3), 1)])
        base = t.setdefault('at0', [t['x'], t['y']]) # 처음 자료의 좌표
        A.sort(key=lambda a: math.dist(a[:2], (n['x'], n['y'])))
        if not any(math.dist(a[:2], base) <= a[2] + 1.2 for a in A): A.insert(0, [base[0], base[1], 1.2])
        t['ar'] = A; t['x'], t['y'] = A[0][0], A[0][1]
        print(z['ko'], n['ko'], t['ko'], '본 수', len(P), '처음 좌표', base, '→', A)
json.dump(d, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print('저장')
