#!/usr/bin/env python3
"""퀘스트 아이템 얻는 곳 만들기 → data/find/ev.json (「중요한 물건」에 들어가는 EventItem + 얻는 곳이 비어 있던 퀘스트 재료 Item)

  python3 -I tools/quest-items.py <받을 폴더>            만들기 (게임 표 · 퀘스트 글이 폴더에 없으면 받음)
  python3 -I tools/quest-items.py <받을 폴더> --report   쓰지 않고, 못 찾아서 뺀 것 목록까지 보여 줌
  먼저 있어야 하는 것: data/find/a.json · data/wiki/ (지역 키 · 아이템마다 이미 있는 얻는 곳을 봄)

  <받을 폴더>/ko/<시트>.csv 한국 서버 표 (이름 · 퀘스트 글) · en/<시트>.csv 칸 이름이 온전한 같은 표 (번호 · 좌표만 씀) · qt/ 퀘스트 글(한국 서버)

모양  { v, Z, N, Q, L, I }
  N  {지역키: 지역 이름}   쓰는 지역 전부
  Z  {지역키: [지역, 지도 그림 글, 배율, [[에테라이트, x, y]…]]}   지역키 = 게임 지도 번호(data/wiki/ix.json 의 Z 와 같은 키) · 거기 이미 있는 지역은 뺌
  Q  {퀘스트 번호: [이름, 레벨]}   data/find/a.json 의 q 에 없는 퀘스트만
  L  {길드 의뢰 번호: [이름, 레벨, 직업]}
  I  [[아이템 번호, 이름, 아이콘 번호, [퀘스트 번호…], [자리…], [길드 의뢰 번호…]?]…]   번호 2000000 이상 = 퀘스트 전용(EventItem) · 그보다 작으면 일반 아이템
     자리 = [종류, 지역키, x, y, 직업, 레벨, 메모]
       g 채집        직업 '광부' | '원예가' · 레벨 = 채집 자리 레벨 · 메모 ''
       f 낚시        직업 '어부' · 메모 '작살' 또는 ''
       o 줍기 · 조사   직업 '' · 레벨 = 퀘스트 레벨 · 메모 = 조사할 물체 이름 (없으면 '')
       m 마물        직업 '' · 레벨 = 퀘스트 레벨 · 메모 = 마물 이름 (없으면 '')
       n 건네받기     직업 '' · 레벨 = 퀘스트 레벨 · 메모 = 사람 이름 (없으면 '')
       d 임무 공략     지역키 · x · y = 0 · 메모 = 임무 이름 (한국 서버 글 그대로)
       e 돌발 임무     지역키 · x · y = 0 · 메모 = 돌발 임무 이름
     g · f 와, 물체 하나를 콕 집지 않은 o · m 은 「그 언저리」의 가운데 좌표입니다.

찾는 방법 (지어내지 않음 · 자료로 이어지지 않으면 빼고 --report 에 적음)
  1 채집      GatheringItem(번호) → GatheringPointBase → 자리(ExportedGatheringPoint 의 좌표). 지도는 GatheringPoint 의 지역.
              지역이 비어 있는 의뢰 · 우호부족 전용 자리는, 그 의뢰의 시작 자리 / 그 퀘스트의 목표 자리와 좌표가 맞닿는(200 안) 지도일 때만 씀.
              그것도 없으면 목표 글에 적힌 땅 이름(「○○의 바위터에서 캐기」)이 지도에서 그 좌표 곁(눈금 9 안)에 있을 때만 씀.
              우호부족 낚시는 글에 적힌 낚시터 이름, 이름이 안 맞으면 그 퀘스트가 가리키는 어부 자리.
  2 퀘스트 목표  목표 글(TODO)에 그 아이템이 「입수 · 찾기 · 줍기 …」로 적혀 있고, 그 목표의 자리(ToDoLocation → Level)가 있는 것.
  3 퀘스트 일지  일지 글(SEQ)이 「… 손에 넣었다 / 받았다」로 바뀌는 바로 앞 단계의 목표가 하나뿐이고 자리가 있는 것.
              첫 목표가 「… 전달 · 사용」 하나뿐이고 일지에 구해 오라는 말이 없으면, 퀘스트를 주는 사람에게서 받은 것으로 봄(n).
  4 전투 의뢰    BattleLeve 의 (마물, 아이템) 짝 + 그 의뢰의 시작 자리.
"""
import csv, json, math, os, re, sys, subprocess, collections
csv.field_size_limit(10**9)
ARG = [a for a in sys.argv[1:] if a[:2] != '--']; REPORT = '--report' in sys.argv
if not ARG: raise SystemExit(__doc__)
D = os.path.abspath(ARG[0]); R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KO = 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/'
EN = 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/'
for d in ('ko', 'en', 'qt'): os.makedirs(os.path.join(D, d), exist_ok=True)

def get(p, url):
    p = os.path.join(D, p)
    if not os.path.exists(p) or os.path.getsize(p) < 5:
        subprocess.run(['curl', '-sSfL', '--retry', '3', '-A', 'Mozilla/5.0', '-o', p + '.part', url], check=True); os.replace(p + '.part', p)
    return p
def rows(p): 
    with open(p, encoding='utf-8-sig', newline='') as f: return list(csv.reader(f))
