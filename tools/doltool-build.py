#!/usr/bin/env python3
"""채집 제작 전설도구 자료 만들기 → data/quest/tool.json (quest.js 「채집 제작 전설도구」 탭이 읽음)

  python3 -I tools/doltool-build.py <받을 폴더>          만들기 (표는 없으면 받음: <폴더>/ko/*.csv 한국 서버 · <폴더>/en/*.csv 영문)
  python3 -I tools/doltool-build.py <받을 폴더> --check  만들지 않고 지금 파일을 게임 데이터와 대조 (직업 11 × 모든 단계: 번호 · 이름 · 직업 · 템렙 · 재료 이름)

지어내지 않는다
  · 도구 · 재료 이름과 아이콘 = 한국 서버 Item 표 번호 · 퀘스트 이름 = Quest 표 · NPC 자리 = Level 표 (없는 두 명은 저장소 data/wiki 자리)
  · 교환 개수: 신생 · 칠흑 455/475 · 찬란한 = SpecialShop 표에서 그대로 읽음 (HQ 만 받는지도 표의 CostType)
  · 퀘스트로 강화하는 단계(칠흑 485~ · 효월)의 개수 = 한국 서버 퀘스트 글(「… N개를 납품」)에서 읽어 아래 TURN 에 적음
  · 납품해서 부재를 받는 비율 = CollectablesShop* 표 · 연구 점수 = WKSCosmoToolDataAmount · 데이터 이름 = WKSCosmoToolName
  · 재료 제작법 · 채집 자리 = 저장소 data/wiki · data/gather (게임 데이터로 만든 것)
  · 다시 사기 = GilShopItem (퀘스트 · 업적 조건까지)
모양은 고대무기(data/quest/relic.json)와 같고, 직업마다 다른 칸만 더 있음 (quest.js 첫머리 설명)
"""
import csv, glob, json, os, re, subprocess, sys
csv.field_size_limit(10 ** 9)
ARG = [a for a in sys.argv[1:] if a[0] != '-']; CHECK = '--check' in sys.argv
if not ARG: sys.exit(__doc__)
DL = ARG[0]; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = os.path.join(ROOT, 'data/quest/tool.json')
URL = {'ko': 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/%s.csv', 'en': 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/%s.csv'}

class T:
    def __init__(s, l, n):
        f = os.path.join(DL, l, n + '.csv')
        if not os.path.exists(f) or os.path.getsize(f) < 50:
            os.makedirs(os.path.dirname(f), exist_ok=True); subprocess.check_call(['curl', '-sf', '--max-time', '120', '-o', f, URL[l] % n])
        s.h = None; s.r = {}; s.all = []
        for r in csv.reader(open(f, encoding='utf-8-sig', newline='')):
            if not r: continue
            if s.h is None:
                if r[0] == '#': s.h = r
                continue
            if not re.match(r'\d+(\.\d+)?$', r[0]): continue
            s.r[r[0]] = r; s.all.append(r)
        s.c = {}
        for i, x in enumerate(s.h): s.c.setdefault(x, i)
    def g(s, k, c):
        r = s.r.get(str(k)); return r[s.c[c]] if r else None
_S = {}
def S(l, n):
    if (l, n) not in _S: _S[l, n] = T(l, n)
    return _S[l, n]
clean = lambda t: re.sub(r'\s+', ' ', re.sub(r'<[^>]*>|[\ue000-\uf8ff\u200b-\u200f\u00ad]', '', t or '')).strip()
def ja(w, a, b):                                          # 받침에 맞는 조사 (괄호 · 따옴표는 빼고 봄)
    c = re.sub(r'[^0-9A-Za-z가-힣]+$', '', w)[-1]; return w + (a if (ord(c) - 44032) % 28 and '가' <= c <= '힣' else b)
J = lambda p: json.load(open(os.path.join(ROOT, p), encoding='utf-8'))
def must(c, m):
    if not c: sys.exit('!! ' + m)

IK, IE = S('ko', 'Item'), S('en', 'Item')
ko = lambda i: clean(IK.g(i, 'Name'))
JOBS = ['목수', '대장장이', '갑주제작사', '보석공예가', '가죽공예가', '재봉사', '연금술사', '요리사', '광부', '원예가', '어부']
C8, MIN, BTN, FSH = JOBS[:8], '광부', '원예가', '어부'
EXPK = ['CRP', 'BSM', 'ARM', 'GSM', 'LTW', 'WVR', 'ALC', 'CUL', 'MIN', 'BTN', 'FSH']
G = {**{j: 'c' for j in C8}, MIN: 'g', BTN: 'g', FSH: 'f'}  # 글 묶음: 제작 · 채집 · 낚시
CJC = S('en', 'ClassJobCategory')
def jobof(i):
    r = CJC.r[IE.g(i, 'ClassJobCategory')]; l = [JOBS[k] for k, a in enumerate(EXPK) if r[CJC.c[a]] == 'True']
    must(len(l) == 1, f'{i} 직업이 하나가 아님 {l}'); return l[0]
def tools(ids):
    o = {}
    for i in ids:
        i = int(i); must(ko(i), f'{i} 이름 없음'); must(IE.g(i, 'EquipSlotCategory') == '1', f'{i} 주 도구 아님')
        j = jobof(i); must(j not in o, f'{i} {j} 겹침'); o[j] = {'id': i, 'ko': ko(i), 'icon': int(IK.g(i, 'Icon'))}
    must(len(o) == 11, f'직업 수 {len(o)}'); return {j: o[j] for j in JOBS}
R = lambda a, n=11: range(a, a + n)

# ---------- 자리 ----------
LV, MP, PN, NK, Q, QK = S('en', 'Level'), S('en', 'Map'), S('ko', 'PlaceName'), S('ko', 'ENpcResident'), S('en', 'Quest'), S('ko', 'Quest')
AT = {}
for r in LV.all:
    if r[LV.c['Type']] == '8': AT.setdefault(r[LV.c['Object']], []).append(r)
IX = J('data/wiki/ix.json'); USED = {}
def use(m):
    n = clean(PN.g(MP.g(m, 'PlaceName'), 'Name')); z = IX['Z'].get(str(m))
    if n not in USED: USED[n] = {'map': MP.g(m, 'Id'), 'sf': int(MP.g(m, 'SizeFactor')), 'ae': [a[:3] for a in (z[3] if z else [])]}
    return n
def npc(i):
    nm = clean(NK.g(i, 'Singular')); r = (AT.get(str(i)) or [None])[0]
    if r:
        m = r[LV.c['Map']]; sf = int(MP.g(m, 'SizeFactor')) / 100
        f = lambda v, o: round(41 / sf * (((float(v) + int(o)) * sf + 1024) / 2048) + 1, 1)
        return {'npc': nm, 'place': use(m), 'x': f(r[LV.c['X']], MP.g(m, 'OffsetX')), 'y': f(r[LV.c['Z']], MP.g(m, 'OffsetY'))}
    p = [p for p in IX['P'] if p[0] == nm]; must(p, f'{nm} 자리 없음')
    return {'npc': nm, 'place': use(p[0][1]), 'x': p[0][2], 'y': p[0][3]}
