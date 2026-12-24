#!/usr/bin/env python3
"""드랍템 자료 만들기 → data/drops/<공략 id>.json · data/drops/index.json (공략 화면 페이즈 알약 맨 끝 「드랍템」 · drops.js)

  1) 공식 문서 읽기 (문서를 새로 받았을 때만)
     python3 -I tools/drops-build.py official <한섭 CSV 폴더> <글로벌 영어 Item.csv> <영어 BNpcName.csv> <공식 던전 문서 폴더> [문서 폴더 …]
       문서 폴더 = <공략 id>.html (공식 데이터베이스의 임무 문서) → tools/data/drops/official.json (번호만 남김)
  2) 화면 자료 쓰기
     python3 -I tools/drops-build.py build <한섭 CSV 폴더> <공개 자료 폴더> <상자 좌표 폴더> [--dry]
       한섭 CSV 폴더 · 공개 자료 폴더 = tools/fc-items-build.py 와 같은 것 (교환 NPC · 좌표 · 궤짝 속 템을 그 도구에서 이어 씀)
       상자 좌표 폴더 = <임무 번호>.json (길목 상자 좌표만 읽음)
  3) 착용 사진: tools/drops-photos.py → assets/drops/*.webp · tools/data/drops/photos.json → 2) 를 다시 돌리면 사진 번호가 들어감

  지어내지 않는다:
    - 상자 내용 · 클리어 보상 · 석판 개수는 공식 문서 그대로. 이름 · 아이콘 · 염색 칸 · 아이템 레벨은 한섭 게임 데이터 번호.
      한섭 이름이 없는 템은 빼고 개수를 알린다. 보스 이름은 한섭 BNpcName (영어 이름 하나에 한섭 이름이 여럿이면 BOSS 표 = 우리 공략 카드 이름).
    - 재료 · 우상 → 장비는 한섭 교환 상점(SpecialShop) 줄에 그 재료가 값으로 적힌 것만. 궤짝 → 장비는 번호로 이어진 것만.
    - 변형 · 파생 던전은 공식 데이터베이스에 임무 문서가 없어 공개 자료 두 곳을 맞춰 tools/data/drops/extra.json 에 번호로 적어 둔다 (official 을 다시 돌려도 안 지워짐).
    - 확률은 숫자가 없다. 공식 문서에 「일정 확률」이라고 적힌 템만 표시한다.

  <공략 id>.json
    it  {번호: [이름, 아이콘, 부위(0 = 장비 아님 · 1 무기 … 10 반지), 아이템 레벨, 염색 칸, 사진, 직업 또는 종류]}
    box [{n 이름, k 'b' 보스 | 'c' 길목 상자, c 상자 번호(여럿일 때만), xy [X, Y]?, t 시학 개수?, it [번호 …], fx [일정 확률인 번호 …]?}]
        k 'r' = 상자 없이 받는 것(클리어 보상) · q {번호: 개수}
    ex  [{s 재료 · 궤짝 번호, k 'o' 열면 나옴 | 'x' 교환, one 1(쓰는 직업에 맞는 것 하나)?, g [{c [[번호, 개수] …], up 1(바탕 장비도 냄)?, it [번호 …]}], p [NPC, 지역, X, Y, 다른 곳 수]?}]
    set [[이름, 직업, 한 벌 사진, [머리, 몸통, 손, 다리, 발 번호]] …]   방어구 한 벌이 직업군마다 다 나오는 곳만
"""
import csv, sys, json, os, re, collections, html, glob

