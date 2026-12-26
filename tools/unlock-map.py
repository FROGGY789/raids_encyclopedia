#!/usr/bin/env python3
"""콘텐츠 해금 「가는 길」 지도 자료 → data/unlock/maps.json
 python3 -I tools/unlock-map.py <한국 서버 csv 폴더(Quest · Level · Map)>      (unlock.json 을 다시 만들면 이것도 다시)
 Z [[지도, 배율, [[에테라이트, x, y] …]] …] · Q {퀘스트: Z 칸}   에테라이트는 data/wiki/ix.json 의 것 (도시 안 작은 에테라이트는 네 번째 칸에 타는 곳)"""
import csv, json, os, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); D = sys.argv[1]
S = lambda n: list(csv.reader(open(os.path.join(D, n + '.csv'), encoding='utf-8-sig')))
q, lv, mp = S('Quest'), {r[0]: r for r in S('Level')[3:]}, S('Map'); H = q[1]; loc = next(i for i, c in enumerate(H) if c.replace(' ', '') in ('Issuer{Location}', 'IssuerLocation'))
M = {r[0]: r for r in mp[3:]}; mi, ms = mp[1].index('Id'), mp[1].index('SizeFactor'); Qr = {r[0]: r for r in q[3:]}
U = json.load(open(R + '/data/unlock/unlock.json')); W = {}; BN = {}
for v in json.load(open(R + '/data/wiki/ix.json'))['Z'].values(): W[v[1]] = v[3]; BN.setdefault(v[0], v[1:3])
Z, zi, out, miss = [], {}, {}, []
for k, e in U['Q'].items():
    if e[4] < 0 or not e[5]: continue
    m = None; r = Qr.get(k); l = r and lv.get(r[loc]); x = l and M.get(l[8])
    if x: m = (x[mi], int(x[ms] or 100))
    elif U['P'][e[4]] in BN: m = tuple(BN[U['P'][e[4]]])
    if not m or not m[0]: miss.append((k, e[0], U['P'][e[4]])); continue
    if m not in zi: zi[m] = len(Z); Z.append([m[0], m[1], W.get(m[0], [])])
    out[k] = zi[m]
json.dump({'Z': Z, 'Q': out}, open(R + '/data/unlock/maps.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('퀘스트', len(out), '지도', len(Z), '에테라이트 없는 지도', sum(not z[2] for z in Z), '빠짐', miss[:10], os.path.getsize(R + '/data/unlock/maps.json'))
