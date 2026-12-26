#!/usr/bin/env python3
"""잡룩(직업 전용 아티팩트 방어구) 자료 만들기 → data/quest/jobgear.json

  순서 (사진까지):
    1) python3 -I tools/jobgear-build.py <한섭 CSV 폴더> <영문 Item.csv> > /tmp/jobgear-en.json      (영문 이름이 든 중간 파일)
    2) python3 -I tools/jobgear-photos.py /tmp/jobgear-en.json <빈 폴더> <로그.json> [--redo-body]   (착용 사진 받기)
    3) python3 -I tools/jobgear-webp.py <그 폴더> assets/jobgear <크기표.json>
    4) python3 -I tools/jobgear-build.py <한섭 CSV 폴더> - <크기표.json> > data/quest/jobgear.json    (영문 이름 빼고 사진 크기 넣음)

  쓰는 시트(한섭 게임 데이터): Item · ClassJobCategory · ClassJob · Quest · SpecialShop · GilShop · GilShopItem · Achievement
    (https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/<시트>.csv)
  (영문 Item.csv 는 사진 찾기용 영문 이름만 — 화면 · 최종 json 에는 안 씀)

  고르는 법 (지어내지 않음 · 게임 데이터 값으로만):
    - 한 직업만 입을 수 있는 방어구(ClassJobCategory 가 전투 직업 하나) · 머리/몸통/손/다리/발 · 희귀도 3(초록 아님)
    - 장비 레벨 45 이상 · 아이템 레벨 50 이상
    - 묶음 = (직업, 아이템 레벨(신생 50·55 는 하나로), 「보강된」 여부)
      같은 묶음을 8직업 이상 가진 단계만 남김 → PvP · 이벤트 · 시작 장비 같은 다른 직업 전용 옷은 빠짐
    - 겉모습(Model{Main}) 다섯 칸이 같은 단계끼리는 한 카드(낡은 → 보통 → +1 → +2 → 아네모스 처럼 강화만 다른 것)
  얻는 곳 (게임 데이터에 있는 것만):
    - 퀘스트 보상: Quest 보상 칸 · 퀘스트 진행 중 받는 물건(Script RITEM) · 같은 이름의 궤짝 보상
    - 교환: SpecialShop (비용 물건 · 개수 · 목록 이름) — 비용이 길 0 이면 「무료 수취」
    - 길 상점: GilShopItem (값 = Item Price{Mid})
    던전 상자처럼 게임 데이터에 없는 얻는 곳은 적지 않는다.
"""
import csv, sys, json, re, collections

csv.field_size_limit(10 ** 9)
D = sys.argv[1]
EN_ITEM = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != '-' else None
# 사진 크기표 { 카드 key: [폭, 높이] } (tools/jobgear-photos.py → webp 로 줄인 뒤) — 주면 영문 이름은 빼고 사진 크기를 넣음
PHOTO = json.load(open(sys.argv[3], encoding='utf8')) if len(sys.argv) > 3 else None


def sheet(n):
    with open(f'{D}/{n}.csv', encoding='utf-8-sig') as f:
        r = csv.reader(f); next(r); h = next(r); t = next(r)
        return h, t, [row for row in r]


def num(v):
    try: return int(float(v))
    except Exception: return 0


JOBS = ['PLD', 'WAR', 'DRK', 'GNB', 'MNK', 'DRG', 'NIN', 'SAM', 'RPR', 'VPR', 'BRD', 'MCH', 'DNC', 'BLM', 'SMN', 'RDM', 'PCT', 'WHM', 'SCH', 'AST', 'SGE', 'BLU']
LIM = {'BLU'}  # 한정 직업: 혼자만 있는 옷이라 레벨 · 희귀도 · 8직업 조건을 안 봄 (청마도사 · 마수조련사는 한섭 데이터에 옷이 생기면 추가)
SLOT = {3: 'head', 4: 'body', 5: 'hands', 7: 'legs', 8: 'feet', 15: 'body', 16: 'body', 19: 'body', 20: 'body', 21: 'body', 22: 'body', 23: 'body', 18: 'legs'}
SLOT_ORD = ['head', 'body', 'hands', 'legs', 'feet']
EXP = [(50, 'arr', '신생'), (60, 'hw', '창천'), (70, 'sb', '홍련'), (80, 'shb', '칠흑'), (90, 'ew', '효월'), (100, 'dt', '황금')]

