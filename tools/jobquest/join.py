#!/usr/bin/env python3
"""채집·제작 퀘스트 탭 자료: jobquest.json(build.py 결과) + 사이트 자료(제작 · 채집 · 상점)를 아이템 번호로 이어 data/quest/dol.json 하나로
사용: python3 -I tools/jobquest/join.py <build.py 결과 jobquest.json> <사이트 data 폴더>
  I[번호] = {t 이름, ic 아이콘, mk 장터 거래됨, cr 크리스탈, s 상점값, v [[파는 사람, 지역, x, y, 갈 수 있는 레벨]…] (최대 4곳 · 가까운 도시부터),
             at 캐는 곳, fa 낚는 곳, r 레시피, ing 재료, cx 직업별 크리스탈, S 중간 재료 레시피, gv 재료를 받음, qo 퀘스트 받은 뒤에만}
  값(시세)은 넣지 않음 — 화면에서 그때 받음
"""
import json, os, sys
SRC, D = sys.argv[1:3]
rj = lambda p: json.load(open(os.path.join(D, p), encoding='utf-8'))
d = json.load(open(SRC, encoding='utf-8')); CI = rj('craft/items.json'); W = rj('craft/where.json'); V = CI['V']
MK = set(); a = 0
for x in rj('../market-icons.json')[0]: a += x; MK.add(a)
CITY = ['림사 로민사 하층 갑판', '림사 로민사 상층 갑판', '그리다니아 신시가지', '그리다니아 구시가지', '울다하 날 회랑', '울다하 달 회랑']
# 그 지역에 처음 갈 수 있는 메인 퀘스트 레벨 (이보다 낮은 레벨 퀘스트에는 그 상점을 안 보여 줌) · 적지 않은 신생 지역 = 1
LV = {'이슈가르드 상층': 50, '이슈가르드 하층': 50, '커르다스 서부고지': 50, '아발라시아 구름바다': 50, '고지 드라바니아': 52, '드라바니아 구름바다': 54, '저지 드라바니아': 57, '이딜샤이어': 58, '아지스 라': 59,
      '랄거의 손길': 60, '기라바니아 변방지대': 60, '쿠가네': 61, '시로가네': 61, '홍옥해': 61, '얀샤': 64, '아짐 대초원': 65, '크리스타리움': 70, '율모어': 70, '아므 아랭': 71, '일 메그': 72,
      '올드 샬레이안': 80, '라자한': 80, '지고천 거리': 50, '툴라이욜라': 90, '행성 파엔나': 90, '행성 오이지스': 90}
KIND = {'u': '미지', 'l': '전설', 'e': '환상', 'h': '숨은 채집물'}
O = {}
def shops(L):
    out, seen = [], set()
    for n, z, x, y in L:
        if '족 만물상' in n or z in seen: continue
        seen.add(z); out.append([n, z, round(float(x), 1), round(float(y), 1), LV.get(z, 1)])
    return sorted(out, key=lambda p: (p[4], CITY.index(p[1]) if p[1] in CITY else 9))[:4]
def put(i):
    s = str(i)
    if s in O: return
    x = CI['I'].get(s); q = d['I'].get(s, {}); o = O[s] = {'t': x[0] if x else q['t'], 'ic': x[1] if x else q['ic']}
    if x and len(x) > 7 and x[7]: o['cr'] = 1
    if i in MK: o['mk'] = 1
    L, pr = [], 0
    if s in V['I'] and x and len(x) > 2 and x[2]:
        pr = x[2]; L += [(V['N'][p[0]], V['Z'][p[1]], p[2], p[3]) for p in (V['P'][k] for k in V['I'][s][1:]) if len(p) > 3]
    if q.get('v'): pr = pr or q['s']; L += [(p[0], d['Z'][p[1]][0], p[2], p[3]) for p in q['v']]
    L = shops(L)
    if L and pr: o['s'] = pr; o['v'] = L
    if q.get('at'): o['at'] = [[p[0], p[2], p[3], p[4], p[5], p[6], p[7]] for p in q['at'][:4]]
    elif s in W['W']:
        w = W['W'][s]; j = x[3] if len(x) > 3 else 0
        o['at'] = [[j if j in (16, 17) else 16, W['Z'][str(p[0])][0], p[1], p[2], '', KIND.get(w[0], ''), p[3]] for p in w[1][:1]]
    if q.get('fa'): o['fa'] = [p[2:9] for p in q['fa'][:2]]
    elif s in W['F']: o['fa'] = [[W['Z'][str(p[0])][0], p[1], p[2], p[4], [p[5]], None, None] for p in W['F'][s][:1]]
    for k in ('cx', 'r', 'ing', 'gv', 'qo'):
        if q.get(k): o[k] = q[k]
    if s in CI['S'] and not o.get('cr'):
        S = o['S'] = CI['S'][s]
        for k in range(4, len(S), 2): put(S[k])
for s, q in d['I'].items():
    put(int(s))
    for k in range(0, len(q.get('ing', [])), 2): put(q['ing'][k])
    for c in (q.get('cx') or {}).values():
        for k in range(0, len(c), 2): put(c[k])
for q in d['Q']:
    for n in q.get('need', []):
        for m in n.get('m') or []:
            if m: put(m)
P = os.path.join(D, 'quest/dol.json'); json.dump({'v': 1, 'G': d['G'], 'Z': [z[0] for z in d['Z']], 'Q': d['Q'], 'D': d['D'], 'I': O}, open(P, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('물건', len(O), '· 파일', os.path.getsize(P), '· 상점 있음', sum('v' in o for o in O.values()), '· 구할 길 없음', [o['t'] for o in O.values() if not any(k in o for k in ('v', 'mk', 'at', 'fa', 'r', 'S', 'cr', 'gv'))][:20])
print('레벨 표에 없는 지역', sorted({p[1] for o in O.values() for p in o.get('v', []) if p[1] not in LV and p[1] not in CITY}))
