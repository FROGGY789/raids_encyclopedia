#!/usr/bin/env python3
"""패션체크 장비 자료 만들기 → data/hw/fc-items-<부위>.json · data/hw/fc-meta.json

  python3 -I tools/fc-items-build.py <한섭 CSV 폴더> <공개 자료 폴더> [--dry]

  (패치 뒤 다시 돌린다. 두 폴더는 새 폴더에 받아 두고 믿지 않는 자료로 읽는다 · --dry 는 세기만 하고 안 씀)

  한섭 CSV 폴더 (https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/<시트>.csv)
    Item · SpecialShop · GilShop · GilShopItem · Recipe · RecipeLevelTable · ClassJob · ENpcBase · ENpcResident · Level · Map
    TerritoryType · PlaceName · TopicSelect · CustomTalk · PreHandler · InclusionShop · InclusionShopCategory · InclusionShopSeries
    FateShop · GCShop · GCScripShopItem · GCScripShopCategory · Achievement · Quest · QuestClassJobReward · JournalGenre · JournalCategory
    ContentFinderCondition · ContentType · TomestonesItem · BNpcName · Fate · RetainerTask · RetainerTaskRandom · SubmarineExploration
    AirshipExplorationPoint · PvPSeries · FashionCheckWeeklyTheme · FashionCheckThemeCategory
  공개 자료 폴더 (https://raw.githubusercontent.com/ffxiv-teamcraft/ffxiv-teamcraft/staging/libs/data/src/lib/json/<이름>.json)
    npcs (NPC 자리 — 한섭 Level 시트에 없는 NPC 만) · instance-sources · loot-sources · drop-sources · venture-sources · voyage-sources
    fate-sources · quest-sources · desynth · mogstation-sources · deprecated-items · monsters
    + ../extracts/extracts.json (상점을 여는 NPC — 한섭 시트로 못 이은 상점만)

  지어내지 않는다:
    - 이름(템 · 재화 · NPC · 지역 · 임무 · 퀘스트 · 업적 · 돌발 · 몬스터)은 전부 한섭 시트에서 번호로 맞춘다. 한섭에 없는 번호는 버린다.
    - 상점 · 교환 · 제작 · 군표 · 퀘스트 · 업적 · PvP 시리즈 보상은 한섭 시트 값 그대로.
    - 던전 · 토벌전 · 레이드 상자, 상자를 열면 나오는 템, 몬스터 · 돌발 · 리테이너 · 탐사 · 유료 상점은 게임 클라이언트 시트에 없어
      공개 자료에서 아이템 번호로 딱 맞는 것만 쓴다 (이름으로 짐작하지 않음).
    - 근거가 없는 템은 얻는 곳을 비워 둔다 (화면: 「얻는 곳 확인 중」).

  아이템 한 줄: [번호, 이름, 아이콘, 장비 레벨, [얻는 곳 …]]
    ['g', 값, NPC, 다른 곳 수]                상점          ['c', 직업, 레벨]            제작
    ['x', 재화, 개수, NPC, 다른 곳 수, 재화2, 개수2 …]  교환 (재화는 c 표: [이름, 아이콘, [나오는 임무 — 6곳까지만]] · 개수 0 = 그냥 받음)
    ['d', [임무 …], 전체 수]                  임무 상자 (meta.ic: [이름, 종류])
    ['q', 퀘스트, NPC]  ['e', 퀘스트, NPC]    퀘스트 보상 · 시즌 이벤트 퀘스트 (meta.qu)
    ['a', 업적]                               업적 보상 (meta.ac)
    ['b', 몬스터, 전체 수]  ['f', 돌발, 전체 수]   몬스터 · 돌발 임무 (meta.mo · meta.fa: [이름, 지역])
    ['v', 탐색, 전체 수]  ['y', 종류(0 비공정 · 1 잠수함), 해역, 전체 수]   리테이너 · 탐사 (meta.ve · meta.vo)
    ['t', 지도 템, 전체 수]                   보물지도 (c 표)
    ['k', 상자 템, [상자를 얻는 곳]]          상자를 열면 나옴 (c 표)
    ['r', 템]                                 분해 (c 표)
    ['p', 시리즈, 단계]                       PvP 시리즈 보상
    ['o', 종류]                               보충 표의 그 밖 (tools/fc-items-extra.py 의 종류 글자 · none = 글로벌 게임에서 안 쓰는 칸)
    '$' 유료 상점 · 'z' 지금은 얻을 수 없음 · 'm' 장터 가능 · 'u' 거래 불가
  NPC: meta.np [이름, 지역, X, Y, 이벤트(1 = 시즌 이벤트 때만)] — X 가 0 이면 자리 모름
"""
import csv, sys, json, os, re, collections