def ko(s): r = rows(get(f'ko/{s}.csv', KO + s + '.csv')); return {x[0]: dict(zip(r[1], x)) for x in r[3:] if x}
def en(s): r = rows(get(f'en/{s}.csv', EN + s + '.csv')); return {x[0]: dict(zip(r[0], x)) for x in r[1:] if x}
def J(p):
    with open(os.path.join(R, p), encoding='utf-8') as f: return json.load(f)
def must(c, m):
    if not c: raise SystemExit('확인 실패: ' + m)
def clean(s): return re.sub(r'\s+', ' ', re.sub(r'<[^>]*>|[\ue000-\uf8ff\u200b-\u200f\u00ad]', '', str(s or ''))).strip()
def und(l):
    p = 0; o = []
    for v in l: p += v; o.append(p)
    return o

# ---------- 표 ----------
E, I, KQ, PN, MP, TT = (ko(s) for s in ('EventItem', 'Item', 'Quest', 'PlaceName', 'Map', 'TerritoryType'))
EO, BN, NP, LVK, MM, AT = (ko(s) for s in ('EObjName', 'BNpcName', 'ENpcResident', 'Leve', 'MapMarker', 'Aetheryte'))
Q, LV, GI, GB, GP, XG = (en(s) for s in ('Quest', 'Level', 'GatheringItem', 'GatheringPointBase', 'GatheringPoint', 'ExportedGatheringPoint'))
FS, SF, GR, GL, BL, LE, QS = (en(s) for s in ('FishingSpot', 'SpearfishingItem', 'GatheringLeveRoute', 'GatheringLeve', 'BattleLeve', 'Leve', 'QuestClassJobSupply'))
TTE, MPE = en('TerritoryType'), en('Map')
BAD = re.compile(r'[ぁ-ゟ゠-ヿ一-龥※×●]|미사용|더미|테스트용')
def nmE(i): x = E.get(i); n = clean(x and (x['Name'] or x['Singular'])); return '' if BAD.search(n) else n
def nmI(i): x = I.get(i); return clean(x and x['Name']) if 19 < int(i) < 2000000 else ''
def name(i): return nmE(i) if int(i) >= 2000000 else nmI(i)
def icon(i): return int((E if int(i) >= 2000000 else I)[i]['Icon'])
sing = lambda T, i: clean(T[i]['Singular']) if i in T and not BAD.search(T[i]['Singular']) else ''
pn = lambda i: clean(PN[i]['Name']) if i in PN else ''
must(nmI('17941') == '폐령 광석' and nmE('2001391') == '작은 화강암', '아이템 이름')

# ---------- 지도 ----------
ix = J('data/wiki/ix.json')['Z']; Z = {}; used = set()
MK = collections.defaultdict(list)
for k, r in MM.items(): MK[k.split('.')[0]].append(r)
def mapok(m): r = MPE.get(m); return bool(r and r['Id'] and MP[m]['Id'] and pn(MP[m]['PlaceName']))
def xy(m, x, z):
    r = MPE[m]; c = (int(r['SizeFactor']) or 100) / 100
    f = lambda v, o: round((41 / c * (((v + o) * c + 1024) / 2048) + 1) * 10) / 10
    return f(float(x), int(r['OffsetX'])), f(float(z), int(r['OffsetY']))
def zone(m):
    if m not in used:
        used.add(m)
        if m not in ix:
            r = MP[m]; sf = int(r['SizeFactor']) or 100; ae = []; px = lambda v: round((float(v) / 2048 * 41 / (sf / 100) + 1) * 10) / 10
            for k in MK.get(r['MapMarkerRange'], []):
                a = AT.get(k['Data{Key}']) if k['Data{Type}'] == '3' else None; n = a and a['IsAetheryte'] == 'True' and pn(a['PlaceName'])
                if n and n not in [q[0] for q in ae]: ae.append([n, px(k['X']), px(k['Y'])])
            Z[m] = [pn(r['PlaceName']), r['Id'], sf, ae]
    return int(m)
must(all(ix[k][0] == pn(MP[k]['PlaceName']) and ix[k][1] == MP[k]['Id'] for k in ix if k in MP), '지역 키')
def level(l):
    """Level 번호 → (종류, 물체 번호, 지도, 월드 x, 월드 z)"""
    r = LV.get(l)
    return (r['Type'], r['Object'], r['Map'], float(r['X']), float(r['Z'])) if r and mapok(r['Map']) else None
BYOBJ = collections.defaultdict(list); BYNPC = collections.defaultdict(list)
for k, r in LV.items():
    if r['Type'] == '8': BYNPC[r['Object']].append(k)
    if r['Type'] == '45': BYOBJ[r['Object']].append(k)

# ---------- 퀘스트 ----------
QN = {q: clean(r['Name']) for q, r in KQ.items() if q in Q and clean(r['Name']) and not BAD.search(clean(r['Name']))}
LVL = {q: int(Q[q]['ClassJobLevel[0]']) for q in QN}
PRM = {q: [(Q[q][f'QuestParams[{k}].ScriptInstruction'], Q[q][f'QuestParams[{k}].ScriptArg']) for k in range(60) if Q[q].get(f'QuestParams[{k}].ScriptInstruction')] for q in QN}
SUP = collections.defaultdict(list)
for k, r in QS.items(): SUP[k.split('.')[0]].append(r['Item'])
QI = {}  # 퀘스트 → 쓰는 아이템
for q in QN:
    s = {a for i, a in PRM[q] if re.match(r'(R|QST_|EVENT_)?ITEM\d*$|QST_PRODUCT', i) and a.isdigit() and (a in E or a in I) and name(a)}
    if Q[q]['QuestClassJobSupply'] != '0': s |= {a for a in SUP[Q[q]['QuestClassJobSupply']] if a in I and name(a)}
    if s: QI[q] = s