csv.field_size_limit(10 ** 9)
HERE = os.path.dirname(os.path.abspath(__file__))
TD = os.path.join(HERE, 'data', 'drops')
OUT = os.path.join(HERE, '..', 'data', 'drops')
MODE = sys.argv[1] if len(sys.argv) > 1 else ''
jload = lambda p: json.load(open(p, encoding='utf8'))
dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
DUTY = jload(os.path.join(TD, 'map.json'))
# 영어 이름 하나에 한섭 이름이 여럿인 보스 → 우리 공략 카드에 쓰는 이름의 번호
BOSS = {('rmwyd487n', 'Good King Moggle Mog XII'): 2752, ('bcob4', 'Clockwork Dreadnaught'): 1478,
        ('gord2', 'Boomtype Magitek Gobwalker G-VII'): 3758, ('gords2', 'Boomtype Magitek Gobwalker G-VII'): 3758,
        ('dun-sastasha', 'Captain Madison'): 1382, ('dun-sastasha-hard', 'Captain Madison'): 3015, ('dun-haukke', 'Manor Claviger'): 423,
        ('dun-hullbreaker', 'Tentacle'): 2906, ('dun-sastasha-hard', 'Tentacle'): 2906, ('dun-sohmal', 'Raskovnik'): 3791,
        ('dun-arf', 'Lahabrea'): 2143, ('dun-baelsar', 'The Griffin'): 5564, ('dun-mocianne', 'Queen Hawk'): 4656, ('dun-babil', 'Anima'): 10285,
        **{(k, 'Deep Blue'): 14369 for k in ('arh2', 'arhs2')}, **{(k, 'The Tyrant'): 14305 for k in ('arh3', 'arhs3')}, **{(k, 'Lindwurm'): 14378 for k in ('arh4', 'arhs4')}}


def names(p, col):
    """시트 → {번호: 이름} (머리글 줄 자리가 시트마다 달라 이름으로 찾음)"""
    with open(p, encoding='utf-8-sig', newline='') as f: rows = list(csv.reader(f))
    h = next(r for r in rows[:4] if col in r); i = h.index(col)
    return {int(r[0]): r[i] for r in rows if r is not h and r and r[0].isdigit() and r[i]}


nm = lambda s: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>|[\ue000-\uf8ff\u00ad]', '', html.unescape(s))).translate({0x2019: "'", 0x201c: '"', 0x201d: '"'}).strip()