csv.field_size_limit(10 ** 9)
KO, PUB = sys.argv[1], sys.argv[2]
DRY = '--dry' in sys.argv
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'hw')


def sheet(n):
    with open(f'{KO}/{n}.csv', encoding='utf-8-sig', newline='') as f:
        r = csv.reader(f); next(r); h = next(r); next(r)
        return {x: i for i, x in enumerate(h) if x}, [row for row in r]


def pub(n):
    p = f'{PUB}/{n}.json'
    if not os.path.exists(p): print('  (공개 자료 없음:', n, ')'); return {}
    with open(p, encoding='utf8') as f: return json.load(f)


def num(v):
    try: return int(float(v))
    except Exception: return 0


clean = lambda s: re.sub(r'<[^>]*>|[\ue000-\uf8ff\u200b-\u200f\u00ad]', '', s or '').strip()

# ---------- 아이템 ----------
IH, rows = sheet('Item'); H = IH
ITEM = {num(r[0]): r for r in rows if r[IH['Name']]}
iname = lambda i: clean(ITEM[i][IH['Name']])
SLOT = {3: 'head', 4: 'body', 15: 'body', 16: 'body', 19: 'body', 20: 'body', 21: 'body', 22: 'body', 23: 'body', 5: 'hands',
        7: 'legs', 18: 'legs', 8: 'feet', 9: 'ears', 10: 'neck', 11: 'wrist', 12: 'ring'}
SL = ('head', 'body', 'hands', 'legs', 'feet', 'ears', 'neck', 'wrist', 'ring')
GEAR = {i: SLOT[num(r[H['EquipSlotCategory']])] for i, r in ITEM.items() if num(r[H['EquipSlotCategory']]) in SLOT}

# ---------- 지역 · 지도 ----------
H, rows = sheet('PlaceName'); PLACE = {num(r[0]): clean(r[H['Name']]) for r in rows}
H, rows = sheet('Map')
MAP = {num(r[0]): (num(r[H['SizeFactor']]) or 100, num(r[H['Offset{X}']]), num(r[H['Offset{Y}']]), num(r[H['PlaceName']]), num(r[H['TerritoryType']])) for r in rows}
H, rows = sheet('TerritoryType')
TERR = {num(r[0]): (num(r[H['Map']]), num(r[H['TerritoryIntendedUse']]), num(r[H['PlaceName']])) for r in rows}


def mapxy(m, x, z):
    sf, ox, oy = MAP[m][:3]; c = sf / 100.0
    f = lambda v, o: round((41.0 / c) * (((v + o) * c + 1024.0) / 2048.0) + 1.0, 1)
    return f(x, ox), f(z, oy)


# ---------- NPC 자리: 한섭 Level 시트 → 없으면 공개 자료(지도 번호 · 좌표) ----------
H, rows = sheet('ENpcResident'); NPCN = {num(r[0]): clean(r[H['Singular']]) for r in rows if r[H['Singular']]}
H, rows = sheet('Level')
NPOS, LEVEL = {}, {}
for r in rows:
    m = num(r[H['Map']]); t = num(r[H['Territory']])
    if m not in MAP: continue
    LEVEL[num(r[0])] = (m, t, float(r[H['X']]), float(r[H['Z']]))
    if num(r[H['Type']]) == 8: NPOS.setdefault(num(r[H['Object']]), (m, t) + mapxy(m, float(r[H['X']]), float(r[H['Z']])))
PN = pub('npcs'); nLv = len(NPOS); FEST = {}
for k, v in PN.items():
    i = num(k)
    if v.get('festival'): FEST[i] = num(v['festival'])
    p = v.get('position')
    if i in NPOS or not p or num(p.get('map')) not in MAP: continue
    m = num(p['map']); NPOS[i] = (m, MAP[m][4], round(float(p['x']), 1), round(float(p['y']), 1))
print(f'NPC 자리: 한섭 Level {nLv} · 공개 자료로 더함 {len(NPOS) - nLv}')
del PN

NP, NPI = [], {}


def npc(i):
    """meta.np 번호 (이름이 한섭에 없으면 -1)"""
    if i not in NPCN: return -1
    if i not in NPI:
        p = NPOS.get(i); z = PLACE.get(MAP[p[0]][3], '') if p else ''
        if not z and i in XZONE: z, p = XZONE[i][0], (0, 0) + tuple(XZONE[i][1:])
        NPI[i] = len(NP); NP.append([NPCN[i], z, p[2] if p and z else 0, p[3] if p and z else 0] + ([1] if FEST.get(i) else []))
    return NPI[i]