def texts():
    miss = [q for q in QI if not os.path.exists(os.path.join(D, 'qt', Q[q]['Id'] + '.csv'))]
    if miss:
        c = os.path.join(D, 'qt.cfg')
        with open(c, 'w') as f:
            for q in miss: i = Q[q]['Id']; f.write(f'url = "{KO}quest/{i.split("_")[-1][:3]}/{i}.csv"\noutput = "{D}/qt/{i}.csv"\n')
        subprocess.run(['curl', '-sSf', '-A', 'Mozilla/5.0', '--parallel', '--parallel-max', '16', '--retry', '3', '-K', c], check=False)
texts()
def qtext(q):
    p = os.path.join(D, 'qt', Q[q]['Id'] + '.csv'); T = {}; S = {}
    if os.path.exists(p):
        for r in rows(p):
            m = len(r) > 2 and r[2] and re.search(r'_(TODO|SEQ)_(\d+)$', r[1])
            if m: (T if m[1] == 'TODO' else S)[int(m[2])] = r[2]
    return T, S
TAG = re.compile(r'<Sheet\((EventItem|ItemHQ|ItemMP|Item|EObj|BNpcName|ENpcResident),[\s　]*(\d+)[^>]*/>')
KIND = {'EventItem': 'i', 'Item': 'i', 'ItemHQ': 'i', 'ItemMP': 'i', 'EObj': 'e', 'BNpcName': 'b', 'ENpcResident': 'p'}
def norm(t, names):
    """글 → 조건마다 나눈 조각들. 아이템 {i번호} · 물체 {e번호} · 마물 {b번호} · 사람 {p번호}"""
    t = re.sub(r'<(\d\d)>([0-9A-F]*)</\1>', lambda m: next((v for k, v in (('EBA5BC', '를'), ('EBA19C', '로'), ('EAB080', '가'), ('EC9980', '와')) if k in m[2] and m[1] == '13'), ''), t); t = TAG.sub(lambda m: '{%s%s}' % (KIND[m[1]], m[2]), t); t = re.sub(r'\}(?:으)?(?:로)?부터', '}에게서', t)
    out = []
    for s in re.split(r'<If\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)>|<Else/>|</If>|<Switch[^>]*>|<Case[^>]*>|</Case>|</Switch>', t):
        s = re.sub(r'\s+', ' ', re.sub(r'<[^>]*>', '', s)).strip()
        for n, i in names: # 표를 안 쓰고 이름을 그대로 적은 글
            s = re.sub(r'(?<![\w가-힣{])' + re.escape(n) + r'(?=$|[\s,.\'"」』]|[을를이가은는과와의])', '{i%s}' % i, s) if n in s else s
        if s: out.append(s)
    return out

ACQ = r'입수|획득|찾기|찾아|수집|회수|줍기|주워|모으기|모아|받기|받아|채집|채굴|벌채|캐기|낚기|낚아|잡기|포획|탈환|탈취|되찾기|수거|확보|훔치기|따기|뽑기|구하기|수확|얻기|건지기|파내기'
FISHV = r'낚기|낚아'
SP = collections.defaultdict(dict); WHY = collections.Counter()  # 아이템 → {자리 키: 자리}
def put(i, kind, m, x, y, job, lv, memo, why):
    k = (kind, m, x, y)
    for o in SP[i]:
        if o[0] == kind and o[1] == m and abs(o[2] - x) < .35 and abs(o[3] - y) < .35:
            if memo and not SP[i][o][6]: SP[i][o][6] = memo
            return
    SP[i][k] = [kind, zone(m), x, y, job, lv, memo]; WHY[why] += 1; SRC[i].add(why)
SRC = collections.defaultdict(set)
JOBG = {'0': '광부', '1': '광부', '2': '원예가', '3': '원예가'}

# ---------- 1 채집 ----------
BASE = collections.defaultdict(list)
for b, r in GB.items():
    if r['GatheringType'] in JOBG:
        for k in range(8):
            g = GI.get(r[f'Item[{k}]'])
            if g and r[f'Item[{k}]'] != '0': BASE[g['Item']].append(b)
PTS = collections.defaultdict(list)
for p, r in GP.items(): PTS[r['GatheringPointBase']].append(p)
LEV = collections.defaultdict(set)  # 채집 자리 묶음 → 의뢰
rt = {k: [r[f'GatheringPoint[{j}]'] for j in range(12) if r[f'GatheringPoint[{j}]'] != '0'] for k, r in GR.items()}
lvOf = collections.defaultdict(list)
for l, r in LE.items():
    if l in LVK and clean(LVK[l]['Name']) and not BAD.search(clean(LVK[l]['Name'])): lvOf[r['DataId']].append(l)
for g, r in GL.items():
    for k in range(4):
        for p in rt.get(r[f'Route[{k}]'], []):
            if p in GP: LEV[GP[p]['GatheringPointBase']] |= set(lvOf[g])
IQ = collections.defaultdict(set)
for q, s in QI.items():
    for i in s: IQ[i].add(q)
def qlocs(q):
    for k in range(24):
        for j in range(8):
            v = Q[q].get(f'TodoParams[{k}].ToDoLocation[{j}]', '0'); l = v != '0' and level(v)
            if l: yield l
