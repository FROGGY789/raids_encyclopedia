#!/usr/bin/env python3
"""잠수함 제작 자료 만들기 → data/sub-make.json

  python3 -I tools/sub-make-build.py <한섭 CSV 폴더> <공개 자료 폴더> <부대 제작 CSV 폴더>

  앞의 두 폴더는 tools/fc-items-build.py 와 같은 것 (Item · Recipe · SpecialShop · Level · Map … / extracts · npcs · monsters …)
  부대 제작 폴더: CompanyCraftSequence · CompanyCraftPart · CompanyCraftProcess · CompanyCraftSupplyItem · SecretRecipeBook (한섭 CSV)
  상인 자리 · 교환 재화는 fc-items-build.py 의 앞부분을 그대로 씀 (같은 규칙)

  P: [[부품 아이템, 이름, 아이콘, 급, 부위, {재료: 개수}]]
  I: {아이템: { n 이름 · i 아이콘 · j 제작 직업 [[직업 0~7, 레벨, 비전서 번호]] · y 한 번에 나오는 개수 · s [[재료, 개수]]
              g 채집 [[지역, x, y, 텔레포, 레벨, 채집터 번호, [ET 시], 분, 전승록 이름, 지역 번호]] · gj 광부|원예가
              v 상점 [길, 상인, 지역, x, y] · x 교환 [[재화, 개수, 받는 개수, 상인, 지역, x, y]] · m 마물 [[이름, 지역]] · d 잠수함 [[해역, 지점]] · u 던전 [이름] · r 정선 [아이템] · mb 장터 }}
  B: {비전서: [이름, 재화, 개수, 상인, 지역, x, y]}
"""
import csv, json, os, re, sys, collections
KO, PUB, FC = sys.argv[1:4]
HERE = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(HERE, '..', 'data')
src = open(os.path.join(HERE, 'fc-items-build.py'), encoding='utf8').read().split('# ---------- 군표 ----------')[0]
G = {'__file__': os.path.join(HERE, 'fc-items-build.py'), '__name__': 'fcib'}
sys.argv = ['fc-items-build.py', KO, PUB, '--dry']; exec(compile(src, 'fc-items-build.py', 'exec'), G)
sheet, num, iname, ITEM, IH, NPCN, NPOS, PLACE, MAP, SHOPNPC, TRADE, nrank, PUBF = (G[k] for k in ('sheet', 'num', 'iname', 'ITEM', 'IH', 'NPCN', 'NPOS', 'PLACE', 'MAP', 'SHOPNPC', 'TRADE', 'nrank', 'pub'))
EX = PUBF('extracts')
def fc(n):
    with open(os.path.join(FC, n + '.csv'), encoding='utf-8-sig') as f: r = list(csv.reader(f))
    return r[1], {num(x[0]): x for x in r[3:]}
load = lambda p: json.load(open(os.path.join(R, p), encoding='utf8'))
ij, nodes, sub, sdr = load('craft/items.json'), load('gather/nodes.json'), load('sub.json'), load('sub-drops.json')
hs, Q = fc('CompanyCraftSequence'); hp, P = fc('CompanyCraftPart'); hc, C = fc('CompanyCraftProcess'); hi, SI = fc('CompanyCraftSupplyItem'); hb, SB = fc('SecretRecipeBook')
ix = lambda h, k: [i for i, x in enumerate(h) if x.startswith(k)]
seq = {num(x[ix(hs, 'ResultItem')[0]]): x for x in Q.values()}
def need(it):
    t = collections.OrderedDict(); q = seq[it]
    for pi in ix(hs, 'CompanyCraftPart['):
        p = P.get(num(q[pi])) if num(q[pi]) else None
        for ci in (ix(hp, 'CompanyCraftProcess') if p else []):
            c = C.get(num(p[ci])) if num(p[ci]) else None
            if not c: continue
            for a, b, z in zip(ix(hc, 'SupplyItem'), ix(hc, 'SetQuantity'), ix(hc, 'SetsRequired')):
                if num(c[a]): k = num(SI[num(c[a])][1]); t[k] = t.get(k, 0) + num(c[b]) * num(c[z])
    return t
H, rows = sheet('RecipeLevelTable'); RL = {num(r[0]): num(r[H['ClassJobLevel']]) for r in rows}
H, rows = sheet('Recipe'); RC = collections.defaultdict(list)
for r in rows:
    it = num(r[H['Item{Result}']])
    if it: RC[it].append((num(r[H['CraftType']]), RL.get(num(r[H['RecipeLevelTable']]), 0), num(r[H['SecretRecipeBook']]), num(r[H['Amount{Result}']]) or 1,
        [(num(r[H[f'Item{{Ingredient}}[{k}]']]), num(r[H[f'Amount{{Ingredient}}[{k}]']])) for k in range(8) if num(r[H[f'Item{{Ingredient}}[{k}]']]) > 0 and num(r[H[f'Amount{{Ingredient}}[{k}]']]) > 0]))
place = lambda i: ([PLACE.get(MAP[NPOS[i][0]][3], ''), NPOS[i][2], NPOS[i][3]] if i in NPOS else ['', 0, 0])
def trades(it):
    out = []
    for sid, cost in TRADE.get(it, []):
        N = sorted((n for n in SHOPNPC.get(sid, ()) if n in NPCN), key=nrank)
        if len(cost) != 1 or not N: continue
        o = [iname(cost[0][0]), cost[0][1], 1, NPCN[N[0]]] + place(N[0])
        if o not in out and not any(x[0] == o[0] for x in out): out.append((nrank(N[0])[:3], cost[0][1], o))
    out.sort(key=lambda x: (x[0], x[1])); seen, r = set(), []
    for _, _, o in out:
        if o[0] not in seen: seen.add(o[0]); r.append(o)
    return r[:2]