def nrank(i):
    """가장 일반적인 한 곳 고르기: 자리 아는 곳 → 늘 있는 NPC → 도시(거점) → 필드 → 그 밖 · 같으면 번호 작은 NPC"""
    p = NPOS.get(i)
    use = TERR.get(p[1], (0, 99))[1] if p else 99
    return (0 if p or i in XZONE else 1, 1 if FEST.get(i) else 0, 0 if use == 0 else 1 if use == 1 else 2, i)


# ---------- 상점을 여는 NPC ----------
H, rows = sheet('TopicSelect'); TOPIC = {num(r[0]): [num(r[H[f'Shop[{j}]']]) for j in range(10)] for r in rows}
H, rows = sheet('PreHandler'); PREH = {num(r[0]): num(r[H['Target']]) for r in rows}
H, rows = sheet('CustomTalk')
CTALK = {num(r[0]): [num(r[H[f'Script{{Arg}}[{j}]']]) for j in range(30)] + [num(r[H['SpecialLinks']])] for r in rows}
H, rows = sheet('CustomTalkNestHandlers')
for r in rows: CTALK.setdefault(num(r[0].split('.')[0]), []).append(num(r[H['NestHandler']]))
H, rows = sheet('InclusionShopSeries'); ISER = collections.defaultdict(list)
for r in rows: ISER[num(r[0].split('.')[0])].append(num(r[H['SpecialShop']]))
H, rows = sheet('InclusionShopCategory'); ICAT = {num(r[0]): num(r[H['InclusionShopSeries']]) for r in rows}
H, rows = sheet('InclusionShop'); INCL = {num(r[0]): [num(r[H[f'Category[{j}]']]) for j in range(30)] for r in rows}
H, rows = sheet('FateShop'); FSHOP = {num(r[0]): [num(r[H[f'SpecialShop[{j}]']]) for j in range(3)] for r in rows}
H, rows = sheet('GCShop'); GCSHOP = {num(r[0]): num(r[H['GrandCompany']]) for r in rows}
isGil = lambda v: 262144 <= v < 262144 + 65536
isSp = lambda v: 1769472 <= v < 1769472 + 65536


def expand(v, out, d=0):
    if d > 4 or not v: return
    if isGil(v) or isSp(v) or v in GCSHOP: out.add(v)
    elif v in TOPIC:
        for x in TOPIC[v]: expand(x, out, d + 1)
    elif v in PREH: expand(PREH[v], out, d + 1)
    elif v in CTALK:
        for x in CTALK[v]: expand(x, out, d + 1)
    elif v in INCL:
        for c in INCL[v]:
            for x in ISER.get(ICAT.get(c, 0), []): expand(x, out, d + 1)


SHOPNPC = collections.defaultdict(set)
H, rows = sheet('ENpcBase')
for r in rows:
    i = num(r[0])
    if i not in NPCN: continue
    out = set()
    for j in range(32): expand(num(r[H[f'ENpcData[{j}]']]), out)
    for x in FSHOP.get(i, []): expand(x, out)
    for s in out: SHOPNPC[s].add(i)
nKo = len(SHOPNPC)
# 한섭 시트로 못 이은 상점만 공개 자료에서 (대화 스크립트 안에서 여는 상점)
EX = pub('extracts'); addEx = set()
for v in EX.values():
    for s in v.get('sources', []):
        if s['type'] == 2:
            for d in s['data']:
                sid = num(d.get('id'))
                if sid in SHOPNPC and sid not in addEx: continue
                for n in d.get('npcs', []):
                    if num(n.get('id')) in NPCN: SHOPNPC[sid].add(num(n['id'])); addEx.add(sid)
del EX
# 보충 표 (tools/fc-items-extra.py — 게임 시트 · 공개 표에 없는 것만 · 아이템 번호가 맞는 문서에서)
XP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data', 'fc-items-extra.json')
EXTRA = json.load(open(XP, encoding='utf8')) if os.path.exists(XP) and '--noextra' not in sys.argv else {}
for k in ('i', 'shops', 'npos'): EXTRA.setdefault(k, {})
EXTRA.setdefault('none', [])