ILV = collections.defaultdict(set); NOMAP = {}
# 지도에 적힌 땅 이름 → (지도, x, y) · 낚시터 이름 → (지도, x, y, 레벨, 작살)
MARK = collections.defaultdict(list); FNAME = collections.defaultdict(list); FIELD = {}
for t, r in TTE.items():
    if r['TerritoryIntendedUse'] == '1' and mapok(r['Map']): FIELD[r['Map']] = t   # 바깥 지역만
for m in FIELD:
    c = (int(MPE[m]['SizeFactor']) or 100) / 100
    for k in MK.get(MP[m]['MapMarkerRange'], []):
        n = pn(k['PlaceName{Subtext}'])
        if len(n) > 1: MARK[n].append((m, round((float(k['X']) / 2048 * 41 / c + 1) * 10) / 10, round((float(k['Y']) / 2048 * 41 / c + 1) * 10) / 10))
SN = en('SpearfishingNotebook')
for T0, sp in ((FS, 0), (SN, 1)):
    for r in T0.values():
        t = TTE.get(r['TerritoryType']); m = t and t['Map']; n = pn(r['PlaceName'])
        if m in FIELD and n:
            c = (int(MPE[m]['SizeFactor']) or 100) / 100; f = lambda v: round((float(v) / 2048 * 41 / c + 1) * 10) / 10
            FNAME[n].append((m, f(r['X']), f(r['Y' if sp else 'Z']), int(r['GatheringLevel']), sp))
# 우호부족 · 직업 납품 퀘스트: 목표 글이 직업마다 「땅 이름에서 … 캐기」 로 적힘 → 아이템마다 그 글
PHR = collections.defaultdict(set)
for q in QI:
    s = Q[q]['QuestClassJobSupply']
    if s == '0': continue
    p = os.path.join(D, 'qt', Q[q]['Id'] + '.csv'); w = collections.defaultdict(set)
    for r in rows(p) if os.path.exists(p) else []:
        if len(r) > 2 and '_TODO_' in r[1]:
            for a in re.finditer(r'Equal\(IntegerParameter\(4\),(\d+)\)\)><If\(LessThan[^>]*>([^<]*)<Sheet\(Item,[^>]*/>(?:<13>[0-9A-F]*</13>)?([^<]*)', r[2]): w[a[1]].add((a[2].strip(), a[3].strip()))
    for k, r in QS.items():
        if k.split('.')[0] == s and r['Item'] in I and r['Item'] != '0':
            for a in w.get(str(int(r['ClassJobCategory']) - 1), ()): PHR[r['Item']].add((q,) + a)
def named(T0, t):
    n = max((n for n in T0 if n in t), key=len, default=''); return n, T0.get(n, [])
def baseMap(b, i):
    """채집 자리의 지도 (번호, 근거)"""
    ts = {TTE[GP[p]['TerritoryType']]['Map'] for p in PTS[b] if GP[p]['TerritoryType'] not in ('0', '1') and GP[p]['TerritoryType'] in TTE}; ts = {m for m in ts if mapok(m)}
    if len(ts) == 1: return ts.pop(), '채집'
    x, z = float(XG[b]['X']), float(XG[b]['Y']); c = []
    for l in LEV[b]:
        p = level(LE[l]['LevelStart'])
        if p: c.append((((p[3] - x) ** 2 + (p[4] - z) ** 2) ** .5, p[2], '의뢰'))
    for q in IQ[i]:
        for p in qlocs(q): c.append((((p[3] - x) ** 2 + (p[4] - z) ** 2) ** .5, p[2], '퀘스트 목표'))
    c = sorted(c)
    if c and c[0][0] < 200: return c[0][1], c[0][2]
    c = set()
    for q, t, v in PHR[i]:
        for m, mx, my in named(MARK, t)[1]:
            a, z2 = xy(m, x, z); c.add((((a - mx) ** 2 + (z2 - my) ** 2) ** .5, m))
    c = sorted(c)  # 글에 적힌 땅 이름에서 지도 눈금 9 안쪽이고, 그런 지도가 하나뿐
    return (c[0][1], '땅 이름') if c and c[0][0] < 9 and len({m for d, m in c if d < 9}) == 1 else (None, c[:1])
W = {}
for f in os.listdir(os.path.join(R, 'data/wiki')):
    if re.match(r'w-\d+\.json$', f): W.update(J('data/wiki/' + f))
has = lambda i: any((W.get(i) or {}).get(k) for k in 'grsx')   # 사이트에 얻는 곳이 이미 있음
OLD = re.compile(r'^제[23]차 부흥용')   # 지금은 갈 수 없는 옛 디아뎀 채집물
want = lambda i: bool(name(i)) and (int(i) >= 2000000 or not has(i)) and not OLD.match(name(i))
for i, bs in BASE.items():
    if not (int(i) >= 2000000 or i in I) or not want(i): continue
    for b in dict.fromkeys(bs):
        ILV[i] |= LEV[b]
        if b not in XG: NOMAP.setdefault(i, []).append('좌표 없음'); continue
        m, why = baseMap(b, i)
        if not m: NOMAP.setdefault(i, []).append('지도를 못 정함'); continue
        x, y = xy(m, XG[b]['X'], XG[b]['Y'])
        if int(i) < 2000000 and not IQ[i] and m not in ix: continue
        put(i, 'g', m, x, y, JOBG[GB[b]['GatheringType']], int(GB[b]['GatheringLevel']), '', '1 ' + why)