if MODE == 'official':
    KO, ENI, ENB, DIRS = sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5:]
    ki, kb = names(f'{KO}/Item.csv', 'Name'), names(f'{KO}/BNpcName.csv', 'Singular')
    byI, byB = collections.defaultdict(list), collections.defaultdict(list)
    for i, n in names(ENI, 'Name').items(): byI[nm(n).lower()].append(i)
    for i, n in names(ENB, 'Singular').items(): byB[nm(n).lower()].append(i)
    ilv = {int(r[0]): r for r in []}
    old = jload(os.path.join(TD, 'duty_items.json')); EXTRAD = jload(os.path.join(TD, 'extra.json'))
    PAT = [('head', r'<h3 class="db-view__data__title(?:--(\w+))?">\s*([^<]*)</h3>'), ('boss', r'<strong>([^<]+)</strong>\s*</a>\s*</li>'),
           ('boss', r'<li class="[^"]*">\s*(?:<img[^>]*>)?\s*<strong>([^<]+)</strong>'),
           ('tok', r'token--name">([^<]*)</div>\s*<div class="db-view__data__reward__token--value">([^<]*)<'),
           ('rw', r'<div class="db-view__data__reward__item__name">\s*<a href="/lodestone/playguide/db/item/[0-9a-f]+/"[^>]*>\s*<strong>(.*?)</strong>\s*</a>(.*?)</div>\s*</div>'),
           ('box', r'sys_treasure_box_toggle"[^>]*>([^<]*)</a>'),
           ('it', r'treasure_items__box--text">\s*<a href="/lodestone/playguide/db/item/[0-9a-f]+/"[^>]*>(.*?)</a>(.*?)</div>')]
    out, noKo, noId, stat = {}, collections.Counter(), collections.Counter(), collections.Counter()
    for m in DUTY:
        if m['id'] in EXTRAD: continue
        f = next((p for p in (f"{d}/{m['id']}.html" for d in DIRS) if os.path.exists(p)), None)
        if not f: print('문서 없음', m['id'], m['name']); continue
        t = open(f, encoding='utf8').read(); a = t.find('db-view__data__title--reward">'); b = re.search(r'<h4[^>]*>\s*Information\s*</h4>', t)
        t = t[a:b.start()] if a >= 0 else ''
        ev = sorted((x.start(), k, [y or '' for y in x.groups()]) for k, p in PAT for x in re.finditer(p, t, re.S))
        want = len(set(re.findall(r'db/item/([0-9a-f]+)/', t)))
        got = len({x for _, k, g in ev for x in [g[0]] if k in ('it', 'rw')})
        if want and not got: print('읽기 실패', m['id'])
        G = set(old.get(m['id'], {}).get('box', []) + old.get(m['id'], {}).get('rew', []))

        def item(s):
            s = nm(s); q = re.search(r'\((\d+)\)$', s); n = 1
            L = byI.get(s.lower(), [])
            if not L and q: n = int(q[1]); s = s[:q.start()].strip(); L = byI.get(s.lower(), [])
            if not L: noId[s] += 1; return None, 0
            K = [i for i in L if i in ki]
            if not K: noKo[s] += 1; return None, 0
            return next((i for i in K if i in G), K[0]), n

        S, cur = [], None
        for _, k, g in ev:
            if k == 'head':
                cur = {'boss': [], 'tok': [], 'rw': [], 'box': []}; S.append(cur); cur['k'] = 'b' if g[1].strip() == 'Boss' else 'c'
            elif k == 'boss':
                n = nm(g[0]); L = byB.get(n.lower(), []) + byB.get(re.sub(r'^the ', '', n.lower()), [])
                i = BOSS.get((m['id'], n)); L = [x for x in L if x in kb]
                if not i:
                    if len({kb[x] for x in L}) != 1: print('보스 이름 확인', m['id'], n, [(x, kb[x]) for x in L])
                    i = min(L) if L else 0
                if i and i not in cur['boss']: cur['boss'].append(i)
            elif k == 'tok':
                i, _n = item(g[0]); cur['tok'].append([i, int(g[1].replace(',', ''))]) if i else None
            elif k == 'rw':
                i, n = item(g[0]); cur['rw'].append([i, n, 1 if 'fixed rate' in g[1] else 0]) if i else None
            elif k == 'box': cur['box'].append([])
            else:
                i, _n = item(g[0]); cur['box'][-1].append(i) if i else None
        out[m['id']] = S; stat['곳'] += 1; stat['상자'] += sum(len(s['box']) for s in S)
    open(os.path.join(TD, 'official.json'), 'w', encoding='utf8').write('{\n' + ',\n'.join(f'"{k}":{dump(v)}' for k, v in out.items()) + '\n}\n')
    print(dict(stat), '번호를 못 찾은 이름', dict(noId), '한섭에 없는 템', dict(noKo))
    # 옛 공개 자료와 대조
    only = collections.Counter(); lost = collections.Counter(); df = []
    for k, S in out.items():
        O = {i for s in S for b in s['box'] for i in b}; P = set(old.get(k, {}).get('box', []))
        if O != P: df.append(k); only.update(ki[i] for i in O - P); lost.update(ki[i] for i in P - O)
    print('옛 자료와 다른 곳', len(df), df, '\n 공식에만', dict(only), '\n 옛 자료에만', dict(lost))
    sys.exit()

if MODE != 'build': sys.exit(__doc__)