def xplace(v):
    """보충 표의 자리 [NPC 번호들, 지역 번호들, X, Y] → (NPC 번호, 지역 이름) — 한섭 이름이 하나로 모일 때만"""
    ns = sorted(n for n in v[0] if n in NPCN); zs = {PLACE.get(z) for z in v[1]} - {None, ''}
    if not ns or len({NPCN[n] for n in ns}) != 1: return None, ''
    return ns[0], (zs.pop() if len(zs) == 1 else '')


XZONE = {}  # NPC → (지역 이름, X, Y) : 지도 번호 없이 지역 이름만 아는 자리
for k, v in EXTRA['npos'].items():
    n, z = xplace([[num(k)]] + v[1:])
    if n and z and n not in NPOS: XZONE[n] = (z, v[2], v[3])
addX = 0
for k, v in EXTRA['shops'].items():
    n, z = xplace(v)
    if n and not SHOPNPC.get(num(k)):
        n2 = next((m for m in v[0] if m in NPOS and PLACE.get(MAP[NPOS[m][0]][3]) == z), n)  # 그 지역에 자리가 있는 같은 이름 NPC 가 있으면 그쪽
        SHOPNPC[num(k)].add(n2); addX += 1
        if n2 not in NPOS and z: XZONE[n2] = (z, v[2], v[3])
print(f'상점을 여는 NPC: 한섭 시트 {nKo}곳 · 공개 자료로 더함 {len(addEx)}곳 · 보충 표로 더함 {addX}곳')

# ---------- 길 상점 ----------
H, rows = sheet('GilShopItem'); GIL = collections.defaultdict(set)
for r in rows:
    it = num(r[H['Item']])
    if it in ITEM: GIL[it].add(num(r[0].split('.')[0]))

# ---------- 교환 (SpecialShop) ----------
H, rows = sheet('TomestonesItem'); TOME = {num(r[H['Tomestones']]): num(r[H['Item']]) for r in rows if num(r[H['Tomestones']])}
SCRIP = {1: 28, 2: 33913, 4: 33914, 6: 41784, 7: 41785}  # 화폐 번호 → 아이템 (한섭 시트의 상점 이름으로 확인)


def cur(cid, typ, shopName):
    if cid >= 8: return cid
    if typ == 8: return 1
    if typ == 16 or '화폐' in shopName: return SCRIP.get(cid, 0)
    if typ in (2, 4): return TOME.get(cid, 0)
    return cid


H, rows = sheet('SpecialShop'); TRADE = collections.defaultdict(list)
for r in rows:
    sid = num(r[0]); typ = num(r[H['UseCurrencyType']]); nm = r[H['Name']]
    for i in range(60):
        cost = []
        for j in range(3):
            c = num(r[H[f'Item{{Cost}}[{i}][{j}]']]); n = num(r[H[f'Count{{Cost}}[{i}][{j}]']])
            if c and n:
                c = cur(c, typ, nm)
                if c in ITEM: cost.append((c, n))
                else: cost = None; break
        if cost is None: continue
        for j in range(2):
            it = num(r[H[f'Item{{Receive}}[{i}][{j}]']])
            if it in ITEM and (cost or typ == 8): TRADE[it].append((sid, tuple(cost)))

# ---------- 군표 ----------
H, rows = sheet('GCScripShopCategory'); GCCAT = {num(r[0]): num(r[H['GrandCompany']]) for r in rows}
H, rows = sheet('GCScripShopItem'); SEAL = collections.defaultdict(list)
GCSEAL = {1: 20, 2: 21, 3: 22}
for r in rows:
    it = num(r[H['Item']]); gc = GCCAT.get(num(r[0].split('.')[0]), 0)
    if it in ITEM and gc in GCSEAL and num(r[H['Cost{GCSeals}']]): SEAL[it].append((gc, num(r[H['Cost{GCSeals}']])))
GCNPC = {gc: sorted(SHOPNPC.get(s, []), key=nrank) for s, gc in GCSHOP.items()}

# ---------- 제작 ----------
H, rows = sheet('RecipeLevelTable'); RLV = {num(r[0]): num(r[H['ClassJobLevel']]) for r in rows}
H, rows = sheet('Recipe'); CRAFT = {}
for r in rows:
    it = num(r[H['Item{Result}']])
    if it in ITEM and it not in CRAFT: CRAFT[it] = [num(r[H['CraftType']]), RLV.get(num(r[H['RecipeLevelTable']]), 0)]
H, rows = sheet('ClassJob'); CJ = [clean(r[H['Name']]) for r in rows if 8 <= num(r[0]) <= 15]