# 의뢰 채집물 가운데 다른 아이템과 한 자리에서 나오는 것 (RequiredItem)
for g, r in GL.items():
    for k in range(4):
        i = r[f'RequiredItem[{k}]']
        if i != '0' and nmE(i): ILV[i] |= set(lvOf[g])
# 낚시
for k, r in FS.items():
    for j in range(10):
        i = r[f'Item[{j}]']
        if i in ('0', '') or not (i in I or i in E) or not want(i) or not IQ[i]: continue
        t = TTE.get(r['TerritoryType']); m = t and t['Map']
        if m and mapok(m) and r['TerritoryType'] not in ('0', '1'):
            c = (int(MPE[m]['SizeFactor']) or 100) / 100; f = lambda v: round((float(v) / 2048 * 41 / c + 1) * 10) / 10
            put(i, 'f', m, f(r['X']), f(r['Z']), '어부', int(r['GatheringLevel']), '', '1 낚시터')

# 우호부족 납품 퀘스트의 목표 자리 넷 = [맡긴 사람, 광부 자리, 원예가 자리, 어부 자리] — 이미 찾은 채집 자리로 순서를 확인하고 씀
def four(q): l = [level(Q[q].get(f'TodoParams[0].ToDoLocation[{j}]', '0')) for j in range(8)]; l = [p for p in l if p]; return l if len(l) == 4 else None
okf = [0, 0]
for i, l in PHR.items():
    for q, t, v in l:
        f = four(q)
        for g in SP.get(i, {}).values():
            if f and g[0] == 'g' and len(SP[i]) == 1:
                p = f[1 if g[4] == '광부' else 2]; o = f[2 if g[4] == '광부' else 1]; a, b2, c = xy(p[2], p[3], p[4]), xy(o[2], o[3], o[4]), (g[2], g[3])
                okf[0 if math.dist(a, c) <= 1.5 and (math.dist(a, b2) < 1 or math.dist(a, c) < math.dist(b2, c)) else 1] += 1
must(okf[0] > 40 and okf[1] <= okf[0] * .03, f'납품 퀘스트 목표 순서 {okf}'); FOUR = okf
for i, l in PHR.items():
    if not want(i): continue
    for q, t, v in l:
        if re.match(r'낚|잡|작살', v):
            sp = 1 if re.match(r'작살', v) else 0; n, c = named(FNAME, t); c = [e for e in c if e[4] == sp]
            near = {p[2] for p in qlocs(q)}; c = [e for e in c if e[0] in near] or c
            if c and len({e[0] for e in c}) == 1:
                for e in c[:1]: put(i, 'f', e[0], e[1], e[2], '어부', LVL[q], '작살' if sp else '', '1 낚시터 이름')
            elif four(q): p = four(q)[3]; put(i, 'f', p[2], *xy(p[2], p[3], p[4]), '어부', LVL[q], '작살' if sp else '', '1 어부 자리')
            else: NOMAP.setdefault(i, []).append('낚시터를 못 정함: ' + t)

# ---------- 2 · 3 퀘스트 목표 · 일지 ----------
def spots(q, k):
    o = []; seen = set()
    for j in range(8):
        v = Q[q].get(f'TodoParams[{k}].ToDoLocation[{j}]', '0'); l = v != '0' and level(v)
        if l and (l[2], l[3], l[4]) not in seen: seen.add((l[2], l[3], l[4])); o.append(l)
    return o
def exact(q, eobj, area):
    """목표 자리가 넓은 원일 때: 그 퀘스트의 물체 가운데 이름이 같고 그 원 가까이(160) 있는 것들의 진짜 자리"""
    n = sing(EO, eobj); o = []
    if not n: return o
    for i, a in PRM[q]:
        if 'EOBJ' in i and sing(EO, a) == n:
            for l in BYOBJ.get(a, []):
                p = level(l)
                if p and any(p[2] == s[2] and ((p[3] - s[3]) ** 2 + (p[4] - s[4]) ** 2) ** .5 < 160 for s in area) and p not in o: o.append(p)
    return o
def person(s, q):
    m = re.search(r'\{p(\d+)\}', s); return sing(NP, m[1]) if m else ''
def active(q, k):
    """목표 k 가 떠 있는 동안의 일지 글"""
    s = Q[q].get(f'TodoParams[{k}].ToDoCompleteSeq', '0'); return SEQT.get((q, SEQN[q].index(int(s)) + 1), '') if s != '0' and int(s) in SEQN[q] else ''
SEQT = {}; SEQN = {}
BSET = {sing(BN, i) for i in BN} - {''}
def mobname(s):
    """글에 이름을 그대로 적은 마물: 「○○ 처치」 「○○에게서」 바로 앞 낱말들이 마물 이름 표에 있을 때만"""
    for m in re.finditer(r"([가-힣A-Za-z0-9 ]{2,24}?)['’」]?(?:에게서|한테서|으로부터|로부터|부터|[을를])? ?(?=처치|토벌|쓰러|물리|사냥|$|[\s{])", s):
        w = m[1].split()
        for k in range(len(w)):
            n = ' '.join(w[k:])
            if n in BSET and re.match(r"['’」]?(?:에게서|한테서|으로부터|로부터|부터|[을를]? ?(?:처치|토벌|쓰러|물리|사냥))", s[m.end(1):]): return n
    return ''