# ---------- 한섭 데이터 · 교환 상점: 패션체크 도구에서 이어 씀 (쓰지 않고 읽기만) ----------
import runpy, io, contextlib
KO, PUB, XY = sys.argv[2:5]; DRY = '--dry' in sys.argv
_a = sys.argv; sys.argv = ['fc', KO, PUB, '--dry']
with contextlib.redirect_stdout(io.StringIO()): F = runpy.run_path(os.path.join(HERE, 'fc-items-build.py'))
sys.argv = _a
ITEM, IH, iname, num, sheet, clean = (F[k] for k in ('ITEM', 'IH', 'iname', 'num', 'sheet', 'clean'))
TRADE, SHOPNPC, NPCN, NPOS, XZONE, PLACE, MAP, nrank, LOOT, MOBN = (F[k] for k in ('TRADE', 'SHOPNPC', 'NPCN', 'NPOS', 'XZONE', 'PLACE', 'MAP', 'nrank', 'LOOT', 'MOBN'))
OFF = jload(os.path.join(TD, 'official.json'))
OFF.update(jload(os.path.join(TD, 'extra.json')))  # 공식 문서에 임무 문서가 없는 변형 · 파생 던전 (모양은 official.json 과 같음 + n 상자 이름 · q {번호: 개수})
PP = os.path.join(TD, 'photos.json'); PHO = jload(PP) if os.path.exists(PP) else {'it': {}, 'set': {}}

SLOTN = ['', '무기', '머리', '몸통', '손', '다리', '발', '귀걸이', '목걸이', '팔찌', '반지']
ESC = {1: 1, 2: 1, 13: 1, 14: 1, 3: 2, 4: 3, 15: 3, 16: 3, 19: 3, 20: 3, 21: 3, 22: 3, 23: 3, 5: 4, 7: 5, 18: 5, 8: 6, 9: 7, 10: 8, 11: 9, 12: 10}
H, rows = sheet('EquipSlotCategory'); COVER = {}  # 몸통 옷이 같이 덮는 부위 (머리 · 손 · 다리 · 발)
for r in rows: COVER[num(r[0])] = {s for c, s in (('Head', 2), ('Body', 3), ('Gloves', 4), ('Legs', 5), ('Feet', 6)) if c in H and num(r[H[c]])}
H, rows = sheet('ItemUICategory'); UIC = {num(r[0]): clean(r[H['Name']]) for r in rows}
slot = lambda i: ESC.get(num(ITEM[i][IH['EquipSlotCategory']]), 0)
col = lambda i, c: num(ITEM[i][IH[c]])

# ---------- 직업 ----------
H, rows = sheet('ClassJob'); JOBN = {r[H['Abbreviation']]: clean(r[H['Name']]) for r in rows if r[H['Abbreviation']]}
ROLE = [('탱커', 'PLD WAR DRK GNB'), ('근거리', 'MNK DRG NIN SAM RPR VPR'), ('원거리', 'BRD MCH DNC'), ('캐스터', 'BLM SMN RDM PCT'), ('힐러', 'WHM SCH AST SGE')]
ROLE = [(n, js.split()) for n, js in ROLE]; ALL = [j for _, js in ROLE for j in js]
H, rows = sheet('ClassJobCategory'); CJC = {num(r[0]): frozenset(j for j in ALL if j in H and r[H[j]] in ('True', '1')) for r in rows}
CJN = {num(r[0]): clean(r[H['Name']]) for r in rows}


def jobs(i): return CJC.get(col(i, 'ClassJobCategory'), frozenset())


def joblb(J, i=0):
    if not J: return CJN.get(col(i, 'ClassJobCategory'), '') if i else ''
    if len(J) == len(ALL): return '모든 직업'
    out, left = [], set(J)
    for n, js in ROLE:
        if set(js) <= left: out.append(n); left -= set(js)
    out += [JOBN[j] for j in ALL if j in left]
    return ' · '.join(out) if len(out) <= 7 else CJN.get(col(i, 'ClassJobCategory'), '')


# ---------- 교환: 재료 → 상점 줄 ----------
REV = collections.defaultdict(list)
for it, L in TRADE.items():
    for sid, cost in L:
        for c, n in cost: REV[c].append((sid, it, cost))
OPEN = collections.defaultdict(list)
for x, L in LOOT.items():
    for b in L:
        if b != x: OPEN[b].append(x)