def quest(i):
    r = Q.r[str(i)]; n = clean(QK.g(i, 'Name')); must(n, f'퀘스트 {i}'); return {'ko': n, 'id': int(i), **npc(r[Q.c['IssuerStart']])}
qn = lambda i: '「' + clean(QK.g(i, 'Name')) + '」'
TALAN, STAR, DENYS, SPAN, EMENY, NIMIE, ENIE, LIMB, QUIN, ZOI = [npc(i) for i in (1006972, 1006971, 1032900, 1035014, 1035012, 1032899, 1031680, 1027566, 1045069, 1045068)]
SCRIP, SCRIP_CR = npc(1013397), npc(1031501)              # 화폐 교환원: 모르도나 · 크리스타리움
RES = [npc(i) for i in (1052583, 1052629, 1052647, 1056821)]; must(all(x['npc'] == '리서칭웨이' for x in RES), '리서칭웨이')
AS = lambda n: {'npc': n['npc'], 'place': n['place'], 'x': n['x'], 'y': n['y']}

# ---------- 재료 얻는 곳 ----------
W = {}
for f in glob.glob(os.path.join(ROOT, 'data/wiki/w-*.json')): W.update(json.load(open(f, encoding='utf-8')))
FI = J('data/gather/fish.json')
nb = lambda i, n: f'{ko(i)} {n:,}개'
def rec(i, job, d=None):   # 재료 줄 (크리스탈류 빼고)
    r = [x for x in W[str(i)].get('r', []) if JOBS[x['j']] == job] or W[str(i)]['r']; r = r[0]
    return [(r['i'][k], r['i'][k + 1]) for k in range(0, len(r['i']), 2) if r['i'][k] > 19], r
def s_shop(n, cost, tip=None):
    o = {'type': 'shop', 'ko': n['npc'], 'where': n['place'], 'x': n['x'], 'y': n['y'], 'shop': {**AS(n), 'cost': [{'id': int(c), 'ko': ko(c), 'n': k} for c, k in cost]}}
    if tip: o['tip'] = tip
    return o
def s_craft(i, job, extra=''):
    m, r = rec(i, job); b = ' · ' + ja(ko(r['b']), '을', '를') + ' 배워야 만들 수 있어요' if r.get('b') else ''
    return {'type': 'craft', 'ko': job, 'where': None, 'x': None, 'y': None, 'tip': f'「{ko(i)}」 1개 재료: ' + ' + '.join(nb(a, n) for a, n in m) + b + (' · ' + extra if extra else '')}
hm = lambda h: f'{int(h):02d}:00'
def s_gather(i, pre=''):
    o = []
    for g in W[str(i)].get('g', []) if str(i) in W else []:
        if g[0] != 'g': continue
        t = [f'「{ko(i)}」'] + ([pre] if pre else [])
        if g[8]: t.append('에오르제아 시간 ' + ' · '.join(hm(h) for h in g[8]) + f'부터 {g[9] // 60}시간 동안만 나와요')
        o.append({'type': 'gather', 'ko': MIN if g[6] == 0 else BTN, 'where': use(g[1]), 'x': g[2], 'y': g[3], 'tip': ' · '.join(t)})
    must(o, f'{i} {ko(i)} 채집 자리 없음'); return o
def s_fish(i, bait=None, pre=''):
    f = [x for x in FI['fish'] if x['id'] == i][0]; s = f['s'][0]; sp = FI['spots'][str(s['s'])]; pl = FI['zones'][str(sp['z'])]['ko']
    m = [k for k, r in MP.r.items() if clean(PN.g(r[MP.c['PlaceName']], 'Name')) == pl and str(k) in IX['Z']]; must(m, pl); use(m[0])
    bt = [ko(bait)] if bait else [' → '.join(ko(b) for b in x) for x in s.get('b', [])]
    t = [f'「{ko(i)}」', f'「{sp["ko"]}」 낚시터'] + ([f'미끼 {bt[0]}'] if bt else []) + ([pre] if pre else [])
    if s.get('t'): t.append(f'에오르제아 시간 {hm(s["t"][0])}~{hm(s["t"][1])}')
    if s.get('w'): t.append('날씨 ' + ' · '.join(FI['w'][str(w)][0] for w in s['w']))
    return {'type': 'gather', 'ko': FSH, 'where': pl, 'x': sp['x'], 'y': sp['y'], 'tip': ' · '.join(t)}
CS, CI, CR, CW = S('en', 'CollectablesShop'), S('en', 'CollectablesShopItem'), S('en', 'CollectablesShopRefine'), S('en', 'CollectablesShopRewardItem')
GIVE = {}                                                 # 부재 → [(납품할 물건, [(소장 가치, 받는 개수)…])]
for r in CS.all:
    if r[CS.c['RewardType']] != '2' or r[0] == '3866629': continue   # 3866629 = 옛 「구형 …」 부재
    for j in range(11):
        g = r[CS.c[f'ShopItems[{j}]']]; k = 0
        while g != '0' and f'{g}.{k}' in CI.r:
            x = CI.r[f'{g}.{k}']; k += 1; w = CW.r.get(x[CI.c['CollectablesShopRewardScrip']]); q = CR.r.get(x[CI.c['CollectablesShopRefine']])
            if x[CI.c['Item']] == '0' or not w: continue
            GIVE.setdefault(int(w[CW.c['Item']]), []).append((int(x[CI.c['Item']]), [(int(a), int(b)) for a, b in zip(q[1:4], w[3:6]) if a != '0' and b != '0']))
def s_give(i, n):
    o = []
    for it, l in GIVE[i]:
        o.append({'type': 'shop', 'ko': f'「{ko(it)}」 납품', 'where': None, 'x': None, 'y': None, 'give': ko(it), 'max': l[-1][1], 'shop': {**AS(n), 'cost': []},
                  'tip': '1개에 받는 개수: ' + ' · '.join(f'소장 가치 {a:,} 이상 {b}개' for a, b in reversed(l))})
    return o
M = {}
def mat(i, n, src, hq=0):
    i = int(i); must(ko(i), f'재료 {i}')
    if i in M: must(M[i]['src'] == src, f'{i} {ko(i)} 얻는 곳이 두 가지로 적힘')
    M[i] = {'ko': ko(i), 'icon': int(IK.g(i, 'Icon')), 'src': src, **({'hq': 1} if hq else {})}
    return [i, n]

# ---------- SpecialShop: 도구 교환 ----------
SP = S('en', 'SpecialShop')
def swap(shop):                                           # 받는 도구 → [(내는 것, 개수, HQ)…]
    r = SP.r[str(shop)]; o = {}
    for e in range(60):
        g = lambda c: r[SP.c[f'Item[{e}].{c}']] if f'Item[{e}].{c}' in SP.c else '0'
        if g('Item[0]') in ('0', '', None): continue
        o[int(g('Item[0]'))] = [(int(g(f'ItemCost[{k}]')), int(g(f'CurrencyCost[{k}]')), g(f'CostType[{k}]') == '1') for k in range(3) if g(f'ItemCost[{k}]') not in ('0', '')]
    return o