# ---------- 임무 ----------
H, rows = sheet('ContentFinderCondition'); INST = {}
for r in rows:
    if num(r[H['ContentLinkType']]) == 1 and clean(r[H['Name']]): INST.setdefault(num(r[H['Content']]), (clean(r[H['Name']]), num(r[H['ContentType']])))
CKIND = {2: 0, 21: 0, 30: 0, 4: 1, 5: 2, 28: 2, 37: 2, 9: 3}  # 0 던전 · 1 토벌전 · 2 레이드 · 3 보물찾기 · 4 그 밖
IC, ICI = [], {}


def inst(i):
    if i not in INST: return -1
    if i not in ICI: ICI[i] = len(IC); IC.append([INST[i][0], CKIND.get(INST[i][1], 4)])
    return ICI[i]


ISRC = {num(k): [x for x in v if x in INST] for k, v in pub('instance-sources').items()}
XOTH = {num(k): v['o'] for k, v in EXTRA['i'].items() if v.get('o')}
XOTH.update({i: 'none' for i in EXTRA.get('none', [])})
for k, v in EXTRA['i'].items():
    ds = [x for x in v.get('d', []) if x in INST]
    if ds and not ISRC.get(num(k)): ISRC[num(k)] = ds

# ---------- 퀘스트 · 업적 ----------
H, rows = sheet('JournalCategory'); JCAT = {num(r[0]): clean(r[H['Name']]) for r in rows}
H, rows = sheet('JournalGenre'); JGEN = {num(r[0]): JCAT.get(num(r[H['JournalCategory']]), '') for r in rows}
H2, rows2 = sheet('QuestClassJobReward'); QCJ = collections.defaultdict(set)
for r in rows2:
    for j in range(4):
        if num(r[H2[f'Reward{{Item}}[{j}]']]) in ITEM: QCJ[num(r[0].split('.')[0])].add(num(r[H2[f'Reward{{Item}}[{j}]']]))
QUEST, QSRC = {}, collections.defaultdict(list)
with open(f'{KO}/Quest.csv', encoding='utf-8-sig', newline='') as f:
    r = csv.reader(f); next(r); h = next(r); ty = next(r); rows = list(r); H = {x: i for i, x in enumerate(h) if x}
# 한섭 Quest.csv 는 이름 줄이 뒤쪽에서 밀려 있다 → 형식 줄 모양으로 보상 칸을 찾고(uint32 ×7 · byte ×7 · bool ×7 · byte ×7 · uint32 ×5), 밀린 만큼 다른 칸도 옮긴다
RW0 = next(s for s in range(len(ty) - 40) if all(ty[s + k] == 'uint32' for k in range(7)) and all(ty[s + 7 + k] == 'byte' for k in range(7))
           and all(ty[s + 14 + k] == 'bool' for k in range(7)) and all(ty[s + 28 + k] == 'uint32' for k in range(5)))
QSH = RW0 - H['Item{Reward}[0]']; QJG = H['JournalGenre'] + QSH; QRT = H['ItemRewardType'] + QSH
QSI = [i for i, x in enumerate(h) if x.startswith('Script{Instruction}')]; QSA = [i for i, x in enumerate(h) if x.startswith('Script{Arg}')]
for r in rows:
    q = num(r[0]); nm = clean(r[H['Name']])
    if not nm: continue
    ev = bool(num(r[H['Festival']])) or '기간 한정' in JGEN.get(num(r[QJG]), '')
    QUEST[q] = (nm, ev, num(r[H['Issuer{Start}']]), num(r[H['Issuer{Location}']]))
    its = {num(r[RW0 + j]) for j in range(7)} | {num(r[RW0 + 28 + j]) for j in range(5)}
    if num(r[QRT]) == 5: its |= QCJ.get(num(r[RW0]), set())
    its |= {num(r[b]) for a, b in zip(QSI, QSA) if r[a].startswith('RITEM')}  # 퀘스트 진행 중 받는 물건
    for it in its:
        if it in ITEM: QSRC[it].append(q)
for k, v in pub('quest-sources').items():
    for q in v:
        if num(k) in ITEM and q in QUEST and q not in QSRC[num(k)]: QSRC[num(k)].append(q)
QU, QUI = [], {}


def quest(q):
    if q not in QUI: QUI[q] = len(QU); QU.append(QUEST[q][0])
    nm, ev, who, lv = QUEST[q]
    if who in NPCN and who not in NPOS and lv in LEVEL: m, t, x, z = LEVEL[lv]; NPOS[who] = (m, t) + mapxy(m, x, z)
    return ['e' if ev else 'q', QUI[q], npc(who)]