# 공개 표에 없는 궤짝 — 한섭 게임 데이터만으로 이음:
#   「겐지 귀걸이 궤짝[아이템 레벨340]」 → 이름이 「겐지 …」 · 부위 귀걸이 · 아이템 레벨 340 인 장비
#   「고르디우스 나이트 장비[…]」 → 설명글 「고르디우스 검과 고르디우스 방패 세트.」 에 적힌 두 이름
BYN = collections.defaultdict(list)
for i in ITEM: BYN[iname(i)].append(i)
BSLOT = {'무기': 1, '머리 방어구': 2, '몸통 방어구': 3, '손 방어구': 4, '다리 방어구': 5, '발 방어구': 6, '귀걸이': 7, '목걸이': 8, '팔찌': 9, '반지': 10}
BYNAME = {}
for i in ITEM:
    if OPEN.get(i) or col(i, 'ItemUICategory') != 61: continue
    n = iname(i); q = re.match(r'^(.+?) (무기|머리 방어구|몸통 방어구|손 방어구|다리 방어구|발 방어구|귀걸이|목걸이|팔찌|반지) 궤짝\[아이템 레벨 ?(\d+)\]$', n)
    if q:
        L = [x for x in ITEM if slot(x) == BSLOT[q[2]] and col(x, 'Level{Item}') == int(q[3]) and iname(x).startswith(q[1] + ' ') and jobs(x)]
    else:
        q = re.match(r'^(.+?)[과와] (.+?) 세트\.', clean(ITEM[i][IH['Description']]).split('\n')[0]) if '장비[' in n else None
        L = [x for w in (q[1], q[2]) for x in BYN.get(w, []) if slot(x) == 1] if q else []
        if len(L) != 2: L = []
    if L: OPEN[i] = L; BYNAME[i] = len(L)
# 공개 표에 직업 몇 개가 빠진 무기 궤짝 → 이름 · 아이템 레벨이 같은 무기로 채움 (나이트는 「나이트 장비」 묶음으로 나옴)
for w, lv in (('공허의 제물', 655), ('승천', 665), ('이터널 퀸', 725)):
    i, k = BYN[f'{w} 무기 궤짝[아이템 레벨 {lv}]'][0], BYN[f'{w} 나이트 장비[아이템 레벨 {lv}]'][0]
    OPEN[i] = list(dict.fromkeys(OPEN[i] + [k] + [x for x in ITEM if slot(x) == 1 and col(x, 'Level{Item}') == lv and iname(x).startswith(w + ' ') and jobs(x) and x not in OPEN[k]]))
# 옛 무기 궤짝에 나중에 생긴 직업의 무기 채움 — 궤짝 설명글이 「사용 시점의 직업에 맞는 무기 입수」 · 같은 무기가 보스 상자(공식 문서)에도 있는 것만
for w, lv in (('신룡', 335), ('다이아몬드', 375), ('오메가', 405), ('에덴의 아침', 535)):
    i = BYN[f'{w} 무기 궤짝[아이템 레벨 {lv}]'][0]
    in2 = {x for t in OPEN[i] + BYN.get(f'{w} 나이트 장비[아이템 레벨 {lv}]', []) for x in [t] + list(OPEN.get(t, []))}
    OPEN[i] = list(OPEN[i]) + [x for x in ITEM if slot(x) == 1 and col(x, 'Level{Item}') == lv and iname(x).startswith(w + ' ') and jobs(x) and x not in in2]
SKIPUI = {44, 45, 46, 47, 48, 58, 59, 60}  # 약 · 요리 · 재료 · 마테리아 · 크리스탈: 값으로 쓰이더라도 드랍템 교환으로 보지 않음


def place(i):
    p = NPOS.get(i); z = PLACE.get(MAP[p[0]][3], '') if p else ''
    if not z and i in XZONE: z, p = XZONE[i][0], (0, 0) + tuple(XZONE[i][1:])
    return [NPCN[i], z, p[2] if p and z else 0, p[3] if p and z else 0]