PURC, PURG, FIRM = 33913, 33914, 28063; must([ko(PURC), ko(PURG), ko(FIRM)] == ['제작자용 화폐: 자화', '채집가용 화폐: 자화', '창천 거리 진흥권'], '화폐 이름')
def price(shop, item):                                    # 화폐로 사는 개수
    c = swap(shop)[item]; must(len(c) == 1, f'{item} 값'); return c[0][1]

# ---------- 다시 사기 ----------
GI, AK = S('en', 'GilShopItem'), S('ko', 'Achievement'); SELL = {}
for r in GI.all: SELL.setdefault(int(r[1]), []).append(r)
EK = {ko(k): int(k) for k in IK.r if ko(k).startswith('모조 ')}
SALV = {'262445'}
def lost(w, who):                                         # who = 모조 도구를 파는 곳
    o = {}
    for j, x in w.items():
        def cond(r):
            a = r[GI.c['AchievementRequired']]; qs = [r[GI.c[f'QuestRequired[{k}]']] for k in (0, 1)]
            t = [f'{qn(k)} 퀘스트를 마친 뒤' for k in qs if k not in ('0', '')]
            if a not in ('0', ''):
                d = clean(AK.g(a, 'Description')); must(d, a); t.append(ja(re.sub(r'\s*입수$', '', d), '을', '를') + ' 얻은 뒤' if re.search(r'입수$', d) else '업적 ' + ja('「' + clean(AK.g(a, 'Name')) + '」', '을', '를') + ' 이룬 뒤')
            return ' · '.join(t)
        g = lambda i: f'{int(IE.g(i, "PriceMid")):,}길'
        r = (SELL.get(x['id']) or [None])[0]; rid = EK.get('모조 ' + x['ko']); rr = (SELL.get(rid) or [None])[0] if rid else None
        if r:
            sh = r[0].split('.')[0]; c = cond(r)
            t = f'도시의 유실물 관리인에게 {g(x["id"])}에 다시 살 수 있어요' if sh in SALV else f'{DENYS["npc"]}({DENYS["place"]} X {DENYS["x"]:.1f} Y {DENYS["y"]:.1f})에게 {g(x["id"])}에 다시 살 수 있어요'
            o[j] = {'k': 'buy', 't': t + (f' · {c}' if c else '')}
        elif rr: o[j] = {'k': 'rep', 't': f'이 도구는 다시 살 수 없어요. 겉모습이 같은 {ja("「모조 " + x["ko"] + "」", "은", "는")} {who["npc"]}({who["place"]} X {who["x"]:.1f} Y {who["y"]:.1f})에게 {g(rid)}에 살 수 있어요 · {cond(rr)}'}
        else: o[j] = {'k': 'no', 't': '이 단계 도구는 상점에서 다시 살 수 없어요. 팔거나 버리지 않게 조심하세요.'}
    return o

def stage(ids, name, sm, q=None, how=None, tip=None, tips=None, m=None, who=None, qj=None, lo=None, nm=None, il=None, **kw):
    w = tools(ids); lv = {int(IE.g(x['id'], 'LevelItem')) for x in w.values()}; must(len(lv) == 1 and (il is None or lv == {il}), f'{name} 템렙 {lv}')
    o = {'ko': name, 'il': lv.pop(), 'sum': sm, 'weapons': w}
    if q: o['quest'] = q
    if qj: o['qj'] = qj
    if m: o['jm'] = m
    if nm: o['nm'] = nm
    for k, v in (('how', how), ('tip', tip), ('tips', tips)):
        if v: o[k] = v
    o['lost'] = lo or lost(w, who); o.update(kw); return o
at = lambda n: {'ko': None, 'id': None, **AS(n)}          # 퀘스트 없이 강화하는 곳
SERIES = []

# ========== 신생: 개량된 · 발전된 주 도구 ==========
CQ = {JOBS[k]: q for k, q in enumerate((66075, 65838, 65820, 66194, 65602, 66190, 66186, 65806, 66182, 65549, 66654))}
A1 = [2327, 2354, 2379, 2404, 2429, 2455, 2480, 2506, 2532, 2558, 2584]
for j, i in zip(JOBS, A1): must(str(i) in Q.r[str(CQ[j])], f'{j} 직업 퀘스트 보상 {i}')
supra = {**swap(1769554), **swap(1769521)}; lucis = {**swap(1769555), **swap(1769551)}
W1, W2, W3 = tools(A1), tools(R(8436)), tools(R(10132))
must([price(1770484, 8155), price(1770484, 8150)] == [800, 200], '데미마테리아 값')
GC = S('en', 'GCScripShopItem'); SEAL = {}
for r in GC.all: SEAL.setdefault(int(r[GC.c['Item']]), set()).add(int(r[GC.c['CostGCSeals']]))
def gc_shops(i, tip=None):
    o = []
    for x in W[str(i)]['x'] if str(i) in W else []:
        if x[0] in (20, 21, 22): p = IX['P'][x[3][0][0]]; o.append(s_shop({'npc': p[0], 'place': use(p[1]), 'x': p[2], 'y': p[3]}, [(x[0], x[1])], tip)); must({x[1]} == SEAL[i], f'{i} 군표 값')
    must(len(o) == 3, f'{i} 군표 교환처 {len(o)}'); return o
m2, m3 = {}, {}
for j in JOBS:
    c = supra[W2[j]['id']]; must(c[0][:2] == (W1[j]['id'], 1) and c[1][:2] == (8155, 1), f'{j} 개량된'); x = c[2]
    if j in C8: s = [s_craft(x[0], j, f'생활력의 데미마테리다는 화폐 교환원에게 {ko(PURC)} 200개')]
    else:
        y = supra[x[0]]; must([a[0] for a in y][1] == 8150, j)
        s = [s_shop(TALAN, [(a[0], a[1]) for a in y], f'생활력의 데미마테리다는 화폐 교환원에게 {ko(PURC)} 200개')] + (s_gather(y[0][0]) if j != FSH else [s_fish(y[0][0])])
    m2[j] = [mat(8155, 1, [s_shop(SCRIP, [(PURC, 800)])]), mat(x[0], x[1], s, x[2])]
    c = lucis[W3[j]['id']]; must(c[0][0] == W2[j]['id'], f'{j} 발전된'); d = {a[0]: a for a in c[1:]}; must(10124 in d and d[10124][1] == 5, j); x = [a for a in c[1:] if a[0] != 10124][0]
    if j in C8: s = [s_craft(x[0], j)]
    else:
        y = lucis[x[0]]; g = [a for a in y if a[0] in (8030, 8031, 10123)][0]; e = [a for a in y if a[0] not in (8030, 8031, 10123)][0]; n = list(SEAL[e[0]])[0]
        s = [s_shop(TALAN, [(a[0], a[1]) for a in y], ja(ko(e[0]), '은', '는') + f' 총사령부에서 군표 {n:,}장 (동맹 휘장 50개로도 바꿔요)')] + (s_gather(g[0]) if j != FSH else [s_fish(g[0])])
    m3[j] = [mat(x[0], x[1], s, x[2]), mat(10124, 5, gc_shops(10124))]