H, rows = sheet('Achievement'); ACH = collections.defaultdict(list); AC, ACI = [], {}
for r in rows:
    if num(r[H['Item']]) in ITEM and clean(r[H['Name']]): ACH[num(r[H['Item']])].append((num(r[0]), clean(r[H['Name']])))


def ach(a):
    if a[0] not in ACI: ACI[a[0]] = len(AC); AC.append(a[1])
    return ACI[a[0]]


# ---------- 몬스터 · 돌발 · 리테이너 · 탐사 · PvP ----------
H, rows = sheet('BNpcName'); MOBN = {num(r[0]): clean(r[H['Singular']]) for r in rows if r[H['Singular']]}
MONS = pub('monsters'); DROP = {num(k): [x for x in v if x in MOBN] for k, v in pub('drop-sources').items()}
MO, MOI = [], {}


def mob(i):
    if i not in MOI:
        z = ''
        for p in (MONS.get(str(i)) or {}).get('positions', []):
            if num(p.get('map')) in MAP: z = PLACE.get(MAP[num(p['map'])][3], ''); break
        MOI[i] = len(MO); MO.append([MOBN[i], z])
    return MOI[i]


H, rows = sheet('Fate'); FATEN = {num(r[0]): clean(r[H['Name']]) for r in rows if clean(r[H['Name']])}
FATEP = pub('fates'); FSRC = {num(k): [x for x in v if x in FATEN] for k, v in pub('fate-sources').items()}
FA, FAI = [], {}


def fate(i):
    if i not in FAI:
        p = (FATEP.get(str(i)) or {}).get('position') or {}; m = num(p.get('map'))
        FAI[i] = len(FA); FA.append([FATEN[i], PLACE.get(MAP[m][3], '') if m in MAP else ''])
    return FAI[i]


H, rows = sheet('RetainerTaskRandom'); RTR = {num(r[0]): clean(r[H['Name']]) for r in rows if r[H['Name']]}
H, rows = sheet('RetainerTask'); RTASK = {num(r[0]): RTR.get(num(r[H['Task']])) for r in rows if r[H['IsRandom']] == 'True'}
VSRC = {num(k): [x for x in v if RTASK.get(x)] for k, v in pub('venture-sources').items()}
VE, VEI = [], {}


def vent(i):
    n = re.sub(r'\s*\d+$', '', RTASK[i])  # 「탐색수행: 평지 6」 → 종류만
    if n not in VEI: VEI[n] = len(VE); VE.append(n)
    return VEI[n]


H, rows = sheet('SubmarineExploration'); SUBN = {num(r[0]): re.sub(r'^\S\s+', '', clean(r[H['Destination']])) for r in rows if r[H['Destination']]}
H, rows = sheet('AirshipExplorationPoint'); AIRN = {num(r[0]): clean(r[H['Name']]) for r in rows if r[H['Name']]}
YSRC = {num(k): [(num(x.get('type')), num(x.get('id'))) for x in v] for k, v in pub('voyage-sources').items()}
VO, VOI = [], {}


def voy(t, i):
    n = (SUBN if t == 1 else AIRN).get(i)
    if not n: return -1
    if (t, i) not in VOI: VOI[(t, i)] = len(VO); VO.append(n)
    return VOI[(t, i)]


PVP = {}
H, rows = sheet('PvPSeries')
for r in rows:
    for lv in range(32):
        for j in range(2):
            it = num(r[H.get(f'LevelRewardItem[{lv}][{j}]', 0)]) if f'LevelRewardItem[{lv}][{j}]' in H else 0
            if it in ITEM: PVP.setdefault(it, [num(r[0]), lv])

LOOT = {num(k): [x for x in v if x in ITEM] for k, v in pub('loot-sources').items()}
DESY = {num(k): [x for x in v if x in ITEM] for k, v in pub('desynth').items()}
MOG = {num(k) for k in pub('mogstation-sources')} | {num(k) for k, v in EXTRA['i'].items() if v.get('s')}
DEPR = {num(k) for k in pub('deprecated-items')}
isMap = lambda i: num(ITEM[i][IH['ItemUICategory']]) == 61 and '지도' in iname(i)

# ---------- 얻는 곳 모으기 ----------
CUR = {}  # 부위 파일의 c 표에 넣을 템 (재화 · 상자 · 지도)


def shopPick(shops):
    """상점 여럿 → (NPC, 다른 곳 수)"""
    ns = sorted({n for s in shops for n in SHOPNPC.get(s, [])}, key=nrank)
    if not ns: return -1, 0
    return npc(ns[0]), len({(NPCN[n], NPOS.get(n, (0,))[0]) for n in ns}) - 1