# 직업 이름 (ClassJob)
h, _, rows = sheet('ClassJob')
JKO = {}
for r in rows:
    if len(r) > 2 and r[2] in JOBS: JKO[r[2]] = r[1]

# 한 직업 전용 분류
h, _, rows = sheet('ClassJobCategory')
SINGLE = {}
for r in rows:
    on = [h[i] for i in range(2, len(h)) if i < len(r) and r[i] == 'True' and h[i]]
    if len(on) == 1 and on[0] in JOBS: SINGLE[num(r[0])] = on[0]

# 아이템
h, _, rows = sheet('Item')
c = {k: h.index(k) for k in ['Name', 'Description', 'Icon', 'Level{Item}', 'Level{Equip}', 'EquipSlotCategory', 'ClassJobCategory', 'Rarity', 'Model{Main}', 'Price{Mid}', 'IsUntradable', 'DyeCount']}
ITEM = {}
for r in rows:
    i = num(r[0])
    if i: ITEM[i] = r
NAME = {i: r[c['Name']] for i, r in ITEM.items()}
EN = {}
if EN_ITEM:
    with open(EN_ITEM, encoding='utf-8-sig') as f:
        rr = csv.reader(f); eh = next(rr); ni = eh.index('Name')
        for r in rr:
            i = num(r[0])
            if i: EN[i] = r[ni]

cand = {}
for i, r in ITEM.items():
    cj, s = num(r[c['ClassJobCategory']]), num(r[c['EquipSlotCategory']])
    if cj not in SINGLE or s not in SLOT or (num(r[c['Rarity']]) != 3 and SINGLE[cj] not in LIM): continue
    lv, il = num(r[c['Level{Equip}']]), num(r[c['Level{Item}']])
    if not r[c['Name']] or ((lv < 45 or il < 50) and SINGLE[cj] not in LIM): continue
    cand[i] = dict(id=i, job=SINGLE[cj], slot=SLOT[s], lv=lv, il=il, ko=r[c['Name']], icon=num(r[c['Icon']]), model=r[c['Model{Main}']], dy=num(r[c['DyeCount']]))

# ---------- 얻는 곳 ----------
SRC = collections.defaultdict(list)
h, ty, rows = sheet('Quest')
# 한섭 CSV 의 이름 줄이 뒤쪽에서 어긋나 있어, 칸 모양(형식 줄)으로 보상 칸을 찾는다:
#   uint32 ×7 (보상 물건) 뒤에 byte ×7 (개수) — 그 다음 bool ×7 · byte ×7 · uint32 ×5 (고르는 보상)
def find_reward_cols():
    for s in range(len(ty) - 40):
        if all(ty[s + k] == 'uint32' for k in range(7)) and all(ty[s + 7 + k] == 'byte' for k in range(7)) \
           and all(ty[s + 14 + k] == 'bool' for k in range(7)) and all(ty[s + 28 + k] == 'uint32' for k in range(5)):
            return list(range(s, s + 7)), list(range(s + 28, s + 33))
    raise SystemExit('Quest 보상 칸을 못 찾음')
RW, OPT = find_reward_cols()
SI = [i for i, x in enumerate(h) if x.startswith('Script{Instruction}')]
SA = [i for i, x in enumerate(h) if x.startswith('Script{Arg}')]
LVC = h.index('ClassJobLevel[0]')
coffers = {}  # 궤짝 번호 → [(퀘스트 번호, 이름, 레벨)]
QUEST = {}
for r in rows:
    qid, qn = num(r[0]), r[1].strip()
    if not qn: continue
    got = set()
    for k in RW + OPT:
        v = num(r[k])
        if v: got.add(v)
    for a, b in zip(SI, SA):
        if r[a].startswith('RITEM'):
            v = num(r[b])
            if v: got.add(v)
    for v in got:
        if v in cand: SRC[v].append(dict(k='quest', q=qn, qid=qid, lv=num(r[LVC])))
        elif '궤짝' in NAME.get(v, ''): coffers.setdefault(v, []).append(dict(q=qn, qid=qid, lv=num(r[LVC])))

h, ty, rows = sheet('Achievement')
ACH = {num(r[0]): r[h.index('Name')] for r in rows}
QN = {}
_h, _t, _rows = sheet('Quest')
for r in _rows: QN[num(r[0])] = r[1].strip()
h, ty, rows = sheet('SpecialShop')
QI, AU = h.index('Quest{Item}[0]'), h.index('AchievementUnlock[0]')
QU = h.index('Quest{Unlock}')
recv = [(i, h.index(f'Item{{Receive}}[{i}][0]')) for i in range(200) if f'Item{{Receive}}[{i}][0]' in h]
def costcol(i, j, what):
    k = f'{what}{{Cost}}[{i}][{j}]'
    return h.index(k) if k in h else None