SERIES.append({'key': 'lucis', 'ko': '개량된 · 발전된 주 도구', 'exp': '신생', 'tb': '신생', 'patch': '2.3–2.5', 'kr': True, 'jobs': JOBS,
  'start': {'quest': quest(66959)['ko'], **AS(STAR), 'req': '50레벨 · 아이템 레벨 50 이상의 주 도구 장비'},
  'about': '50레벨 직업 퀘스트에서 받은 도구를 탈랜에게 가져가 두 번 바꿔요. 퀘스트 「일류의 도구」를 한 번 마치면 모든 직업 도구를 바꿀 수 있어요.',
  'share': '발전된 주 도구를 하나 만들면, 같은 갈래(제작 · 채집)의 나머지 직업 것은 유실물 관리인에게 길로 살 수 있어요. 그 직업의 50레벨 직업 퀘스트는 마쳐야 해요.',
  'stages': [
    stage(A1, '직업 퀘스트 도구', '50레벨 직업 퀘스트를 마치면 보상으로 받아요.', qj={j: quest(CQ[j]) for j in JOBS}, how=['직업 퀘스트를 50레벨까지 이어서 마쳐요.', '마지막 퀘스트 보상으로 이 도구를 받아요.'], tip='다음 단계에서 이 도구를 내야 하니 팔지 말고 가지고 있어요.', il=55),
    stage(R(8436), '개량된 도구', '직업 퀘스트 도구와 데미마테리아, 직업 재료를 탈랜에게 내고 바꿔요.', q=at(TALAN), m=m2, il=75,
      how={'c': ['인도하는 별에게 말을 걸어 「일류의 도구」를 마쳐요 (한 번만).', f'명장의 데미마테리아를 화폐 교환원에게 {ko(PURC)} 800개로 사요.', '직업 재료를 1개 만들어요. 생활력의 데미마테리다 2개가 들어요.', '직업 퀘스트 도구와 함께 탈랜에게 내면 개량된 도구를 받아요.'],
           'g': ['인도하는 별에게 말을 걸어 「일류의 도구」를 마쳐요 (한 번만).', f'명장의 데미마테리아를 화폐 교환원에게 {ko(PURC)} 800개로 사요.', '채집 재료 30개와 생활력의 데미마테리다 2개를 탈랜에게 내고 증서를 받아요.', '증서와 직업 퀘스트 도구를 탈랜에게 내면 개량된 도구를 받아요.'],
           'f': ['인도하는 별에게 말을 걸어 「일류의 도구」를 마쳐요 (한 번만).', f'명장의 데미마테리아를 화폐 교환원에게 {ko(PURC)} 800개로 사요.', '올고이 콜코이 1마리와 생활력의 데미마테리다 2개를 탈랜에게 내고 증서를 받아요.', '증서와 직업 퀘스트 도구를 탈랜에게 내면 개량된 도구를 받아요.']},
      tip='채집가도 데미마테리아는 제작자용 화폐로 사요. 제작 직업으로 화폐를 먼저 모아 두면 편해요.'),
    stage(R(10132), '발전된 도구', '개량된 도구와 월장석 5개, 직업 재료를 탈랜에게 내고 바꿔요.', q=at(TALAN), m=m3, il=90,
      how={'c': ['월장석 5개를 총사령부에서 군표로 바꿔요.', '직업 재료를 HQ로 5개 만들어요.', '개량된 도구와 함께 탈랜에게 내면 발전된 도구를 받아요.'],
           'g': ['월장석 5개를 총사령부에서 군표로 바꿔요.', '채집 재료 30개와 교환 재료 15개를 탈랜에게 내고 숙련 증서를 받아요.', '개량된 도구와 함께 탈랜에게 내면 발전된 도구를 받아요.'],
           'f': ['월장석 5개를 총사령부에서 군표로 바꿔요.', '황제조개 10개와 빙하 크리스탈 15개를 탈랜에게 내고 숙련 증서를 받아요.', '개량된 도구와 함께 탈랜에게 내면 발전된 도구를 받아요.']},
      tip='월장석 5개에 군표 20,000장이 들어요.')]})
must(list(SEAL[10124]) == [4000], '월장석')

# ========== 칠흑: 하늘강철 도구 ==========
SK2, SK3 = swap(1770066), swap(1770067); BAIT = 30136
def raw(i, shop=1770907, firm=0):
    n = price(shop, i); t = ja(f'「{ko(i)}」', '은', '는') + f' 화폐 교환원에게 {ko(PURC)} {n}개'
    if firm: t += f', 또는 에니(창천 거리)에게 {ko(FIRM)} {price(1770301, i)}장'
    return t
def main_raw(i, job, a, b): return [x for x, _ in rec(i, job)[0] if a <= x < b][0]
def sky(sw, prev, new):
    o = {}
    for j in JOBS:
        c = sw[new[j]['id']]; must(c[0][0] == prev[j]['id'], j); o[j] = []
        for i, n, hq in c[1:]:
            if j in C8: s = [s_craft(i, j, raw(main_raw(i, j, 29661, 29669)))]
            elif j == FSH: s = [s_fish(i, BAIT)]
            else: s = s_gather(i)
            o[j].append(mat(i, n, s, hq))
    return o
K1, K2, K3, K4, K5, K6 = [tools(R(a)) for a in (29612, 29623, 29634, 30282, 30293, 31714)]
SKT, SKF = swap(1770303), swap(1770332)
def ten(i, raws, n):                                      # 데니스 · 왕팔뚝에게 채집한 것을 부재로
    sh = SKT if n is DENYS else SKF; c = sh[i][0]; must(c[0] == raws, f'{i} ← {c}')
    return [s_shop(n, [(c[0], c[1])])] + ([s_fish(raws, BAIT, EQ)] if i in (30339, 30340) else s_gather(raws, EQ))
def crafts(first, step, n, who, a, b, firm=1):
    o = {}
    for k, j in enumerate(C8):
        i = first + k * step; it = GIVE[i][0][0]; o[j] = [mat(i, n, s_give(i, who) + [s_craft(it, j, raw(main_raw(it, j, a, b), firm=firm))])]
    return o
EQ = '하늘강철 도구를 장비해야 해요'
dia = lambda i: [{'type': 'gather', 'ko': MIN if i == 31769 else BTN, 'where': '디아뎀 제도', 'x': None, 'y': None, 'tip': f'「{ko(i)}」 · 디아뎀 제도 저층 · {EQ}'}]
m4 = {**crafts(30315, 2, 90, DENYS, 31117, 31125),
  MIN: [mat(30335, 50, ten(30335, 31127, DENYS)), mat(31128, 180, s_gather(31128, EQ))], BTN: [mat(30331, 50, ten(30331, 31125, DENYS)), mat(31126, 180, s_gather(31126, EQ))], FSH: [mat(30339, 6, ten(30339, 31129, DENYS))]}