def jmob(q, k, i):
    """일지에서 그 아이템 바로 앞에 적힌 마물 이름"""
    for x in re.split(r'(?<=[다자])[.!]\s*', active(q, k)):
        if '{i%s}' % i in x:
            n = [sing(BN, b) for b in re.findall(r'\{b(\d+)\}', re.split(r'\{i\d+\}', x[:x.index('{i%s}' % i)])[-1])]
            return ' · '.join(dict.fromkeys(v for v in n if v)) if len(n) < 4 else ''
    return ''
def place(i, q, k, seg, why, verb='', ctx=''):
    """목표 하나 → 자리"""
    seg = re.sub(r'(적|마물|사람)[의들이가 ]*방해[를을]? ?(물리치|처치하|무찌르|뿌리치)\w*', '', seg)
    L = spots(q, k); lv = LVL[q]; body = [p for p in L if p[0] == '8']; area = [p for p in L if p[0] in ('51', '45', '49')]
    mob = re.search(r'\{b(\d+)\}(?=[^{]*(토벌|처치|쓰러뜨|쓰러트|물리|사냥|제압|잡아|잡고|해치|습격|무찌|한테서|에게서|로부터|부터|이 떨|가 떨|을 떨|의 ))', seg) or (re.search(r'\{b(\d+)\}', seg) if re.search(r'처치|토벌|쓰러뜨|쓰러트', seg) else None)
    fight = re.search(r'마물|토벌|처치|쓰러뜨|쓰러트|물리치|무찌르', seg)
    if re.search(FISHV, verb or seg) and area:
        for p in area: put(i, 'f', p[2], *xy(p[2], p[3], p[4]), '어부', lv, '', why)
        return True
    if (mob or fight) and area:
        for p in area: put(i, 'm', p[2], *xy(p[2], p[3], p[4]), '', lv, sing(BN, mob[1]) if mob else mobname(seg) or jmob(q, k, i), why)
        return True
    give = re.search(r'[^}]에게서|[^}]한테서|께서|주는|에게 .*받|한테 .*받', seg) or not area
    if body and give:
        if len({p[1] for p in body}) > 1 and len({sing(NP, p[1]) for p in body}) > 1: # 자리가 여럿이면 글에 이름이 적힌 사람만
            t = seg + ' ' + (ctx or active(q, k)); body = [p for p in body if any(len(w) > 1 and w in t for w in [sing(NP, p[1])] + sing(NP, p[1]).split()[-1:])]
            if not body: return False
        body = body[:4]
        for p in body: put(i, 'n', p[2], *xy(p[2], p[3], p[4]), '', lv, sing(NP, p[1]), why)
        return True
    if area and re.search(r'[^}](에게서|한테서|으로부터|부터 )', seg) and not body: # 자리는 있는데 사람이 없음 = 마물에게서
        ac = actor(q, seg, {p[2] for p in area})
        if ac:
            p = min((a[1] for a in ac), key=lambda e: min((e[3] - s[3]) ** 2 + (e[4] - s[4]) ** 2 if e[2] == s[2] else 9e9 for s in area)); put(i, 'n', p[2], *xy(p[2], p[3], p[4]), '', lv, ac[0][0], why)
        else:
            for p in area: put(i, 'm', p[2], *xy(p[2], p[3], p[4]), '', lv, mobname(seg) or jmob(q, k, i), why)
        return True
    if area and not re.search(r'[^}](에게서|한테서|께서)|주는 ', seg):
        e = re.search(r'\{e(\d+)\}', seg); jr = active(q, k)
        if not e and all(p[0] != '45' for p in area): # 목표 글에 방법이 없으면 일지에서: 마물을 잡으라는 말이 있으면 마물
            f = [x for x in re.split(r'(?<=[다자])[.!]\s*', jr) if '{i%s}' % i in x]; f = f[0] if f else ''
            if re.search(r'처치하[여고]|처치해|토벌하|쓰러뜨|쓰러트|사냥[해하]|물리치고|무찔러|\}(에게서|한테서|부터)', re.sub(r'방해[를을]? ?(물리치|처치하)', '', re.sub(r'\{e\d+\}(에게서|한테서|부터)', '', f))):
                for p in area: put(i, 'm', p[2], *xy(p[2], p[3], p[4]), '', lv, jmob(q, k, i) or mobname(f), why)
                return True
            e = e or re.search(r'\{e(\d+)\}', f)
        pts = [p for p in area if p[0] == '45'] or (exact(q, e[1], area) if e else [])
        for p in (pts or area)[:8]: put(i, 'o', p[2], *xy(p[2], p[3], p[4]), '', lv, (sing(EO, p[1]) if p[0] == '45' else '') or (sing(EO, e[1]) if e else ''), why)
        return True
    return False
def actor(q, t, maps):
    """글에 이름이 적힌 이 퀘스트의 사람 → (이름, 자리)"""
    o = []
    for a in {a for i, a in PRM[q] if i.startswith('ACTOR') and len(a) == 7 and a[0] == '1'}:
        n = sing(NP, a)
        if len(n) > 1 and n in t:
            for l in BYNPC.get(a, []):
                p = level(l)
                if p and (not maps or p[2] in maps): o.append((n, p))
    o.sort(key=lambda e: -len(e[0])); return [e for e in o if e[0] == o[0][0]]
