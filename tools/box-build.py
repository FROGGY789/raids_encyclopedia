#!/usr/bin/env python3
"""상자 확률 자료 만들기 → data/field/boxes.json
  python3 -I tools/box-build.py <집계 폴더> <게임 데이터(한국) 폴더>
  집계 폴더: FieldOpLockboxes · EurekaBunnies · OccultTreasuresV2 .json (여러 사람이 상자를 깐 기록을 모은 공개 집계 · 글로벌 서버 · 게임이 공개한 확률 아님)
  게임 데이터: Item · ItemUICategory · ItemAction .csv — 이름 · 아이콘 · 종류는 번호로 맞춤
  결과: { v, it: { 번호: [이름, 아이콘, 종류 순번, 장터 거래 0/1] }, k: [종류], b: { eu|bz|cr: [{ g, k, n, s, c, ic, T, L: [[번호, 나온 횟수, 최소, 최대]] }] } }
"""
import csv, json, os, sys
csv.field_size_limit(10**9)
R, G = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'field', 'boxes.json')
def table(f):
    r = list(csv.reader(open(os.path.join(G, f + '.csv'), encoding='utf-8-sig')))
    h = next(i for i, x in enumerate(r) if x and x[0] == '#'); C = {c: i for i, c in enumerate(r[h]) if c}
    return C, {x[0]: x for x in r[h + 1:] if x and x[0].isdigit()}
I, IT = table('Item'); U, UC = table('ItemUICategory'); A, AC = table('ItemAction')
at = A.get('Type', A.get('Action')) 
ACT = {'853': '꼬마 친구', '1322': '탈것', '1013': '초코보 갑주', '25183': '악보', '20086': '패션 소품', '2633': '감정 표현 · 머리 모양', '3357': '카드'}
def kind(i):
    x = IT[str(i)]; n = x[I['Name']]; u = UC.get(x[I['ItemUICategory']]); u = u[U['Name']] if u else ''
    a = AC.get(x[I['ItemAction']]); t = ACT.get(a[at]) if a else None
    if t: return t
    if '악보' in n: return '악보'
    if x[I['EquipSlotCategory']] != '0': return '장비'
    if '마테리아' in u: return '마테리아'
    if '스타일카탈로그' in n: return '패션 소품'
    if any(k in u for k in ('가구', '소품', '건축재', '조경')): return '가구'
    if '약품' in u or '요리' in u: return '약 · 음식'
    if '염료' in u: return '염료'
    if any(k in n for k in ('프리즘', '폭죽', '벚꽃')): return '폭죽 · 프리즘'
    if '샤드' in n: return '샤드'
    return '재료 · 그 밖에'
KN, it = [], {}
def item(i):
    if i not in it:
        x = IT[str(i)]; k = kind(i)
        if k not in KN: KN.append(k)
        assert x[I['Name']], i
        it[i] = [x[I['Name']], int(x[I['Icon']]), KN.index(k), 1 if x[I['ItemSearchCategory']] != '0' else 0]
def merge(v):
    T, L = 0, {}
    for p in v['Patches'].values():
        T += p['Total']
        for a in p['Items']:
            q = L.setdefault(a['Id'], [0, a['Min'], a['Max']]); q[0] += a['Amount']; q[1] = min(q[1], a['Min']); q[2] = max(q[2], a['Max'])
    L = {i: q for i, q in L.items() if q[0] >= 5}  # 다섯 번도 안 나온 것은 잘못 적힌 기록일 수 있어 뺌
    for i in L: item(i)
    return T, [[i, *q] for i, q in sorted(L.items(), key=lambda z: z[1][0])]
def load(f): return json.load(open(os.path.join(R, f + '.json')))
B = {'eu': [], 'bz': [], 'cr': []}
for z in load('FieldOpLockboxes'):
    d = {732: 'eu', 763: 'eu', 795: 'eu', 827: 'eu', 920: 'bz'}.get(z['TerritoryId'])
    if not d: continue
    for v in z['Variants']:
        n = IT[str(v['Id'])][I['Name']]; T, L = merge(v)
        B[d].append(dict(g='잠긴 상자', k='l%d' % v['Id'], n=n, s=n.replace(' 잠긴 상자', ''), ic=int(IT[str(v['Id'])][I['Icon']]), T=T, L=L))
MT = {'Bronze': ('동색', 'b'), 'Silver': ('은색', 's'), 'Gold': ('금색', 'g')}
ZN = {763: '파고스', 795: '피로스', 827: '히다토스', 1252: '남부', 1346: '북부'}
for z in load('EurekaBunnies'):
    for v in sorted(z['Variants'], key=lambda v: 'GSB'.index(v['Name'][0])):
        m, c = MT[v['Name']]; T, L = merge(v); s = f"{ZN[z['TerritoryId']]} {m}"
        B['eu'].append(dict(g='행운토끼 상자', k=f"r{z['TerritoryId']}{c}", n=f"{ZN[z['TerritoryId']]} 행운토끼 {m} 상자", s=s, c=c, T=T, L=L))
for g, key in (('보물상자', 'Treasure'), ('마법 항아리 상자', 'Pot'), ('재물당근 토끼 상자', 'Bunny')):
    for z in load('OccultTreasuresV2'):
        for v in sorted([v for v in z['Variants'] if v['Name'].startswith(key)], key=lambda v: 'GSB'.index(v['Name'].split()[1][0])):
            m, c = MT[v['Name'].split()[1]]; T, L = merge(v); s = f"{ZN[z['TerritoryId']]} {m}"
            B['cr'].append(dict(g=g, k=f"{key[0].lower()}{z['TerritoryId']}{c}", n=f"{ZN[z['TerritoryId']]} {m} 보물상자" if key == 'Treasure' else f"{ZN[z['TerritoryId']]} {g.replace(' 상자', '')} {m} 상자", s=s, c=c, T=T, L=L))
json.dump(dict(v=1, k=KN, it=it, b=B), open(OUT, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(os.path.getsize(OUT) // 1024, 'KB', len(it), '템', KN)
for d in B:
    for b in B[d]: print(d, b['k'], b['n'], b['T'], len(b['L']), [(it[x[0]][0], round(100 * x[1] / b['T'], 2)) for x in b['L'][:3]])