m5 = {**crafts(30316, 2, 105, DENYS, 31117, 31125),
  MIN: [mat(30337, 60, ten(30337, 31132, DENYS)), mat(31133, 200, s_gather(31133, EQ))], BTN: [mat(30333, 60, ten(30333, 31130, DENYS)), mat(31131, 200, s_gather(31131, EQ))], FSH: [mat(30340, 7, ten(30340, 31134, DENYS))]}
def fin(a, aux, rw):
    it = GIVE[a][0][0]; return [mat(a, 250, s_give(a, SPAN) + s_gather(it, EQ)), mat(aux, 25, [s_shop(SPAN, [(rw, SKF[aux][0][1])])] + dia(rw))]
m6 = {**crafts(31736, 1, 60, SPAN, 31758, 31766), MIN: fin(31746, 31747, 31769), BTN: fin(31744, 31745, 31767),
  FSH: [mat(i, 200, s_give(i, SPAN) + [s_fish(GIVE[i][0][0], BAIT, EQ)]) for i in (31748, 31749)]}
SKQ = '이 퀘스트는 도구마다 다시 받아서 해요. 도구를 가지고 있어야 받을 수 있어요.'
SERIES.append({'key': 'skysteel', 'ko': '하늘강철 도구', 'exp': '칠흑', 'tb': '칠흑 · 하늘강철', 'patch': '5.25–5.45', 'kr': True, 'jobs': JOBS,
  'start': {'quest': quest(69384)['ko'], **AS(npc(1032897)), 'req': f'80레벨 · {qn(69208)} 완료'},
  'about': '이슈가르드의 하늘강철 기공방에서 만드는 도구예요. 제작 직업은 납품할 물건을 만들고, 채집 직업은 재료를 캐거나 낚아서 가져가요.',
  'share': '한 번만 하는 퀘스트는 처음 도구 때만 하면 돼요. 다른 직업 도구는 강화 퀘스트만 되풀이해요.',
  'stages': [
    stage(R(29612), '하늘강철', '시작 퀘스트를 마치면 상자를 받아요. 상자를 열면 지금 직업의 도구가 나와요.', q=quest(69384), how=['기공방 기술자에게 「공방에 잠들어 있던 낡은 도구」를 받아 마쳐요.', '받고 싶은 직업으로 바꾼 뒤 「하늘강철 도구 궤짝」을 열어요.', '다른 직업 도구는 데니스에게 길로 사요.'], tip='두 번째 도구부터는 데니스에게 80,000길에 사요.', il=440),
    stage(R(29623), '하늘강철 +1', '재료와 하늘강철 도구를 데니스에게 내고 바꿔요.', q=quest(69385), m=sky(SK2, K1, K2), il=455,
      how={'c': ['「하늘강철 도구를 개량하라!」를 받아요 (한 번만).', '하늘강철 도구를 장비하고 납품할 물건을 HQ로 20개 만들어요.', '데니스에게 도구와 함께 내면 +1 도구를 받아요.'], 'g': ['「하늘강철 도구를 개량하라!」를 받아요 (한 번만).', '두 가지 재료를 같은 채집터에서 캐요. 적게 드는 쪽은 숨겨진 재료예요.', '데니스에게 도구와 함께 내면 +1 도구를 받아요.'], 'f': ['「하늘강철 도구를 개량하라!」를 받아요 (한 번만).', '데니스에게 하늘 떡밥을 사요.', '물고기를 40마리 낚아 도구와 함께 데니스에게 내요.']},
      tip='데니스에게 낼 때는 도구를 장비에서 빼 두세요.'),
    stage(R(29634), '용시', '재료와 +1 도구를 데니스에게 내고 바꿔요.', q=at(DENYS), m=sky(SK3, K2, K3), who=SPAN, il=475,
      how={'c': ['하늘강철 +1 도구를 장비하고 납품할 물건을 HQ로 30개 만들어요.', '데니스에게 도구와 함께 내면 용시 도구를 받아요.'], 'g': ['두 가지 재료를 같은 채집터에서 캐요. 적게 드는 쪽은 숨겨진 재료예요.', '데니스에게 도구와 함께 내면 용시 도구를 받아요.'], 'f': ['하늘 떡밥으로 물고기를 60마리 낚아요.', '데니스에게 도구와 함께 내면 용시 도구를 받아요.']},
      tip='하나를 용시까지 올리면 네유마르에게서 다음 단계 퀘스트를 받을 수 있어요.'),
    stage(R(30282), '보강된 용시', '부재를 모아 나이미에게 용시 도구와 함께 건네요.', q=quest(69429), m=m4, il=485,
      how={'c': [f'네유마르에게 {qn(69428)}를 받아 마쳐요 (한 번만).', '용시 도구를 장비하고 납품할 물건을 만들어 데니스에게 내요.', f'부재 90개를 모아 나이미의 {qn(69429)}에서 건네요.'], 'g': [f'네유마르에게 {qn(69428)}를 받아 마쳐요 (한 번만).', '용시 도구를 장비하고 재료를 캐요.', '많이 드는 재료 500개는 데니스에게 10개씩 부재로 바꿔요.', f'부재 50개와 숨겨진 재료 180개를 나이미의 {qn(69429)}에서 건네요.'], 'f': [f'네유마르에게 {qn(69428)}를 받아 마쳐요 (한 번만).', '용시 낚싯대를 장비하고 물고기를 60마리 낚아요.', '데니스에게 10마리씩 부재로 바꿔요.', f'부재 6개를 나이미의 {qn(69429)}에서 건네요.']},
      tip=SKQ, tips={'c': ['소장 가치를 끝까지 채우면 18번만 만들면 돼요.']}),
    stage(R(30293), '창천시', '정밀 부재를 모아 나이미에게 보강된 용시 도구와 함께 건네요.', q=quest(69430), m=m5, who=SPAN, il=500,
      how={'c': ['보강된 용시 도구를 장비하고 납품할 물건을 만들어 데니스에게 내요.', f'정밀 부재 105개를 모아 나이미의 {qn(69430)}에서 건네요.'], 'g': ['보강된 용시 도구를 장비하고 아지스 라에서 재료를 캐요.', '많이 드는 재료 600개는 데니스에게 10개씩 부재로 바꿔요.', f'정밀 부재 60개와 숨겨진 재료 200개를 나이미의 {qn(69430)}에서 건네요.'], 'f': ['보강된 용시 낚싯대를 장비하고 물고기를 70마리 낚아요.', '데니스에게 10마리씩 부재로 바꿔요.', f'정밀 부재 7개를 나이미의 {qn(69430)}에서 건네요.']},
      tip=SKQ, tips={'c': ['소장 가치를 끝까지 채우면 21번만 만들면 돼요.']}),
    stage(R(31714), '창천건설자', '최종 부재를 모아 창천 거리의 에메니에게 창천시 도구와 함께 건네요.', q=quest(69519), m=m6, who=SPAN, il=510,
      how={'c': [f'네유마르에게 {qn(69518)}를 받아 마쳐요 (한 번만).', '디아뎀 제도에서 캔 재료로 고난도 제작을 해요. 창천시 도구를 장비해야 해요.', '만든 것을 창천 거리의 왕팔뚝에게 내고 최종 부재를 받아요.', f'최종 부재 60개를 에메니의 {qn(69519)}에서 건네요.'], 'g': [f'네유마르에게 {qn(69518)}를 받아 마쳐요 (한 번만).', '창천시 도구를 장비하고 소장품을 캐서 왕팔뚝에게 내요 (부재 250개).', '디아뎀 제도 저층에서 재료 750개를 캐서 왕팔뚝에게 30개씩 바꿔요 (보조 부재 25개).', f'두 가지 부재를 에메니의 {qn(69519)}에서 건네요.'], 'f': [f'네유마르에게 {qn(69518)}를 받아 마쳐요 (한 번만).', '창천시 낚싯대를 장비하고 두 가지 물고기를 소장품으로 낚아요.', '왕팔뚝에게 내고 샤프트 · 릴 부재를 200개씩 모아요.', f'두 가지 부재를 에메니의 {qn(69519)}에서 건네요.']},
      tip=SKQ, tips={'c': ['끝까지 채우면 20번, 가장 낮게 내면 60번 만들어야 해요.'], 'g': ['소장 가치 1,000이면 한 번에 부재 7개를 받아서 36개만 캐면 돼요.'], 'f': ['가장 높은 값으로 내면 물고기마다 50마리면 돼요.']})]})