GOT = r'손에 넣었|손에 넣은|입수했|입수하였|얻었|얻어냈|획득했|발견했|찾았|찾아냈|회수했|주웠|되찾았|모았|확보했|수집했|뽑았|수거했|건져|캤|훔쳐|빼앗았|탈환했|탈취했|구했'
TAKE = r'받았|건네받|넘겨받|맡았|받아|건네주었|건네줬|내주었|주었다|건넸다|맡겼'
NOTE = collections.defaultdict(list)
for q, its in QI.items():
    T, S = qtext(q); nl = sorted(((name(i), i) for i in its if int(i) >= 2000000 and len(name(i)) > 2), key=lambda a: -len(a[0]))
    nl = [a for a in nl if sum(b[0] == a[0] for b in nl) == 1]
    seqs = sorted({int(Q[q][f'TodoParams[{k}].ToDoCompleteSeq']) for k in T if Q[q].get(f'TodoParams[{k}].ToDoCompleteSeq', '0') != '0'}); done = set()
    SEQN[q] = seqs
    for n in S: SEQT[q, n] = ' '.join(norm(S[n], nl))
    for k, t in sorted(T.items()):
        for seg in norm(t, nl):
            for m in re.finditer(r'\{i(\d+)\}', seg):
                i = m[1]; IQ[i].add(q)
                if not want(i): continue
                rest = re.sub(r'^(?:[을를도와과]|\s|,|및|\{i\d+\}|\d+개|\'|"|」)+', '', seg[m.end():]); v = re.match(r'[^\s,]+', rest); v = v[0] if v else ''
                if not re.match(ACQ, v) and not re.match(r'전부 (?:' + ACQ + ')', rest): continue
                fn = '돌발 임무' in seg and re.search(r'["“](.{3,40}?)["”]', seg)
                if fn: SP[i][('e', fn[1])] = ['e', 0, 0, 0, '', LVL[q], fn[1]]; WHY['2 돌발 임무'] += 1; SRC[i].add('2 돌발 임무'); done.add(i); continue
                if '돌발 임무' in seg: NOTE[i].append('돌발 임무 보상'); continue
                dn = re.search(r"['‘\"“]([^'’\"”]{3,30})['’\"”][을를]? 공략", seg[:m.start()])
                if dn:
                    SP[i][('d', dn[1])] = ['d', 0, 0, 0, '', LVL[q], dn[1]]; WHY['2 임무'] += 1; SRC[i].add('2 임무'); done.add(i); continue
                pre = seg[:m.start()] + ' ' + rest
                if any(s[0] == 'g' for s in SP[i].values()) and re.match(r'채집|채굴|벌채|캐기|입수', v): done.add(i); continue
                if place(i, q, k, pre, '2 퀘스트 목표', v): done.add(i)
                else: NOTE[i].append('목표에 자리가 없음')
    # 일지: 단계 n 의 글에 「손에 넣었다/받았다」가 처음 나오면 바로 앞 단계 목표에서 얻은 것
    seen = set()
    for n in sorted(S):
        if n == 0: continue
        s = ' '.join(norm(S[n], nl))
        for i in dict.fromkeys(re.findall(r'\{i(\d+)\}', s)):
            if i in seen: continue
            seen.add(i); IQ[i].add(q)
            if i in done or not want(i) or int(i) < 2000000 or any(x[0] in 'gf' for x in SP[i].values()): continue
            sent = [x for x in re.split(r'(?<=다)[.!]\s*', s) if '{i%s}' % i in x][0]; tail = sent.split('{i%s}' % i, 1)[1]
            got, take = re.search(GOT, tail), re.search(TAKE, tail)
            if not got and not take or re.search(r'해달라|해 달라|달라고|부탁|의뢰', tail[:(got or take).start()]): continue
            if n == 1: # 퀘스트를 받을 때: 준 사람 = 퀘스트를 주는 사람
                p = level(Q[q]['IssuerLocation'])
                if p and take and (not got or take.start() < got.start()) and p[0] == '8' and '모험가' not in sent: put(i, 'n', p[2], *xy(p[2], p[3], p[4]), '', LVL[q], sing(NP, p[1]), '3 일지'); done.add(i)
                continue
            if n - 2 >= len(seqs): continue
            ks = [k for k in T if Q[q].get(f'TodoParams[{k}].ToDoCompleteSeq') == str(seqs[n - 2])]
            if take and not got: # 「아무개에게 … 받았다」 : 그 사람이 앞 단계 목표가 있는 지도에 서 있음
                w = re.search(r'(.{2,24}?)[\'’」]?(?:에게서|한테서|에게|한테|(?:으)?로부터)\s*(?:[^{}]{0,10})$', sent.split('{i%s}' % i, 1)[0]); mp = {p[2] for k in ks for p in spots(q, k)}
                gap = sent.split('{i%s}' % i, 1)[0][w.end(1):] if w else ''
                if w and mp and re.match(r'받았|건네받|넘겨받', tail[take.start():]) and not re.search(r'전[할달해]|건[넬네]|줄|보낼', gap):
                    ac = [e for e in actor(q, w[1], mp) if w[1].rstrip("'’」 ").endswith(e[0])]
                    if ac:
                        c = [p for k in ks for p in spots(q, k)]; ac.sort(key=lambda e: min((e[1][3] - p[3]) ** 2 + (e[1][4] - p[4]) ** 2 if e[1][2] == p[2] else 9e9 for p in c)); p = ac[0][1]
                        put(i, 'n', p[2], *xy(p[2], p[3], p[4]), '', LVL[q], ac[0][0], '3 일지 (사람)'); done.add(i); continue
            if len(ks) != 1: NOTE[i].append('어느 목표에서 얻는지 갈림'); continue
            seg = ' '.join(norm(T[ks[0]], nl)); L = spots(q, ks[0]); npc = L and all(p[0] == '8' for p in L)
            if re.search(r'전달|건네|납품|돌려주', seg) and not take: continue
            if npc and not take: NOTE[i].append('일지로는 준 사람을 못 정함'); continue
            if npc or not take:
                if place(i, q, ks[0], seg, '3 일지', ctx=sent): done.add(i)
                else: NOTE[i].append('일지로는 준 사람을 못 정함')

    # 받자마자 첫 목표가 「… 전달 · 사용」 하나뿐이고 일지에 구해 오라는 말이 없음 → 퀘스트를 줄 때 같이 준 것
    if seqs and S.get(1):
        ks = [k for k in T if Q[q].get(f'TodoParams[{k}].ToDoCompleteSeq') == str(seqs[0])]; s1 = ' '.join(norm(S[1], nl)); p = level(Q[q]['IssuerLocation'])
        if len(ks) == 1 and p and p[0] in ('8', '45') and not re.search(r'찾[아으자]|모으|모아|얻|입수|손에 넣|구해|구하|처치|토벌|되찾|받아|받은 뒤|채집|캐|낚|주워|회수|훔|빼앗', s1):
            for seg in norm(T[ks[0]], nl):
                for i in re.findall(r'\{i(\d+)\}', seg):
                    if i not in done and want(i) and int(i) >= 2000000 and not SP.get(i) and re.search(r'\{i%s\}[^{]*(전달|배달|건네|보여|사용|설치|놓기|주기)|\{i%s\}(, \{| 및 \{)' % (i, i), seg):
                        put(i, 'n' if p[0] == '8' else 'o', p[2], *xy(p[2], p[3], p[4]), '', LVL[q], sing(NP if p[0] == '8' else EO, p[1]), '3 받을 때'); done.add(i)