def sources(it, deep=0):
    L = []
    if it in GIL:
        n, more = shopPick(GIL[it]); L.append(['g', num(ITEM[it][IH['Price{Mid}']]), n] + ([more] if more else []))
    if it in CRAFT: L.append(['c'] + CRAFT[it])
    best = None
    for sid, cost in TRADE.get(it, []):
        ns = sorted(SHOPNPC.get(sid, []), key=nrank)
        k = (nrank(ns[0])[:3] if ns else (9, 9, 9), len(cost), sid)
        if best is None or k < best[0]: best = (k, sid, cost)
    if best:
        n, more = shopPick({sid for sid, cost in TRADE[it]}); cost = best[2] or ((1, 0),)
        e = ['x', cost[0][0], cost[0][1], n, more]
        for c, q in cost[1:]: e += [c, q]
        while len(e) == 5 and not e[-1]: e.pop()
        L.append(e)
    elif it in SEAL:
        gc, n = SEAL[it][0]; ns = GCNPC.get(gc, [])
        L.append(['x', GCSEAL[gc], n, npc(ns[0]) if ns else -1] + ([len(SEAL[it]) - 1] if len(SEAL[it]) > 1 else []))
    ins = [inst(i) for i in sorted(ISRC.get(it, []))]
    if ins: L.append(['d', ins[:4]] + ([len(ins)] if len(ins) > 4 else []))
    qs = QSRC.get(it, [])
    if qs: L.append(quest(sorted(qs, key=lambda q: (QUEST[q][1], q))[0]))
    if it in ACH: L.append(['a', ach(ACH[it][0])])
    if DROP.get(it): L.append(['b', mob(DROP[it][0])] + ([len(DROP[it])] if len(DROP[it]) > 1 else []))
    if FSRC.get(it): L.append(['f', fate(FSRC[it][0])] + ([len(FSRC[it])] if len(FSRC[it]) > 1 else []))
    if VSRC.get(it):
        vs = sorted({vent(v) for v in VSRC[it]}); L.append(['v', vs[0]] + ([len(vs)] if len(vs) > 1 else []))
    ys = [(t, voy(t, i)) for t, i in YSRC.get(it, [])]; ys = [y for y in ys if y[1] >= 0]
    if ys: L.append(['y', ys[0][0], ys[0][1]] + ([len(ys)] if len(ys) > 1 else []))
    boxes = LOOT.get(it, [])
    maps = [b for b in boxes if isMap(b)]
    if maps: L.append(['t', maps[0]] + ([len(maps)] if len(maps) > 1 else [])); CUR[maps[0]] = 1
    if deep < 2:
        for b in boxes:
            if b in maps or b == it: continue
            inner = [s for s in sources(b, deep + 1) if isinstance(s, list)]
            if inner or b in MOG: L.append(['k', b, inner[0] if inner else '$']); CUR[b] = 1; break
        else:
            bx = [b for b in boxes if b not in maps and b != it]
            if bx and not L: L.append(['k', bx[0], 0]); CUR[bx[0]] = 1
    if DESY.get(it) and deep == 0: L.append(['r', DESY[it][0]]); CUR[DESY[it][0]] = 1
    if it in PVP: L.append(['p'] + PVP[it])
    if it in MOG: L.append('$')
    # 여는 NPC 가 없는 교환(끝난 행사 · 옛 상점)은 다른 얻는 곳이 있으면 뺀다
    if len(L) > 1: L = [s for s in L if not (isinstance(s, list) and s[0] == 'x' and s[3] < 0)] or L
    if it in XOTH and deep == 0 and all(isinstance(s, list) and s[0] == 'x' and s[3] < 0 for s in L): L = [['o', XOTH[it]]]
    if it in DEPR and not L: L.append('z')
    for s in L:
        if isinstance(s, list) and s[0] == 'x':
            for c in [s[1]] + s[5::2]: CUR[c] = 1
    return L


res = {sl: [] for sl in SL}; stat = collections.Counter(); left = collections.defaultdict(list)
for it in sorted(GEAR):
    r = ITEM[it]; L = sources(it)
    unt = r[IH['IsUntradable']] == 'True'; mk = not unt and num(r[IH['ItemSearchCategory']]) != 0
    kinds = [s[0] if isinstance(s, list) else s for s in L]
    stat['전체'] += 1
    if not L and not mk: stat['얻는 곳 없음'] += 1; left[GEAR[it]].append(it)
    for s in L:
        if isinstance(s, list) and s[0] in 'gx' and s[3 if s[0] == 'x' else 2] < 0: stat[f'NPC 없는 {s[0]}'] += 1
        elif isinstance(s, list) and s[0] in 'gx' and not NP[s[3 if s[0] == 'x' else 2]][2]: stat[f'자리 모르는 NPC {s[0]}'] += 1
    for k in set(kinds): stat['종류 ' + k] += 1
    if mk: L.append('m')
    if unt: L.append('u')
    res[GEAR[it]].append([it, iname(it), num(r[IH['Icon']]), num(r[IH['Level{Equip}']]), L])