def exchange(t):
    """재료 t 로 바꾸는 것 → (묶음, NPC) · 같은 템이 여러 상점에 있으면 가장 일반적인 NPC 의 값"""
    if not REV.get(t) or col(t, 'ItemUICategory') in SKIPUI: return None
    best = {}
    for sid, it, cost in REV[t]:
        ns = sorted(SHOPNPC.get(sid, []), key=nrank)
        if not ns: continue
        k = (nrank(ns[0]), len(cost), sid)
        if it not in best or k < best[it][0]: best[it] = (k, cost, ns[0])
    if not best: return None
    g = collections.OrderedDict(); who = collections.Counter()
    for it in sorted(best, key=lambda i: (slot(i) or 99, i)):
        _, cost, n = best[it]; who[n] += 1
        c = sorted(((c, k) for c, k in cost if not slot(c)), key=lambda c: (c[0] != t, c[0]))
        g.setdefault((tuple(c), any(slot(c) for c, _ in cost)), []).append(it)  # 값에 장비가 끼면(강화) 재료 개수로만 묶고 up 표시
    n0 = who.most_common(1)[0][0]
    allN = {(NPCN[n], NPOS.get(n, (0,))[0]) for sid, it, _ in REV[t] for n in SHOPNPC.get(sid, [])}
    return [{'c': [list(c) for c in cost], **({'up': 1} if up else {}), 'it': its} for (cost, up), its in g.items()], place(n0) + [len(allN) - 1]


# ---------- 상자 좌표 (길목 상자 · 템이 가장 많이 겹치는 상자끼리) ----------
def coords(ic, boxes):
    p = f'{XY}/{ic}.json'
    if not os.path.exists(p): return {}
    L = [(set(c.get('items', [])), c.get('coords')) for c in jload(p).get('instance', {}).get('coffers', [])]
    out, used = {}, set()
    for bi, b in enumerate(boxes):
        s = [(len(set(b) & c) / max(1, len(set(b) | c)), -abs(ci - bi), ci) for ci, (c, xy) in enumerate(L) if ci not in used and xy]
        if s and max(s)[0] >= .6: ci = max(s)[2]; used.add(ci); out[bi] = [round(float(v), 1) for v in L[ci][1]]
    return out


def common(L):
    """이름들의 앞쪽 같은 낱말"""
    w = [n.split() for n in L]; k = 0
    while all(len(x) > k + 1 for x in w) and len({x[k] for x in w}) == 1: k += 1
    return ' '.join(w[0][:k]) if w else ''