# ========== 칠흑: 찬란한 도구 ==========
RS = swap(1770333); RW = tools([*R(33154, 8), 33356, 33357, 33358]); RM = {}
must(price(1770487, 33186) == 25, '1차 재료 값')
RA = {MIN: 2830, BTN: 2831, FSH: 2832}
for j, a in RA.items(): must(AK.g(a, 'Item') == str(RW[j]['id']), f'{j} 업적')
for k, j in enumerate(C8):
    c = RS[RW[j]['id']]; must(c[0][:2] == (33210 + k, 60), j)
    a, b, d = 36311 + k, 36319 + k, 36327 + k
    for it, m, n in ((a, 33186 + k, 1), (b, 33194 + k, 2), (d, 33202 + k, 2)): must((m, n) in rec(it, j)[0], f'{it} 제작법')
    RM[j] = [mat(33210 + k, 60, s_give(33210 + k, LIMB) + [s_craft(d, j, f'3차 재료는 {ja("「" + ko(b) + "」", "을", "를")}, 2차 재료는 {ja("「" + ko(a) + "」", "을", "를")} 림베스에게 내고 받아요')])]
SERIES.append({'key': 'resplendent', 'ko': '찬란한 도구', 'exp': '칠흑', 'tb': '칠흑 · 찬란한', 'patch': '5.5', 'kr': True, 'jobs': JOBS,
  'start': {'quest': quest(69139)['ko'], **AS(npc(1027544)), 'req': f'70레벨 · {qn(68822)} · {qn(67631)} 완료'},
  'about': '80레벨 고난도 제작에 도전하는 도구예요. 제작 직업은 부재를 세 번 만들어 림베스와 바꾸고, 채집 직업은 수첩 업적으로 받아요.',
  'share': '하늘강철 도구와는 따로 만드는 도구예요. 앞 단계 도구를 낼 필요가 없어요.',
  'stages': [stage([*R(33154, 8), 33356, 33357, 33358], '찬란한 도구', '제작 직업은 최종 재료 60개로 바꾸고, 채집 직업은 수첩 업적 보상으로 받아요.', q=at(LIMB), m=RM, who=LIMB, il=500,
      nm={'g': '재료 없이 채집수첩 업적으로 받아요', 'f': '재료 없이 낚시수첩 업적으로 받아요'}, hj={j: [f'{AK.g(a, "Description")}하면 업적 {ja("「" + AK.g(a, "Name") + "」", "을", "를")} 달성해요.'.replace(' 남기기하면', '을 남기면'), '업적 보상으로 이 도구를 받아요.'] for j, a in RA.items()},
      how={'c': ['「비전서: 제8권」을 배워 고난도 제작법을 열어요.', f'1차 재료를 화폐 교환원에게 {ko(PURC)} 25개씩 주고 사요.', '1차 재료 1개로 1차 가공 부재를 만들어 림베스에게 내면 2차 재료를 받아요.', '2차 재료 2개로 2차 가공 부재를 만들어 내면 3차 재료를 받아요.', '3차 재료 2개로 3차 가공 부재를 만들어 내면 최종 재료를 받아요.', '최종 재료 60개를 림베스에게 내고 도구로 바꿔요.']},
      tips={'c': ['모두 가장 높은 값으로 내면 1차 재료는 30개면 돼요. 가장 낮게 내면 240개까지 들어요.'], 'g': ['퀘스트나 교환 없이 업적 창에서 받아요.'], 'f': ['퀘스트나 교환 없이 업적 창에서 받아요.']})]})

# ========== 효월: 모웬 도구 ==========
MB_ = 38808; MEQ = '모웬 도구를 장비해야 해요'; must(price(1770638, MB_) == 2, '모웬 떡밥')
def mo_raw(it, j):
    x = [a for a, _ in rec(it, j)[0] if ko(a).startswith('모웬 상회 특선')][0]; return ja(f'「{ko(x)}」', '은', '는') + f' 키나나에게 {ko(PURC)} {price(1770637, x)}개'
def mo(first, n, g, f, gn, fn):
    o = {}
    for k, j in enumerate(C8): i = first + k; it = GIVE[i][0][0]; o[j] = [mat(i, n, s_give(i, QUIN) + [s_craft(it, j, mo_raw(it, j))])]
    for j, (a, b) in ((MIN, g[0]), (BTN, g[1])): o[j] = [mat(a, gn, s_give(a, QUIN) + s_gather(GIVE[a][0][0], MEQ)), mat(b, gn, s_gather(b, MEQ))]
    o[FSH] = [mat(i, fn, s_give(i, QUIN) + [s_fish(x[0], MB_, MEQ) for x in GIVE[i]]) for i in f]; return o
MOT = '이 퀘스트는 도구마다 다시 받아서 해요. 강화할 도구는 장비에서 빼 두세요.'
def mhow(n, gn, fn, q, pre=None):
    p = [pre] if pre else []
    return {'c': p + ['모웬 도구를 장비하고 납품할 물건을 만들어요.', f'키나나에게 내고 부재를 {n}개 모아요.', f'초라 조이의 {qn(q)}에서 부재를 건네요.'],
            'g': p + ['모웬 도구를 장비하고 정해진 채집터에서 소장품과 숨겨진 재료를 캐요.', f'소장품을 키나나에게 내고 부재를 {gn}개 모아요.', f'부재와 숨겨진 재료 {gn}개를 초라 조이의 {qn(q)}에서 건네요.'],
            'f': p + [f'키나나에게 모웬 떡밥을 사요 ({ko(PURG)} 2개씩).', '모웬 낚싯대를 장비하고 소장품으로 낚아요.', f'키나나에게 내고 부재를 {fn}개씩 모아 초라 조이의 {qn(q)}에서 건네요.']}