# 재화가 어느 임무에서 나오는지 (토큰)
ctab = {}
for c in CUR:
    ins = sorted(ISRC.get(c, []))  # 나오는 임무가 몇 곳뿐인 토큰만 (석판처럼 어디서나 나오는 재화는 안 적음)
    ctab[c] = [iname(c), num(ITEM[c][IH['Icon']])] + ([[inst(i) for i in ins]] if 0 < len(ins) <= 6 else [])

print(dict(sorted(stat.items())))
print('부위별 얻는 곳 없음:', {sl: len(left[sl]) for sl in SL})
if '--left' in sys.argv:
    orphan, nopos = {}, {}  # 상점 · NPC → [[템, 개수] …] (보충 표가 찾아볼 후보)
    for sl in SL:
        for x in res[sl]:
            for s in x[4]:
                if not (isinstance(s, list) and s[0] == 'x'): continue
                if s[3] < 0:
                    for sid, cost in TRADE[x[0]]: orphan.setdefault(sid, []).append([x[0], cost[0][1] if cost else 0])
                elif not NP[s[3]][2]:
                    for sid, cost in TRADE[x[0]]:
                        for n in SHOPNPC.get(sid, []):
                            if n not in NPOS: nopos.setdefault(n, []).append([x[0], cost[0][1] if cost else 0])
    print(json.dumps({'left': left, 'shops': orphan, 'npos': nopos}))

# ---------- 쓰기 ----------
H, rows = sheet('FashionCheckWeeklyTheme'); TH = [[num(r[0]), clean(r[H['Name']])] for r in rows if clean(r[H['Name']])]
H, rows = sheet('FashionCheckThemeCategory'); KW = [[num(r[0]), clean(r[H['Name']])] for r in rows if clean(r[H['Name']])]
meta = {'th': TH, 'kw': KW, 'cj': CJ, 'np': NP, 'ic': IC, 'qu': QU, 'ac': AC, 'mo': MO, 'fa': FA, 've': VE, 'vo': VO}
dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
tot = 0
for sl in SL:
    used = set()
    def walk(s):
        if not isinstance(s, list): return
        if s[0] == 'x': used.update([s[1]] + s[5::2])
        elif s[0] in 'tr': used.add(s[1])
        elif s[0] == 'k': used.add(s[1]); walk(s[2])
    for x in res[sl]:
        for s in x[4]: walk(s)
    o = dump({'c': {str(c): ctab[c] for c in sorted(used)}, 'i': res[sl]}); tot += len(o.encode())
    if not DRY: open(os.path.join(OUT, f'fc-items-{sl}.json'), 'w', encoding='utf8').write(o)
m = dump(meta)
if not DRY: open(os.path.join(OUT, 'fc-meta.json'), 'w', encoding='utf8').write(m)
if not DRY: import runpy; runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fc-guide.py'))  # 임무마다 공략 번호 붙이기
print(f'부위 파일 합 {tot:,}B · fc-meta.json {len(m.encode()):,}B · NPC {len(NP)} · 임무 {len(IC)} · 퀘스트 {len(QU)} · 업적 {len(AC)}' + (' (안 씀)' if DRY else ''))

if '--debug' in sys.argv:
    H, rows = sheet('SpecialShop'); SN = {num(r[0]): r[H['Name']] for r in rows}
    c = collections.Counter(); mo = []
    for sl in SL:
        for x in res[sl]:
            ks = [s for s in x[4] if isinstance(s, list)]
            if len(ks) == 1 and ks[0][0] == 'x' and ks[0][3] < 0: c[tuple(sorted({(s, SN[s], iname(ks[0][1])) for s, _ in TRADE[x[0]]}))[:2]] += 1
            if x[4] == ['m']: mo.append((x[0], x[1]))
    print('NPC 없는 교환만 있는 템:', sum(c.values()), c.most_common(60)); print('장터만:', len(mo), mo[::9])
    print('남은 템:', [(i, iname(i)) for sl in SL for i in left[sl]])