def sets(ids):
    """방어구 한 벌 (머리 · 몸통 · 손 · 다리 · 발) — 다섯 역할이 모두 한 벌씩 있을 때만"""
    A = [i for i in ids if 2 <= slot(i) <= 6 and len(jobs(i)) and len(jobs(i)) < len(ALL)]
    out, seen = [], set()
    for b in sorted((i for i in A if slot(i) == 3), key=lambda i: (-col(i, 'Level{Item}'), i)):
        J = jobs(b); cov = set(COVER.get(num(ITEM[b][IH['EquipSlotCategory']]), {3})); pc = {3: b}; pre = iname(b).split()[0]
        for s in (2, 4, 5, 6):
            if s in cov: continue
            c = [i for i in A if slot(i) == s and jobs(i) >= J and abs(col(i, 'Level{Item}') - col(b, 'Level{Item}')) <= 10]
            if not c: break
            share = lambda i: len(os.path.commonprefix([iname(i), iname(b)]))
            pc[s] = max(c, key=lambda i: (share(i), -len(jobs(i)), -i)); cov.add(s); cov |= COVER.get(num(ITEM[pc[s]][IH['EquipSlotCategory']]), set())
        if len(cov) < 5: continue
        k = tuple(sorted(pc.values()))
        if k in seen: continue
        seen.add(k); out.append([b, J, [pc.get(s, 0) for s in (2, 3, 4, 5, 6)]])
    have = set().union(*[o[1] for o in out]) if out else set()
    # 직업군이 빠지면 한 벌이 다 나오는 곳이 아님 (그 임무가 열린 뒤에 생긴 직업은 셈에서 뺌)
    if any(not (set(js) & have) for _, js in ROLE): return []
    byJ = collections.OrderedDict()
    for o in out: byJ.setdefault(o[1], []).append(o)
    if max(len(v) for v in byJ.values()) > 1:  # 같은 직업군 한 벌이 여럿 (옛 던전) → 이름이 가장 잘 맞는 한 벌
        out = [max(v, key=lambda o: len(common([iname(i) for i in o[2] if i]))) for v in byJ.values()]
    pr = common([iname(o[0]) for o in out]) if len(out) > 1 else ''
    order = lambda o: min(ALL.index(j) for j in o[1])
    L = []
    for b, J, pc in sorted(out, key=order):
        n = common([iname(i) for i in pc if i]); n = n[len(pr):].strip() if pr and n.startswith(pr) else n
        n = re.sub(r'(?<=.)의$', '', n)
        L.append([n or joblb(J, b), joblb(J, b), PHO['set'].get(str(b), 0), pc])
    return L