# ---------- 4 전투 의뢰 ----------
for b, r in BL.items():
    for k in range(8):
        i, n = r[f'LeveData[{k}].ItemsInvolved'], r[f'LeveData[{k}].BNpcName']
        if i in ('', '0') or not nmE(i): continue
        for l in lvOf[b]:
            ILV[i].add(l); p = level(LE[l]['LevelStart'])
            if p and sing(BN, n) and int(r[f'LeveData[{k}].ItemDropRate'] or 0) > 0: put(i, 'm', p[2], *xy(p[2], p[3], p[4]), '', int(LE[l]['ClassJobLevel']), sing(BN, n), '4 전투 의뢰')

# ---------- 쓰기 ----------
a = J('data/find/a.json')['q']; QA = set(map(str, und(a['i']))); LJ = ko('LeveAssignmentType')
out = {'v': 1, 'Z': {}, 'Q': {}, 'L': {}, 'I': []}; none = []; ORD = 'gfmoden'
ids = sorted({i for i in set(SP) | set(IQ) | set(ILV) if (i in E or i in I) and want(i)}, key=int)
for i in ids:
    s = sorted(SP.get(i, {}).values(), key=lambda e: ORD.index(e[0])); q = sorted(IQ[i], key=int); l = sorted(ILV[i], key=int)
    if not s: none.append(i); continue
    row = [int(i), name(i), icon(i), [int(x) for x in q[:12]], s[:12]]
    if l: row.append([int(x) for x in l])
    out['I'].append(row)
    for x in q[:12]:
        if x not in QA: out['Q'][x] = [QN[x], LVL[x]]
    for x in l: out['L'][x] = [clean(LVK[x]['Name']), int(LE[x]['ClassJobLevel']), clean(LJ[LE[x]['LeveAssignmentType']]['Name'])]
zs = {str(e[1]) for r in out['I'] for e in r[4] if e[1]}; out['Z'] = {k: v for k, v in Z.items() if k in zs}
XZ = J('data/wiki/ix.json')['Z']; out['N'] = {k: (XZ.get(k) or Z[k])[0] for k in sorted(zs, key=int)}   # 지역키 → 지역 이름
txt = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
c = collections.Counter(e[0] for r in out['I'] for e in r[4]); ci = collections.Counter(k for r in out['I'] for k in {e[0] for e in r[4]})
print('아이템', len(out['I']), '· 퀘스트 전용', sum(r[0] >= 2000000 for r in out['I']), '· 일반', sum(r[0] < 2000000 for r in out['I']), '· 종류마다 아이템', dict(ci), '· 자리', dict(c), '· 새 지역', len(out['Z']), '· 의뢰', len(out['L']))
print('납품 퀘스트 목표 순서 확인 (맞음, 어긋남)', FOUR); print('찾은 방법마다 자리', dict(WHY), '· 크기', len(txt.encode()), '· 못 찾아 뺀 것: 퀘스트 전용', sum(int(i) >= 2000000 for i in none), '· 일반(퀘스트에 쓰이는 것)', sum(int(i) < 2000000 and bool(IQ[i]) for i in none))
if REPORT:
    for i in none: print('  빠짐', i, name(i), '|', ' / '.join(dict.fromkeys(NOTE.get(i, []) + NOMAP.get(i, []))) or '글에 얻는 곳이 안 적힘', '|', ' · '.join(QN[q] for q in sorted(IQ[i], key=int)[:2]))
else:
    with open(os.path.join(R, 'data/find/ev.json'), 'w', encoding='utf-8') as f: f.write(txt)
if os.environ.get('QI_DEBUG'): json.dump({i: sorted(v) for i, v in SRC.items()}, open(os.environ['QI_DEBUG'], 'w'))