RED = '낚거나 캔 소장품은 정제해도 부재가 나와요. 납품보다 많이 나올 때가 있어요.'
MO = [tools(R(a)) for a in (38715, 38726, 38737, 39732, 39743, 41180, 41191)]
must({price(1770637, MO[0][j]['id']) for j in C8} | {price(1770638, MO[0][j]['id']) for j in (MIN, BTN, FSH)} == {750}, '모웬 도구 값')
mlost = {j: {'k': 'buy', 't': f'키나나(크리스타리움 X {QUIN["x"]:.1f} Y {QUIN["y"]:.1f})에게 {ko(PURC if j in C8 else PURG)} 750개로 다시 살 수 있어요'} for j in JOBS}
SERIES.append({'key': 'splendorous', 'ko': '모웬 도구', 'exp': '효월', 'tb': '효월', 'patch': '6.35–6.51', 'kr': True, 'jobs': JOBS,
  'start': {'quest': quest(70266)['ko'], **AS(npc(1045070)), 'req': f'90레벨 · {qn(70000)} · {qn(69191)} · {qn(69139)} 완료'},
  'about': '크리스타리움의 모웬 상회에서 만드는 도구예요. 물건을 만들거나 캐서 키나나에게 내고, 받은 부재를 초라 조이에게 건네 강화해요.',
  'share': '한 번만 하는 퀘스트는 처음 도구 때만 하면 돼요. 두 번째 도구부터는 키나나에게 화폐로 사서 강화만 되풀이해요.',
  'stages': [
    stage(R(38715), '모웬', '시작 퀘스트를 마치면 상자를 받아요. 상자를 열면 지금 직업의 도구가 나와요.', q=quest(70266), how=['초라 조이에게 「장인 친화적인 새 도구」를 받아 마쳐요.', '받고 싶은 직업으로 바꾼 뒤 「모웬 도구 궤짝」을 열어요.'], tip='두 번째 도구부터는 키나나에게 자화 750개로 사요. 제작 도구는 제작자용, 채집 도구는 채집가용 화폐예요.', lo=mlost, il=570),
    stage(R(38726), '보강된 모웬', '1차 가공 부재를 모아 초라 조이에게 건네요.', q=quest(70267), m=mo(38772, 60, [(38801, 38791), (38800, 38789)], [38802, 38803], 180, 60), how=mhow(60, 180, 60, 70267), tip=MOT, tips={'c': ['가장 높은 값으로 내면 20번만 만들면 돼요.'], 'g': ['소장 가치 1,000이면 60개만 캐면 돼요.'], 'f': ['가장 높은 값으로 내면 물고기마다 30마리면 돼요.']}, who=QUIN, il=590),
    stage(R(38737), '공예관', '2차 가공 부재를 모아 초라 조이에게 건네요.', q=quest(70268), m=mo(38780, 90, [(38805, 38797), (38804, 38795)], [38806, 38807], 210, 80), how=mhow(90, 210, 80, 70268), tip=MOT, tips={'c': ['가장 높은 값으로 내면 30번만 만들면 돼요.'], 'g': ['소장 가치 1,000이면 70개만 캐면 돼요.'], 'f': ['가장 높은 값으로 내면 물고기마다 40마리면 돼요.']}, who=QUIN, il=620),
    stage(R(39732), '조이의 공예관', '3차 가공 부재를 모아 초라 조이에게 건네요.', q=quest(70304), m=mo(39789, 90, [(39817, 39806), (39818, 39808)], [39819, 39820], 210, 80), how=mhow(90, 210, 80, 70304, f'그레놀트에게 {qn(70303)}을 받아 마쳐요 (한 번만).'), tip=MOT, tips={'c': ['가장 높은 값으로 내면 30번만 만들면 돼요.'], 'g': [RED], 'f': [RED]}, who=QUIN, il=625),
    stage(R(39743), '조이의 빛나는', '4차 가공 부재를 모아 초라 조이에게 건네요.', q=quest(70305), m=mo(39797, 90, [(39821, 39812), (39822, 39814)], [39823, 39824], 210, 80), how=mhow(90, 210, 80, 70305), tip=MOT, tips={'c': ['가장 높은 값으로 내면 30번만 만들면 돼요.'], 'g': [RED], 'f': [RED]}, who=QUIN, il=630),
    stage(R(41180), '노르브란트 선각자', '5차 가공 부재를 모아 초라 조이에게 건네요.', q=quest(70339), m=mo(41270, 60, [(41294, 41287), (41295, 41289)], [41303], 220, 170), how=mhow(60, 220, 170, 70339, f'그레놀트에게 {qn(70306)}, {qn(70338)}를 차례로 받아 마쳐요 (한 번만).'), tip=MOT, tips={'c': ['가장 높은 값으로 내면 20번만 만들면 돼요.'], 'g': [RED, '납품은 1,000이어도 2개씩이라 정제가 더 빨라요.'], 'f': [RED, '「롱카 금괴」가 한 마리에 더 많이 줘요.']}, who=QUIN, il=635),
    stage(R(41191), '노르브란트 길잡이', '6차 가공 부재를 모아 초라 조이에게 건네면 완성이에요.', q=quest(70340), m=mo(41278, 60, [(41296, 41291), (41297, 41293)], [41304], 220, 170), how=mhow(60, 220, 170, 70340), tip=MOT, tips={'c': ['가장 높은 값으로 내면 20번만 만들면 돼요.'], 'g': [RED, '납품은 1,000이어도 2개씩이라 정제가 더 빨라요.'], 'f': [RED, '「성 파스릭의 석두」가 한 마리에 더 많이 줘요.']}, who=QUIN, il=640)]})

# ========== 황금: 우주 도구 ==========
CC, CN, CA = S('en', 'WKSCosmoToolClass'), S('ko', 'WKSCosmoToolName'), S('en', 'WKSCosmoToolDataAmount')
def cn(v): return clean(CN.r[str(v)][1])
CL = {}
for r in CC.all[1:12]:
    ids = [int(r[CC.c[f'Stages[{i}].Item']]) for i in range(20)]; j = jobof(ids[0]); CL[j] = (ids, r)