# 공식 문서 표에 없지만 한섭 템 설명글이 그 토벌전을 가리키는 것 (「리오레우스로부터 얻을 수 있는 재료. 주로 갈무리를 통해 얻을 수 있다.」)
EXTRA = {'ucob': {'n': '리오레우스', 'k': 'm', 'it': [22599, 23383]}}
stat = collections.Counter(); kinds = collections.defaultdict(collections.Counter); need = set(); allset = {}; USED = set(); idx = []; size = 0
for m in DUTY:
    S = OFF.get(m['id']); 
    if S is None: print('공식 자료 없음', m['id']); continue
    box, IDS = [], []
    add = lambda L: [IDS.append(i) or i for i in L if i in ITEM]
    for s in S:
        tome = sum(n for i, n in s['tok'] if i == 28)
        stat['시학 아닌 석판(뺌)'] += sum(1 for i, n in s['tok'] if i != 28)
        if s['k'] == 'b':
            name = s.get('n') or ' · '.join(dict.fromkeys(clean(MOBN[b]) for b in s['boss'] if b in MOBN)) or '보스'
            for j, b in enumerate(s['box'] or [[]]):
                o = {'n': name, 'k': 'b'}
                if len(s['box']) > 1: o['c'] = j + 1
                if not j and tome: o['t'] = tome
                o['it'] = add(dict.fromkeys(b))
                if s.get('q'): o['q'] = s['q']
                box.append(o)
            if s['rw']:
                o = {'n': name, 'k': 'r', 'it': add(dict.fromkeys(i for i, _, _ in s['rw']))}
                if any(f for *_, f in s['rw']): o['fx'] = [i for i, _, f in s['rw'] if f]
                q = {str(i): n for i, n, _ in s['rw'] if n > 1}
                if q: o['q'] = q
                box.append(o)
        else:
            xy = coords(m['ic'], s['box'])
            for j, b in enumerate(s['box']):
                o = {'n': f'보물상자 {j + 1}' if len(s['box']) > 1 else '보물상자', 'k': 'c'}
                if j in xy: o['xy'] = xy[j]
                o['it'] = add(dict.fromkeys(b)); box.append(o)
            if s['rw']: box.append({'n': '그 밖의 보상', 'k': 'r', 'it': add(dict.fromkeys(i for i, _, _ in s['rw'])), **({'fx': [i for i, _, f in s['rw'] if f]} if any(f for *_, f in s['rw']) else {})})
            if s['tok']: stat['상자 묶음 석판'] += 1
    if m['id'] in EXTRA:
        o = dict(EXTRA[m['id']]); o['it'] = add(o['it']); box.append(o)
    direct = list(dict.fromkeys(IDS)); ex, todo, done = [], [i for i in direct if not slot(i)], set()
    while todo:
        t = todo.pop(0)
        if t in done or slot(t): continue
        done.add(t); USED.add(t)
        if OPEN.get(t):
            L = sorted((x for x in OPEN[t] if x in ITEM and iname(x)), key=lambda i: (slot(i) or 99, i))
            if L:
                e = {'s': t, 'k': 'o', 'g': [{'c': [[t, 1]], 'it': add(L)}]}
                if '사용 시점의 직업에 맞는' in ITEM[t][IH['Description']]: e['one'] = 1
                ex.append(e)
        x = exchange(t)
        if x:
            for g in x[0]: add(g['it']); add([c for c, _ in g['c']]); todo += [i for i in g['it'] if not slot(i) and OPEN.get(i)]
            ex.append({'s': t, 'k': 'x', 'g': x[0], 'p': x[1]})
    ids = list(dict.fromkeys(IDS)); it = {}
    for i in ids:
        s = slot(i); need.add(i) if s else None
        it[str(i)] = [iname(i), col(i, 'Icon'), s, col(i, 'Level{Item}') if s else 0, col(i, 'DyeCount') if s else 0, ('u%d' % i if os.path.exists(os.path.join(HERE, '../assets/ult/%d.webp' % i)) else PHO['it'].get(str(i), 0)) if s else 0, joblb(jobs(i), i) if s else UIC.get(col(i, 'ItemUICategory'), '')]
    st = sets([i for i in ids if slot(i)]) if m['kind'] != 'ult' else []
    for x in st: allset[x[3][1]] = x[3]
    o = {'v': 1, 'it': it, 'box': box}
    if ex: o['ex'] = ex
    if st: o['set'] = st
    gd = any(slot(i) for i in direct); ge = any(slot(i) for i in ids)
    k = '장비가 바로' if gd else '재료 · 궤짝 → 장비까지' if ge else '장비 없음'
    kinds[m['kind']][k] += 1; kinds[m['kind']]['옷 줄'] += bool(st)
    if k == '장비 없음': print(' 장비 없음:', m['id'], m['name'], [iname(i) for i in direct][:8])
    mats = [i for i in direct if not slot(i) and UIC.get(col(i, 'ItemUICategory')) == '잡화' and not any(e['s'] == i for e in ex)]
    for i in mats: stat['이어지지 않은 잡화 ' + iname(i)] += 1
    if any(b['it'] or b.get('t') for b in box):
        idx.append(m['id']); b = dump(o); size += len(b.encode())
        if not DRY: os.makedirs(OUT, exist_ok=True); open(os.path.join(OUT, m['id'] + '.json'), 'w', encoding='utf8').write(b)
if not DRY:
    open(os.path.join(OUT, 'index.json'), 'w', encoding='utf8').write(dump(idx))
    for f in glob.glob(os.path.join(OUT, '*.json')):
        if os.path.basename(f)[:-5] not in idx + ['index']: os.remove(f)
# 사진 도구가 읽을 목록: 겉모습(모델 · 부위)이 같은 템끼리 한 묶음
look = collections.defaultdict(list)
for i in sorted(need): look[(slot(i), ITEM[i][IH['Model{Main}']], ITEM[i][IH['Model{Sub}']])].append(i)
open(os.path.join(TD, 'looks.json'), 'w', encoding='utf8').write(dump({'look': list(look.values()), 'set': list(allset.values())}))
print({k: dict(v) for k, v in kinds.items()})
print('이름 · 설명글로 이은 궤짝', {iname(i): n for i, n in BYNAME.items() if i in USED}) if '--debug' in sys.argv else None
print(f'{len(idx)}곳 · {size:,}B · 장비 {len(need)}종 · 겉모습 {len(look)} · 한 벌 {len(allset)}'); print(dict(stat))