KIND = {'btn': '원예가', 'min': '광부'}; ND = collections.defaultdict(list)
for n in nodes['nodes']:
    for k in n['items']: ND[k['id']].append(n)
MONS, MOBN = PUBF('monsters'), {}
H, rows = sheet('BNpcName') if os.path.exists(os.path.join(KO, 'BNpcName.csv')) else ({}, [])
for r in rows: MOBN[num(r[0])] = r[H['Singular']]
H, rows = sheet('ContentFinderCondition'); CFC = {num(r[0]): r[H['Name']] for r in rows if r[H['Name']]}
SD = collections.defaultdict(list); PT = {p['id']: p for p in sub['pts']}; MP = {m['id']: m['ko'] for m in sub['maps']}
for pid, L in sdr['pts'].items():
    for x in L: SD[x[0]].append((-x[1], num(pid)))
WJ = load('craft/where.json')
SUBP = {int(s['it']) for s in sub['parts']}
I, miss, B = collections.OrderedDict(), [], {}
def add(i):
    if i in I: return
    o = {'n': iname(i), 'i': num(ITEM[i][IH['Icon']])}; I[i] = o
    if i in SUBP: return  # 완성 부품을 재료로 쓰는 것은 더 풀지 않음
    if i in RC and i > 19:
        L = sorted(RC[i], key=lambda r: r[1]); o['j'] = [[r[0], r[1], r[2]] for r in L]; o['y'] = L[0][3]; o['s'] = L[0][4]
        for r in L:
            if r[2]: B.setdefault(r[2], None)
    q = (ij['I'].get(str(i)) or []) + [0] * 8; e = EX.get(str(i)) or {'sources': []}; S = {s['type']: s['data'] for s in e['sources']}
    g = []
    if i in ND:
        for n in ND[i]: g.append([PLACE.get(n['z'], '') or nodes['zones'][str(n['z'])].get('ko', ''), n['x'], n['y'], (n.get('ae') or {}).get('ko', ''), n['lv'], n['id'], n['t'], n['up'], '', n['z']]); o['gj'] = KIND.get(n['job'], '')
    w = WJ['W'].get(str(i))
    if w and not g:
        for p in w[1][:2]:
            z = WJ['Z'].get(str(p[0]))
            if z: T = WJ['T'].get(str(p[4])) if w[0] in 'ule' else None; g.append([z[0], p[1], p[2], z[3][0][0] if z[3] else '', p[3], p[4], T[0] if T else 0, T[1] if T else 0, '', p[0]])
        o['gj'] = {16: '광부', 17: '원예가'}.get(q[3], '')
    if 7 in S:
        F = {n['id']: n.get('folklore') for n in S[7]['nodes']}
        for x in g:
            if F.get(x[5]): x[8] = iname(F[x[5]])
        if not g:
            for n in S[7]['nodes'][:2]: g.append([PLACE.get(n['zoneId'], ''), round(n['x'], 1), round(n['y'], 1), '', n['level'], n['id'], n.get('spawns') or 0, n.get('duration') or 0, iname(n['folklore']) if n.get('folklore') else '', n['zoneId']])
        if not o.get('gj'): o['gj'] = '원예가' if S[7].get('type', 0) in (2, 3) else '광부'
    if g: o['g'] = g[:3]
    elif 'gj' in o: o.pop('gj')
    v = ij['V']['I'].get(str(i))
    if v and q[2]: p = ij['V']['P'][v[1]]; o['v'] = [q[2], ij['V']['N'][p[0]], ij['V']['Z'][p[1]], p[2], p[3]]
    if i > 19:
        t = trades(i)
        for d in S.get(2, []) if not t else []:  # 총사령부 군표
            if d.get('type') != 'GCShop': continue
            t = [[iname(d['trades'][0]['currencies'][0]['id']).replace('불멸대', '총사령부').replace('쌍사당', '총사령부').replace('흑와단', '총사령부'), d['trades'][0]['currencies'][0]['amount'], 1, '총사령부 군수 담당자', '', 0, 0]]; break
        if t: o['x'] = t
        if S.get(10) and 's' not in o:
            m = []
            for d in S[10]:
                n = MOBN.get(num(str(d['id']).split('.')[0]) % 10 ** 7, ''); z = PLACE.get(num(d.get('zoneid')), '')
                if n and z and [n, z] not in m: m.append([n, z])
            if m: o['m'] = m[:2]
        if S.get(6): o['u'] = [CFC[x] for x in S[6] if x in CFC][:2]
        if S.get(4) and 's' not in o: o['r'] = [iname(x) for x in S[4] if x in ITEM][:4]
        if SD.get(i): o['d'] = [[MP[PT[p]['m']], PT[p]['ko']] for _, p in sorted(SD[i])[:3]]
    for a in o.get('s', []): add(a[0])
    if i > 19 and not any(k in o for k in 'sgvxmdur'): miss.append(o['n'])
    if ITEM[i][IH['IsUntradable']].strip().lower() in ('false', '0') if 'IsUntradable' in IH else True: o['mb'] = 1
out = []
for s in sub['parts']:
    t = need(s['it']); w = s['ko'].split()
    out.append([s['it'], s['ko'], s['ic'], ' '.join(w[:-1]), w[-1], t])
    for k in t: add(k)
for k in B:
    it = num(SB[k][1]); t = trades(it); B[k] = [iname(it)] + ([t[0][0], t[0][1]] + t[0][3:] if t else ['', 0, '', '', 0, 0])
json.dump({'v': 1, 'P': out, 'I': I, 'B': B}, open(os.path.join(R, 'sub-make.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('부품', len(out), '재료', len(I), '비전서', len(B), '얻는 곳 모름', miss)