must(set(CL) == set(JOBS), '우주 도구 직업')
rt = {j: [[cn(CL[j][1][CC.c[f'Types[{t}].Name']]), int(CL[j][1][CC.c[f'Types[{t}].Icon']])] for t in range(7)] for j in JOBS}
for j in JOBS: must(all(n and str(t + 1) in n for t, (n, _) in enumerate(rt[j])), f'{j} 데이터 이름 {rt[j]}')
ra = CA.r['1']; AM = [[int(ra[CA.c[f'Stages[{s}].RequiredAmount[{t}]']]) for t in range(7)] for s in range(20)]
NM = ['시험형 우주 v0.%d' % k for k in range(1, 9)] + ['우주'] + ['우주 v1.%d' % k for k in (1, 2, 3, 4)] + ['외계', '외계 v1.1', '외계 v1.2', '초공간', '초공간 v1.1', '초공간 v1.2', '별들의 도구']
need = [x for x in AM if any(x)]; must(len(need) == 19, f'강화 단계 {len(need)}')
flost = {'k': 'free', 't': '리서칭웨이에게 「우주 도구 받기」를 고르면 지금 연구 단계의 도구를 무료로 다시 받아요. 모은 데이터는 그대로예요.'}
TIER = {8: '여기까지 마친 직업이 있으면 다른 직업의 이 구간 데이터가 더 빨리 쌓여요 (1~2개 +50% · 3~4개 +100% · 5개부터 +150%).'}
REP = {13: '외계 도구를 얻으면 「우주 도구 복제」에서 겉모습용 모조 우주 도구를 무료로 받을 수 있어요.', 16: '초공간 도구를 얻으면 「우주 도구 복제」에서 겉모습용 모조 외계 도구를 무료로 받을 수 있어요.', 19: '별들의 도구를 얻으면 겉모습용 모조 초공간 도구와 모조 별들의 도구를 무료로 받을 수 있어요.'}
ZONE = RES[0]; cst = []
def rn(i):                                                # 연구 이름 「초급 계획 공헌 N-1」 (직업 말만 떼면 11개가 같음)
    o = {cn(CL[j][1][CC.c[f'Stages[{i}].Name']]).split(' ', 1)[1] for j in JOBS}; must(len(o) == 1, str(o)); return o.pop()
for i in range(20):
    ids = [CL[j][0][i] for j in JOBS]; el = {int(IE.g(x, 'LevelEquip')) for x in ids}; must(len(el) == 1, str(el)); el = el.pop()
    pe = int(IE.g(CL[JOBS[0]][0][i - 1], 'LevelEquip')) if i else 0; sm = '시작 퀘스트를 마치면 상자를 받아요. 상자를 열면 지금 직업의 도구가 나와요.' if not i else f'「{rn(i)}」 연구에 필요한 우주 데이터를 모으면 이 도구로 강화돼요.'
    a = need[i - 1] if i else [0] * 7; b = need[i - 2] if i > 1 else [0] * 7; nw = [t + 1 for t in range(7) if a[t] and not b[t]] if i > 1 else []
    tips = []
    if nw: tips.append(f'이 단계부터 {nw[0]}번 데이터도 모아야 해요.')
    if el != pe and i: tips.append(f'{el}레벨부터 장비할 수 있어요.')
    if i in (8, 13, 16, 19): tips.append(TIER[8])
    if i in REP: tips.append(REP[i])
    k = dict(q=quest(70789), how=['네이밍웨이에게 「재회와 새로운 계획!」을 받아 진행해요.', '받고 싶은 직업으로 바꾼 뒤 상자를 열어요.', '다른 직업 도구는 리서칭웨이에게 「우주 도구 받기」로 무료로 받아요.'], tip='10레벨부터 쓸 수 있어서 직업 레벨을 올리면서 함께 키울 수 있어요.') if not i else \
        dict(q=at(ZONE), how=['키우려는 직업으로 우주 임무를 해서 데이터를 모아요.', '개척 단말기의 「우주 연구」에서 모은 양을 확인해요.', '리서칭웨이에게 「연구 데이터 보고」를 하면 도구가 바뀌어요.'])
    cst.append(stage(ids, NM[i], sm, lo={'*': flost}, **k, **({'tips': tips} if tips else {}), **({'rs': a} if i else {'nm': '이 단계는 퀘스트만 하면 돼요'})))
    must(all(ko(x).startswith(NM[i].split(' v')[0].replace('별들의 도구', '별들의')) or i < 8 for x in ids), f'{i} 이름')
SERIES.append({'key': 'cosmic', 'ko': '우주 도구', 'exp': '황금', 'tb': '황금', 'patch': '7.21–7.51', 'kr': True, 'jobs': JOBS, 'rt': rt,
  'start': {'quest': quest(70789)['ko'], **AS(npc(1052591)), 'req': f'10레벨 · {qn(70000)} 완료'},
  'about': '재료를 바꾸는 대신 연구 점수로 키우는 도구예요. 우주 개척에서 우주 임무를 하면 직업마다 우주 데이터가 쌓이고, 필요한 만큼 모이면 강화할 수 있어요.',
  'share': '점수는 강화해도 사라지지 않고 계속 쌓여요. 도구를 장비하지 않아도 데이터는 모이고, 임무 평가가 높을수록 더 많이 받아요.',
  'npcs': [AS(x) for x in RES], 'stages': cst})

NOTES = []
for a, b, e in ((15654, 16958, '창천'), (21208, 24821, '홍련')):
    ac = [r for r in AK.all if r[AK.c['Item']] == str(b)][0]
    n = {15654: 1770184, 21208: 1770264}[a]; NOTES.append(f'{e}에는 전설도구가 없어요. 「{ko(a)}」 같은 장비는 {ko(PURC)} {price(n, a)}개로 바꾸는 도구이고, 「{ko(b)}」 같은 축복받은 도구는 수첩 업적 보상이에요 (목수는 「{clean(AK.g(ac[0], "Name"))}」).')

for s in SERIES:
    for i, st in enumerate(s['stages']): st['n'] = i + 1
MB = sorted(i for i in M if IE.g(i, 'ItemSearchCategory') not in ('0', None) and IE.g(i, 'IsUntradable') == 'False' and IK.g(i, 'IsUntradable') == 'False')
D = {'v': 1, 'series': SERIES, 'M': {str(k): M[k] for k in sorted(M)}, 'mb': MB, 'notes': NOTES, 'Z': USED}
for s in SERIES:
    for st in s['stages']:
        for j, w in st['weapons'].items():
            must(int(IE.g(w['id'], 'LevelItem')) == st['il'] and jobof(w['id']) == j and ko(w['id']) == w['ko'], f'{s["key"]} {st["ko"]} {j}')
n = sum(len(s['stages']) for s in SERIES)
if CHECK:
    old = json.load(open(OUT, encoding='utf-8')); old.pop('lk', None)
    must(json.dumps(old, sort_keys=True, ensure_ascii=False) == json.dumps(D, sort_keys=True, ensure_ascii=False), '지금 tool.json 이 게임 데이터로 만든 것과 다름'); print(f'같음 · {len(SERIES)}묶음 {n}단계 · 도구 {n * 11}개 (직업 · 템렙 · 이름 맞음) · 재료 {len(M)}가지')
else:
    lk = J('data/quest/tool.json').get('lk') if os.path.exists(OUT) else None
    if lk: D['lk'] = lk
    json.dump(D, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print(f'{len(SERIES)}묶음 {[(s["ko"], len(s["stages"])) for s in SERIES]} · 도구 {n * 11}개 · 재료 {len(M)}가지 · 장터 {len(MB)} · 지역 {len(USED)} · {os.path.getsize(OUT) // 1024}KB')