for r in rows:
    for i, k in recv:
        v = num(r[k])
        if v not in cand: continue
        cost = []
        for j in range(3):
            a, b = costcol(i, j, 'Item'), costcol(i, j, 'Count')
            if a is None or b is None: continue
            ci, cn = num(r[a]), num(r[b])
            if ci: cost.append(dict(id=ci, ko=NAME.get(ci, ''), n=cn))
        free = all(x['id'] == 1 and x['n'] == 0 for x in cost)
        cost = [x for x in cost if not (x['id'] == 1 and x['n'] == 0)]
        e = dict(k='free' if free else 'shop', shop=r[1].strip(), cost=cost)
        if QN.get(num(r[QU])): e['uq'] = QN[num(r[QU])]          # 목록이 열리는 퀘스트
        if QN.get(num(r[QI + i])): e['iq'] = QN[num(r[QI + i])]  # 이 물건에 필요한 퀘스트
        if ACH.get(num(r[AU + i])): e['ach'] = ACH[num(r[AU + i])]  # 이 물건에 필요한 업적
        SRC[v].append(e)

h, ty, rows = sheet('GilShop')
GSN = {num(r[0]): r[1].strip() for r in rows}
h, ty, rows = sheet('GilShopItem')
for r in rows:
    v = num(r[1])
    if v in cand:
        sid = num(str(r[0]).split('.')[0])
        SRC[v].append(dict(k='gil', shop=GSN.get(sid, ''), g=num(ITEM[v][c['Price{Mid}']])))

# ---------- 묶기 ----------
def ilg(il): return 55 if il in (50, 55) else il
def aug(n): return n.startswith('보강된 ')
T = collections.defaultdict(lambda: collections.defaultdict(list))  # (ilg, aug) → job → [piece]
for p in cand.values(): T[(ilg(p['il']) + 10000, False) if p['job'] in LIM else (ilg(p['il']), aug(p['ko']))][p['job']].append(p)
tiers = {k: v for k, v in T.items() if k[0] > 10000 or sum(1 for L in v.values() if len(L) >= 4) >= 8}
dropped = {k: len(v) for k, v in T.items() if k not in tiers}


def stem(names):
    # 다섯 이름의 공통 앞부분 (낱말 단위)
    ws = [n.split(' ') for n in names]
    out = []
    for t in zip(*ws):
        if len(set(t)) == 1: out.append(t[0])
        else: break
    return ' '.join(out)


def expo(lv):
    for m, k, ko in EXP:
        if lv <= m: return k, ko
    return None, None


out = {}
for (g, ag), jobs in sorted(tiers.items()):
    for j, L in jobs.items():
        L.sort(key=lambda p: SLOT_ORD.index(p['slot']))
        lvmax = max(p['lv'] for p in L)
        ek, eko = expo(lvmax)
        out.setdefault(j, {}).setdefault(ek, []).append(dict(g=g, aug=ag, L=L))

# 궤짝 → 묶음 (이름 앞부분이 같은 궤짝만)
def coffer_for(st):
    if not st: return []
    o = []
    for cid, qs in coffers.items():
        n = NAME[cid]
        if n.startswith(st + ' 궤짝') or n.startswith(st + '궤짝'):
            for q in qs: o.append(dict(k='quest', q=q['q'], qid=q['qid'], lv=q['lv'], box=n, boxid=cid, icon=num(ITEM[cid][c['Icon']]), bd=ITEM[cid][c['Description']].split('\n')[0].strip()))
    return o


def csuf(names):
    # 다섯 이름의 공통 끝부분 (띄어쓰기 · 쌍점에서 시작하는 것만 — 예: ' +1', ': 아네모스')
    a = names[0]
    k = 0
    while k < len(a) and all(len(n) > k and n[-1 - k] == a[-1 - k] for n in names): k += 1
    t = a[len(a) - k:] if k else ''
    m = re.search(r'(?:\s\+\d+|:\s.+)$', t)
    return m.group(0) if m else ''


def label(t):
    # 단계 이름 = 공통 앞부분 + 공통 끝부분 (예: 기사도 +1 · 기사도: 아네모스)
    suf = csuf([p['ko'] for p in t['pcs']])
    return (t['st'] + suf).strip() or t['pcs'][0]['ko']


def title(tiers):
    # 카드 이름 = 단계 이름들의 공통 뒷낱말 (낡은 · 보강된 · 이상의 를 뺀 것) · 끝의 「의」는 뺌 → 「○○ 세트」
    ws = [t['st'].split(' ') for t in tiers if t['st']]
    if not ws: return ''
    out = []
    for z in zip(*[w[::-1] for w in ws]):
        if len(set(z)) == 1: out.insert(0, z[0])
        else: break
    core = ' '.join(out) or ws[0][-1]
    if core.endswith('의') and len(core) > 2: core = core[:-1]
    return core


def piece(p):
    o = dict(id=p['id'], ko=p['ko'], slot=p['slot'], icon=p['icon'], lv=p['lv'], il=p['il'], dy=p['dy'])  # dy = 염색 칸 수 (0 = 염색 안 됨)
    s = []
    for x in SRC.get(p['id'], []):
        if x['k'] == 'shop':
            # 비용이 앞 단계 같은 부위면 「강화」로 (앞 단계 번호를 남김)
            prev = [y for y in x['cost'] if y['id'] in cand and cand[y['id']]['job'] == p['job'] and cand[y['id']]['slot'] == p['slot']]
            x = dict(x, up=prev[0]['id'] if prev else 0)
        s.append(x)
    # 같은 것 한 번만
    seen, s2 = set(), []
    for x in s:
        key = json.dumps(x, ensure_ascii=False, sort_keys=True)
        if key not in seen: seen.add(key); s2.append(x)
    o['src'] = s2
    if p['id'] in EN and PHOTO is None: o['en'] = EN[p['id']]
    return o


RES = {'v': 1, 'exp': [dict(k=k, ko=ko, lv=m) for m, k, ko in EXP], 'jobs': []}
cnt = collections.Counter()
for j in JOBS:
    if j not in out: continue
    J = dict(ab=j, ko=JKO.get(j, j), exp={})
    for ek in [e[1] for e in EXP]:
        if ek not in out[j]: continue
        tl = sorted(out[j][ek], key=lambda t: (t['g'], t['aug']))
        looks = []  # 겉모습 같은 단계끼리 한 카드
        for t in tl:
            mk = tuple(p['model'] for p in t['L'])
            names = [p['ko'] for p in t['L']]
            st = stem(names)
            tier = dict(st=st, il=max(p['il'] for p in t['L']), lv=max(p['lv'] for p in t['L']), aug=t['aug'], pcs=[piece(p) for p in t['L']])
            box = coffer_for(st)
            if box: tier['box'] = box
            hit = next((lk for lk in looks if lk['mk'] == mk), None)
            if hit: hit['tiers'].append(tier)
            else: looks.append(dict(mk=mk, tiers=[tier]))
        sets = []
        for lk in looks:
            base = lk['tiers'][0]
            body = next((p for p in base['pcs'] if p['slot'] == 'body'), base['pcs'][0])
            for t in lk['tiers']: t['lb'] = label(t)
            key = f'{j}-{ek}-{body["id"]}'
            o = dict(key=key, body=body['id'], ttl=title(lk['tiers']), tiers=lk['tiers'])
            if PHOTO and PHOTO.get(key): o['ph'] = PHOTO[key]
            sets.append(o)
            cnt[(ek, 'sets')] += 1; cnt[(ek, 'pieces')] += sum(len(t['pcs']) for t in lk['tiers'])
        J['exp'][ek] = sets
        cnt[(ek, 'jobs')] += 1
    RES['jobs'].append(J)

json.dump(RES, sys.stdout, ensure_ascii=False, separators=(',', ':'))
sys.stderr.write('tiers kept: ' + ', '.join(f'IL{g}{"+aug" if a else ""}:{len(v)}j' for (g, a), v in sorted(tiers.items())) + '\n')
sys.stderr.write('tiers dropped: ' + ', '.join(f'IL{g}{"+aug" if a else ""}:{n}j' for (g, a), n in sorted(dropped.items())) + '\n')
for e in EXP: sys.stderr.write(f'{e[2]}: jobs {cnt[(e[1], "jobs")]} · looks {cnt[(e[1], "sets")]} · pieces {cnt[(e[1], "pieces")]}\n')
