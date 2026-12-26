#!/usr/bin/env python3
"""메인퀘스트 정리 자료 → data/msq/msq.json   (이야기 글은 data/msq/story.json 에 따로, 이 스크립트가 만들지 않고 검사만 함)
 python3 -I tools/msq-build.py <한국 서버 csv 폴더> <영문 csv 폴더>      없는 표는 그 폴더에 내려받음
   한국: Ra-Workspace/ffxiv-datamining-ko csv/<표>.csv (화면에 나오는 이름은 모두 이 표의 공식 이름)
   영문: xivapi/ffxiv-datamining csv/en/Quest.csv (한국 Quest 표는 뒤쪽 칸 이름이 밀려 있어, 보상 · 할 일 위치 칸만 같은 번호로 읽음. 글자는 안 씀)
   같이 읽음: data/unlock/unlock.json (임무 ↔ 해금 퀘스트) · tools/data/unlock-way.json (말 걸어 여는 곳)
 순서 · 장 나눔 = ScenarioTree 표 (게임의 「주요 퀘스트 가이드」가 쓰는 순서와 장 번호). 앞 퀘스트 줄기와 어긋나면 멈춤.

 칸 설명 (번호 = 배열 칸)
  X  부 이름[]
  E  편 [이름, 부 칸, 첫 장 칸, 장 수]                       편 = 게임 저널의 묶음 이름
  C  장 [장 번호, 편 칸, 패치, 처음 레벨, 끝 레벨, 첫 퀘스트 칸, 퀘스트 수, 실제로 할 수, 갈래]
        갈래 0 = 모두 · 1 그리다니아 · 2 림사 로민사 · 3 울다하 시작 (셋 중 하나만 함)      실제로 할 수 = 묶음(V)은 하나로 셈
  P  지도 [장소 이름, 지도 번호, 배율, 지방 이름]     N  NPC 이름[]
  Q  퀘스트(하는 순서대로) [번호, 이름, 레벨, 장 칸, NPC 칸(-1), 지도 칸(-1), x, y, [앞 퀘스트], 깃발(1 = 혼자 하는 전투가 있음 · 2 = 앞 퀘스트 중 하나만), 묶음 칸(-1)]
  V  묶음 [[퀘스트 번호…], 까닭]  같은 자리에서 하나만 하는 퀘스트들. 까닭 1 = 시작 클래스마다 · 2 = 시작 도시마다 · 3 = 고른 총사령부마다
  K  종류 이름 {글자: 이름}
  A  메인퀘로 자동으로 열리는 것 {메인퀘 번호: [[종류, 이름, 레벨, [임무 번호…] 또는 0]]}
  S  그 메인퀘를 깨면 받을 수 있는 다른 퀘스트로 열리는 것 {메인퀘 번호: [[종류, 이름, 레벨, 부가 퀘스트 번호, 단계, [임무 번호…] 또는 0]]}
        단계 = 그 메인퀘 뒤로 이어서 해야 하는 부가 퀘스트 수(여는 퀘스트 포함) · 묶음 퀘스트에 걸린 것은 묶음 모두에게 똑같이 적음(직업만 빼고)
  B  부가 퀘스트 {번호: [이름, 레벨, NPC 칸, 지도 칸, x, y]}   번호 900000 이상 = 퀘스트가 아니라 말 걸기(unlock.json 과 같은 번호)
  F  메인퀘 조건 없이 레벨 등만 맞으면 받는 것 [[종류, 이름, 레벨, 부가 퀘스트 번호, 단계, [임무 번호…] 또는 0]]

 story.json (손으로 고치는 글 · 장마다 한 줄)
  X  부마다 한 줄 소개[]
  C  {장 번호: {t 제목, s 줄거리[{x 글, sp}], w 인물[{n 이름, d 한 줄 소개, sp}], p 장소[], m 이 장에서 기억할 것[{x 글, sp}]}}      sp 1 = 스포일러(그 장에 닿기 전에는 가림)
"""
import csv, json, os, re, sys, urllib.request
from collections import Counter, defaultdict
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); KO, EN = sys.argv[1], sys.argv[2]
U_KO = 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/'; U_EN = 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/'
csv.field_size_limit(10 ** 9)

def sheet(d, n, u):
    p = os.path.join(d, n + '.csv')
    if not os.path.exists(p):
        os.makedirs(d, exist_ok=True); print('받는 중', n)
        with urllib.request.urlopen(urllib.request.Request(u + n + '.csv', headers={'User-Agent': 'Mozilla/5.0'})) as r: b = r.read()
        open(p + '.part', 'wb').write(b); os.replace(p + '.part', p)
    return list(csv.reader(open(p, encoding='utf-8-sig')))
def ko(n): r = sheet(KO, n, U_KO); return r[1], r[2], {int(x[0]): x for x in r[3:] if x[0].lstrip('-').isdigit()}
def must(c, m):
    if not c: sys.exit('확인 실패: ' + m)

Qh, Qt, Q = ko('Quest'); _, Tt, TREE = ko('ScenarioTree'); _, _, JG = ko('JournalGenre'); _, _, JC = ko('JournalCategory'); _, _, EX = ko('ExVersion')
_, _, LV = ko('Level'); _, _, MP = ko('Map'); _, _, TT = ko('TerritoryType'); _, _, PN = ko('PlaceName'); _, _, NP = ko('ENpcResident'); _, _, EO = ko('EObjName')
_, _, CJ = ko('ClassJob'); _, _, CF = ko('ContentFinderCondition'); _, _, GA = ko('GeneralAction'); _, _, EM = ko('Emote'); _, _, QO = ko('QuestRewardOther')
_, _, SN = ko('SatisfactionNpc'); _, _, HT = ko('HowTo'); Ih, _, IT = ko('Item'); _, _, IA = ko('ItemAction'); _, _, AS = ko('AetherCurrentCompFlgSet'); _, _, AC = ko('AetherCurrent'); Mh, _, MT = ko('Mount')
e = sheet(EN, 'Quest', U_EN); Eh = {c: i for i, c in enumerate(e[0])}; EQ = {int(r[0]): r for r in e[1:] if r[0].isdigit()}
UN = json.load(open(R + '/data/unlock/unlock.json')); WAY = json.load(open(R + '/tools/data/unlock-way.json'))

# ── 칸 확인 (밀려 있는 표라 알려진 행으로 확인)
G = 1643
must(Q[67205][1] == '창천의 이슈가르드' and Q[67205][G] == '3' and JG[3][4] == '창천의 이슈가르드' and Q[66211][10] == '66209' and Q[66211][12] == '66210', 'Quest 칸')
must(Tt[4] == 'QuestChapter' and TREE[65575][5] == 'T_VER200_01_Gri_01' and TREE[65575][7] == '10', 'ScenarioTree 칸')
must(CF[4][44] == '사스타샤 침식 동굴' and EX[0][1] == '신생 에오르제아' and NP[1001353][1] == '모모디' and Qh[21].startswith('GrandCompany') and GA[8][1] == '데존', '여러 표 칸')
bad = [i for i in Q if i in EQ and Q[i][1] and Q[i][G] != EQ[i][Eh['JournalGenre']]]; must(len(bad) <= 5, '한 · 영 Quest 칸 대조 %d' % len(bad))
E = lambda i, c: int(EQ[i][Eh[c]] or 0) if i in EQ else 0
qn = lambda i: ' '.join(Q[i][1].split())
AFTER = {68478: 68614, 68148: 68478, 68149: 68148, 70995: 70977}      # 앞 퀘스트 칸이 비어 있지만 앞 지역 · 앞 던전을 먼저 해야 하는 것
prev = lambda i: [int(Q[i][c]) for c in (10, 12, 13) if Q[i][c] != '0' and int(Q[i][c]) in Q and Q[int(Q[i][c])][1]] + ([AFTER[i]] if i in AFTER else [])
anyone = lambda i: Q[i][9] == '2' and len(prev(i)) > 1
place = lambda i: PN[int(i)][1] if int(i) in PN else ''
script = lambda i: [(Q[i][51 + k], int(Q[i][101 + k] or 0)) for k in range(50) if Q[i][51 + k]]

# ── 메인퀘 = ScenarioTree 에 있는 퀘스트. 저널의 「주요 퀘스트」 묶음(1~15)에 있는 것이 모두 들어 있어야 함
M = sorted(TREE, key=lambda i: (int(TREE[i][7]), int(TREE[i][4]), i)); key = lambda i: int(TREE[i][7])
main = {i for i in Q if Q[i][1] and int(Q[i][G]) in JG and int(Q[i][G]) and JC[int(JG[int(Q[i][G])][2])][4] in ('0', '1')}
lost = sorted(main - set(M)); must(not lost, '순서 표에 없는 메인퀘 %s' % lost)
ch = lambda i: int(TREE[i][4]); CITY = {1: 1, 2: 2, 3: 3}
gen = lambda i: int(Q[i][G]) if i in main else 1   # 세 도시의 맨 처음 퀘스트는 저널 묶음이 부가 퀘스트로 되어 있음
# 하는 순서: 세 도시 갈래는 갈래째로 이어 붙임
M.sort(key=lambda i: (ch(i) if ch(i) <= 3 else 4, key(i), i))

P, Pi, N, Ni = [], {}, [], {}
def idx(L, I, k):
    if k not in I: I[k] = len(L); L.append(list(k) if isinstance(k, tuple) else k)
    return I[k]
def xy(v, o, sf): c = sf / 100; return round(41 / c * (((float(v) + int(o)) * c + 1024) / 2048) + 1, 1)
def spot(level):
    l = LV.get(int(level)); m = l and MP.get(int(l[8]))
    if not m: return -1, 0, 0
    sf = int(m[8]) or 100; nm = place(m[12]) or place(TT[int(l[10])][6] if int(l[10]) in TT else 0)
    if not nm: return -1, 0, 0
    return idx(P, Pi, (nm, m[7], sf, place(m[11]))), xy(l[1], m[9], sf), xy(l[3], m[10], sf)
def npc(i):
    i = int(i); n = NP[i][1] if i in NP else EO[i][1] if i in EO else ''
    return idx(N, Ni, n) if n else -1

# ── 묶음: 같은 장 안에서 순서 번호가 같은 것 = 하나만 함. 클래스별 · 도시별(앞 갈래별) · 총사령부별
V, Vi = [], {}
same = defaultdict(list)
for i in M: same[(ch(i), key(i))].append(i)
for (c, k), L in same.items():
    if len(L) < 2: continue
    why = 1 if any(E(i, 'ClassJobUnlock') for i in L) else 3 if all(re.search(r'쌍사당|흑와단|불멸대|숲의 의지|바다가 모든|부와 나라', Q[i][1]) for i in L) else 2
    for i in L: Vi[i] = len(V)
    V.append([L, why])

# ── 장 · 편
C, En, Ei, Ci = [], [], {}, {}
qi = {i: n for n, i in enumerate(M)}
for i in M:
    c = ch(i)
    if c not in Ci:
        g = gen(i)
        if g not in Ei: Ei[g] = len(En); En.append([JG[g][4], int(Q[i][3]), len(C), 0])
        v = re.match(r'T_VER(\d)(\d\d)', TREE[i][5]); p = v.group(1) + '.' + (v.group(2)[0] if v.group(2)[1] == '0' else v.group(2))
        Ci[c] = len(C); En[Ei[g]][3] += 1; C.append([c, Ei[g], p, 0, 0, qi[i], 0, 0, CITY.get(c, 0)])
    x = C[Ci[c]]; x[6] += 1; must(qi[i] == x[5] + x[6] - 1, '장 %d 의 퀘스트가 흩어져 있음' % c)
    lv = int(Q[i][5]); x[3] = min(x[3] or lv, lv); x[4] = max(x[4], lv)
for x in C: x[7] = len({key(i) for i in M[x[5]:x[5] + x[6]]})
QS = []
for i in M:
    r = Q[i]; p, x, y = spot(r[41])
    QS.append([i, qn(i), int(r[5]), Ci[ch(i)], npc(r[40]), p, x, y, prev(i), (1 if any(s.startswith('QUESTBATTLE') for s, _ in script(i)) else 0) | (2 if anyone(i) else 0), Vi.get(i, -1)])

# ── 줄기 검사: 앞 퀘스트가 모두 표에 있고, 순서가 앞이고, 시작은 세 도시뿐, 끝은 하나
MS = set(M); must([i for i in M if not prev(i)] == [65575, 65643, 66130], '시작 퀘스트')
for i in M:
    for p in prev(i): must(p in MS and key(p) < key(i), '앞 퀘스트 순서 %d ← %d' % (i, p))
hasnext = {p for i in M for p in prev(i)}; ends = [i for i in M if i not in hasnext]; must(len(ends) == 1, '끝 퀘스트 %s' % ends)

# ── 처음 가는 지역: 받는 곳 · 할 일 위치가 그 지역인 첫 메인퀘 (TerritoryIntendedUse 0 도시 · 1 들판). 신생 들판은 언제든 걸어갈 수 있으므로 「잠금」으로는 쓰지 않음
td = [c for c in Eh if 'ToDoLocation' in c]; first = {}
def terr(level): l = LV.get(int(level or 0)); return int(l[10]) if l else 0
cityT = {}
for i in M:
    for t in [terr(Q[i][41])] + ([terr(EQ[i][Eh[c]]) for c in td] if i in EQ else []):
        if t in TT and TT[t][10] in ('0', '1') and place(TT[t][6]):
            first.setdefault(t, i)
            if ch(i) <= 3: cityT.setdefault((t, ch(i)), i)
A, S = defaultdict(list), defaultdict(list)
KN = {'d': '던전', 't': '토벌전', 'r': '레이드', 'a': '연합 레이드', 'u': '절', 'o': '특수 콘텐츠', 'z': '지역', 'f': '비행', 'm': '탈것', 'e': '감정 표현', 'y': '기능', 'j': '직업', 'b': '우호부족', 'c': '단골손님', 'w': '무기 강화', 'h': '이야기 · 역할 퀘스트'}
zoneN = defaultdict(list)
for t, i in first.items(): zoneN[place(TT[t][6])].append((key(i), i, t))
def add(D, i, row):
    if row not in D[i]: D[i].append(row)
seenZ = set()
for t, i in sorted(first.items(), key=lambda a: qi[a[1]]):
    nm = place(TT[t][6]); base = [x for x in zoneN[nm]]
    if min(base)[2] != t: continue
    if ch(i) <= 3:
        for (tt, c), j in cityT.items():
            if tt == t: add(A, j, ['z', nm, int(Q[j][5]), 0])
        rest = [j for j in M if ch(j) > 3 and t in [terr(Q[j][41])] + [terr(EQ[j][Eh[c]]) for c in td]]
        miss = [c for c in (1, 2, 3) if (t, c) not in cityT]
        if miss and rest and ch(rest[0]) <= 11: add(A, rest[0], ['z', nm, int(Q[rest[0]][5]), 0])
    else: add(A, i, ['z', nm, int(Q[i][5]), 0])

# ── 임무: 메인퀘로 바로 열리는 것 / 부가 퀘스트로 열리는 것
DK = {0: 'd', 1: 't', 2: 'r', 3: 'a', 4: 'u', 5: 'o'}
OLD = {131, 132, 133, 202, 203, 225, 234}     # 예전 디아뎀 제도(지금은 못 감)
FIXQ = {23: 67062, 24: 67060, 25: 67061, 221: 67938, 220: 67909}      # unlock.json 이 다른 퀘스트(들르기만 하는 것)를 가리키는 임무 → 해금 표시(UNLOCK…)가 있는 퀘스트
for d in UN['D']:
    if d[0] in FIXQ: d[6] = FIXQ[d[0]]; must(any(s.startswith('UNLOCK') for s in Q[d[6]][51:101]), 'FIXQ %d' % d[0])
DU = [d for d in UN['D'] if d[6] and d[3] not in (7, 19) and d[0] not in OLD and re.search('[가-힣]', d[1]) and not re.search('[ぁ-んァ-ヶ]', d[1])]
def merge(L):  # 「… 1 · 2 · 3 · 4」 · 「B1~B10 …」 처럼 이어지는 이름을 한 줄로
    out = []
    for nm, lv, q, c in L:
        m = re.match(r'^(.*?)[ :]*(?:(\d+)|(B?\d+~B?\d+층?|제\d+~\d+순례길))$', nm)
        if out and m and out[-1][4] == m.group(1): o = out[-1]; o[3].append(c); o[5] = m.group(2) or m.group(3); continue
        out.append([nm, lv, q, [c], m.group(1) if m else None, None])
    res = []
    for nm, lv, q, cs, b, l in out:
        if l:
            a = nm[len(b):].strip(' :'); nm = b + (' %s~%s' % (a, l) if l.isdigit() else ' %s~%s' % (a.split('~')[0], l.split('~')[-1]))
        res.append([nm, lv, q, cs])
    return res

# ── 부가 퀘스트가 요구하는 가장 뒤의 메인퀘
ic2q = {int(CF[d[0]][4]): d[6] for d in UN['D'] if CF[d[0]][3] == '1' and d[6]}; c2q = {d[0]: d[6] for d in UN['D']}
GC = {1: 66220, 2: 66219, 3: 66221}; TALK = {900000 + v['o'][0]: v for v in WAY['V']}
must('바다' in Q[66220][1] and '숲' in Q[66219][1], '총사령부 입대 퀘스트')
zlock = lambda t: qi_key(first[t]) if t in first and TT[t][30] != '0' else (0, 0)   # 확장팩 지역은 메인퀘가 데려다줄 때까지 못 감
qi_key = lambda i: (key(i), i)
memo = {}
def need(i, city, st=()):
    """(가장 뒤 메인퀘 순서, 번호) · 그 도시 갈래로는 못 받으면 None"""
    if i in MS: return None if ch(i) <= 3 and ch(i) != city else qi_key(i)
    if (i, city) in memo: return memo[i, city]
    if i in st: return (0, 0)
    st += (i,); L = []
    if i >= 900000:
        v = TALK[i]; L = [need(q, city, st) for q in v['q']] + [need(c2q[c], city, st) for c in v['c'] if c2q.get(c)]
        lv = Q[v['b']][41] if v.get('b') else v['l']; L.append(zlock(terr(lv)))
    else:
        ps = [need(p, city, st) for p in prev(i)]
        if anyone(i): ps = [p for p in ps if p is not None]; L += [min(ps)] if ps else [None]
        else: L += ps
        L += [need(ic2q[int(Q[i][c])], city, st) for c in (24, 25, 26) if int(Q[i][c]) in ic2q]
        if int(Q[i][21]): L.append(qi_key(GC[int(Q[i][21])]))
        L.append(zlock(terr(Q[i][41])))
    r = None if any(x is None for x in L) else max(L or [(0, 0)])
    memo[i, city] = r; return r
def chain(i, st=()):
    if i in MS or i in st: return frozenset()
    st += (i,)
    if i >= 900000:
        v = TALK[i]; return frozenset().union(*[chain(q, st) for q in v['q']], *[chain(c2q[c], st) for c in v['c'] if c2q.get(c)])
    s = {i}; cs = [chain(p, st) for p in prev(i)]
    if cs: s |= min(cs, key=len) if anyone(i) else frozenset().union(*cs)
    for c in (24, 25, 26):
        if int(Q[i][c]) in ic2q: s |= chain(ic2q[int(Q[i][c])], st)
    return frozenset(s)
B, F = {}, []
def side(q):
    if q in B: return
    if q >= 900000:
        u = UN['Q'][str(q)]; v = TALK[q]; lv = Q[v['b']][41] if v.get('b') else v['l']; p, x, y = spot(lv)
        B[q] = [u[0], u[1], idx(N, Ni, UN['N'][u[3]]) if u[3] >= 0 else -1, p, x, y]; return
    p, x, y = spot(Q[q][41]); B[q] = [qn(q), int(Q[q][5]), npc(Q[q][40]), p, x, y]
def put(k, nm, lv, qs, cf=0):
    """qs = 도시 · 총사령부마다 따로 있는 같은 퀘스트들. 닿는 메인퀘마다 한 번씩 적음"""
    got = {}
    for q in qs:
        for c in (1, 2, 3):
            r = need(q, c)
            if r is None: continue
            got.setdefault(r[1], q)
    must(got, nm + ' 를 못 붙임'); st = lambda q: max(1, len(chain(q))) if q < 900000 else len(chain(q)) + 1
    for m, q in got.items():
        side(q); row = [k, nm, lv, q, st(q), cf]
        if m: add(S, m, row)
        elif not any(f[:2] == row[:2] for f in F): F.append(row)

FEST = {97, 98}
hol = lambda q: q < 900000 and int(Q[q][G]) and int(JG[int(Q[q][G])][2]) in FEST   # 기간 한정 이벤트 · 방문자 퀘스트
CITYQ = {65594: [65594, 65595, 65596], 67063: [67063, 67064, 67065]}; CITYQ.update({b: v for v in list(CITYQ.values()) for b in v})
auto, sd, skip = defaultdict(list), defaultdict(list), []
for d in sorted(DU, key=lambda d: (d[9], d[0])):
    if hol(d[6]) or d[1].endswith('수렵전'): skip.append(d[1]); continue
    (auto if d[6] in MS else sd)[(d[6], DK[d[2]])].append((d[1], d[4], d[6], d[0]))
for (q, k), L in auto.items():
    for nm, lv, _, cs in merge(L): add(A, q, [k, nm, lv, cs])
ONE = {'3': ('길드 작전', 10), '27': ('가면 무투회 (청마도사)', 60), '40': ('마수 시련장 (마수조련사)', 30)}   # 임무가 많아 한 줄로 묶는 종류
gd = {t: [x for (q, k), L in sd.items() for x in L if CF[x[3]][46] == t] for t in ONE}
byK = defaultdict(list)
for (q, k), L in sd.items():
    if CF[L[0][3]][46] in ONE: continue
    byK[k].extend(L)
for t, (nm, lv) in ONE.items():
    q = min(gd[t], key=lambda x: (min(r for r in (need(x[2], c) for c in (1, 2, 3)) if r), len(chain(x[2])), x[3]))[2]
    put('o', nm, lv, CITYQ.get(q, [q]) if t != '3' else CITYQ[65594], sorted(x[3] for x in gd[t]))
for k, L in byK.items():
    L.sort(key=lambda x: (min(r for r in (need(x[2], c) for c in (1, 2, 3)) if r), len(chain(x[2])), x[3]))
    tier = defaultdict(list)          # 레이드 한 편(1~4)은 첫 층 퀘스트로 한 줄
    for x in L:
        m = re.match(r'^(.*?)[ :]*(\d+|B?\d+~B?\d+층?|제\d+~\d+순례길)$', x[0]); tier[(m.group(1) if m else x[0], min(r for r in (need(x[2], c) for c in (1, 2, 3)) if r))].append(x)
    for t, G2 in tier.items():
        num = lambda x: int((re.findall(r'\d+', x[0]) or [0])[-1] if not x[0].endswith(')') else 0)
        G2.sort(key=lambda x: (num(x), x[3]))
        for nm, lv, q, cs in merge(G2): put(k, nm, lv, CITYQ.get(q, [q]), cs)

# ── 메인퀘가 직접 여는 기능 (대본에 적힌 안내 · 해금 이름으로 확인)
TOK = [(r'^UNLOCK_IMAGE_INN', '여관'), (r'^LOGMESSAGE_RECOMMEND_LIST_UNLOCK', '추천 임무'), (r'^UNLOCK_IMAGE_AIRSHIP', '비공정'), (r'^COLLECT_PARTY_UNLOCK', '파티 찾기'),
       (r'^HOWTO_RETAINER_EMPLOY', '집사 고용'), (r'^HOW_TO_GRANDCOMPANY', '총사령부 입대'), (r'^HOW_TO_SUPPLY', '군수품 및 보급품 조달'), (r'^LOGMESSAGE_MONSTERNOTE_PAGE_UNLOCK', '토벌수첩: 총사령부 항목'),
       (r'^UNLOCK_AETHER_CURRENTS', '풍맥의 샘 찾기 (비행 준비)'), (r'^HOWTO_SWIM_UNLOCK', '물속을 헤엄치기')]
for i in M:
    for t, nm in TOK:
        if any(re.match(t, s) for s, _ in script(i)): add(A, i, ['y', nm, int(Q[i][5]), 0])
    if any(s == 'SCREEN_IMAGE_FLYING' for s, _ in script(i)): add(A, i, ['f', '신생 에오르제아 지역', int(Q[i][5]), 0])
    for c in ('ClassJobUnlock',):
        if E(i, c): add(A, i, ['j', CJ[E(i, c)][1], int(Q[i][5]), 0])
    if E(i, 'EmoteReward'): add(A, i, ['e', EM[E(i, 'EmoteReward')][1], int(Q[i][5]), 0])
    if E(i, 'OtherReward') and QO[E(i, 'OtherReward')][2] == '풍맥의 나침반': add(A, i, ['y', '풍맥의 나침반', int(Q[i][5]), 0])
    for c in ['Reward[%d]' % n for n in range(7)] + ['OptionalItemReward[%d]' % n for n in range(5)]:
        it = IT.get(E(i, c)); a = it and IA.get(int(it[Ih.index('ItemAction')]))
        if a and a[5] == '1322': add(A, i, ['m', MT[int(a[6])][Mh.index('Singular')], int(Q[i][5]), 0])
must(any(r[1] == '비공정' for v in A.values() for r in v) and any(r[1] == '집사 고용' for v in A.values() for r in v), '대본 이름')
WEB = {69190: [['y', '트러스트', 80, 0]]}     # 게임 표에 없어 공개 자료로 확인한 것
for i, L in WEB.items():
    for r in L: add(A, i, r)

# ── 비행: 풍맥의 샘을 주는 메인퀘 가운데 마지막 것에 「나머지 풍맥만 찾으면 됨」 으로 적음
for r in AS.values():
    t = int(r[1]); L = [int(AC[int(x)][1]) for x in r[2:] if x != '0' and int(x) in AC]
    mq = [q for q in L if q in MS]; sq = [q for q in L if q and q not in MS]
    if t not in TT or not mq or TT[t][30] == '0': continue      # 신생 지역은 아래 표시(SCREEN_IMAGE_FLYING)로 한 번에
    i = max(mq, key=key); add(A, i, ['f', place(TT[t][6]), int(Q[i][5]), 0])
    for q in sq: side(q)
    A[i][-1] += [sum(1 for q in L if not q), sq]           # 비행 줄만 칸이 둘 더 있음: 들판에서 찾는 풍맥 수 · 부가 퀘스트로 받는 풍맥의 퀘스트 번호

# ── 부가 퀘스트로 여는 기능 (이름은 게임 도움말 · 메뉴 이름)
SYS = [('y', '길드 의뢰', [65756, 66223, 66229]), ('y', '미용실 (머리 모양 바꾸기)', [66746]), ('y', '공략수첩', [66967]), ('y', '염색', [66235]), ('y', '장비 투영 · 투영세트', [68553]), ('y', '마테리아 정제', [66174]),
       ('y', '마테리아 장착', [66175]), ('y', '금단의 마테리아 장착', [66176]), ('y', '마테리아 합성', [66999]), ('y', '아이템 분해', [65688]), ('y', '정제', [67633]), ('y', '탐험수첩', [65698]), ('y', '집사 수행 보내기', [66968, 66969, 66970]),
       ('m', '내 초코보', [66236, 66237, 66238]), ('y', '초코보와 함께 싸우기', [66698]), ('y', '내 초코보 육성', [67096]), ('y', '모험가 소대', [67925, 67926, 67927]), ('o', '크리스탈라인 컨플릭트', [66640, 66641, 66642]),
       ('y', '마물 사냥', [67099, 67100, 67101]), ('y', '마물 사냥: 이슈가르드', [67655]), ('y', '마물 사냥: 쿠가네', [68472]), ('y', '마물 사냥: 크리스타리움', [69133]), ('y', '마물 사냥: 올드 샬레이안', [69712]), ('y', '마물 사냥: 툴라이욜라', [70545]),
       ('y', '악기 연주', [68555]), ('y', '보물 지도 해독', [66747]), ('y', '임무 다시보기', [68624]), ('y', '임무 다시하기', [69295]), ('y', '소장품 제작 · 채집', [67631]), ('y', '제작 전문화', [67632]), ('y', '작살질', [68458]), ('y', '쿠로의 공상 수첩', [67928]),
       ('o', '골드 소서', [65970]), ('o', '트리플 트라이어드', [65973]), ('o', '패션 체크', [68617]), ('o', '작패유희', [68737]), ('o', '무인도 개척', [70179]), ('o', '우주 개척', [70789]), ('o', '도마 도읍지 부흥', [68622]), ('o', '이슈가르드 부흥', [69208]),
       ('y', '주택가: 라벤더 안식처', [66748]), ('y', '주택가: 하늘잔 마루', [66749]), ('y', '주택가: 안갯빛 마을', [66750]), ('y', '주택가: 시로가네', [68167]), ('y', '주택가: 지고천 거리', [69708]),
       ('w', '조디악 웨폰', [66971]), ('w', '아니마 웨폰', [67747]), ('w', '군힐드의 검 복각 (세이브 더 퀸)', [69380]), ('w', '맨더빌 웨폰', [70188]), ('w', '팬텀 웨폰', [70855]),
       ('h', '힐디브랜드', [66740]), ('h', '힐디브랜드 창천편', [67762]), ('h', '힐디브랜드 홍련편', [68544]), ('h', '돌아온 힐디브랜드', [70078]), ('h', '역할 퀘스트 칠흑편', [68779]), ('h', '역할 퀘스트 효월편', [69638]), ('h', '역할 퀘스트 황금편', [70353]),
       ('h', '중용의 공예관 (제작 · 채집)', [69191]), ('h', '마법대학 (제작 · 채집)', [69668]), ('h', '와추메키메키 종합상가 (제작 · 채집)', [70502])]
for k, nm, qs in SYS:
    for q in qs: must(q in Q and Q[q][1], 'SYS %s %d' % (nm, q))
    put(k, nm, int(Q[qs[0]][5]), qs)
SHOW = {'염색': 15, '분해': 5, '정제': 21}
for nm, g in SHOW.items(): must(GA[g][1] == nm, '일반 기술 이름 ' + nm)
# 우호부족: 저널 묶음마다 첫 퀘스트
tribe = defaultdict(list)
for i in Q:
    g = int(Q[i][G] or 0); c = int(JG[g][2]) if g in JG else 0
    if Q[i][1] and c in JC and JC[c][4] in ('4', '5') and JG[g][4] == '우호부족 이야기': tribe[JC[c][1].split(': ')[1]].append(i)
for nm, L in tribe.items():
    r = [i for i in L if not chain(i) & (set(L) - {i})]; q = min(r, key=lambda i: (int(Q[i][5]), i)); put('b', nm + '족', int(Q[q][5]), [q])
for r in SN.values():
    if r[2] != '0' and int(r[2]) in Q: put('c', NP[int(r[1])][1], int(r[3]), [int(r[2])])
# 직업: 메인퀘 조건이 있는 잡 + 조건 없이 레벨만 맞으면 되는 잡 (첫 퀘스트 = data/bq/bq.json 의 직업 줄과 같음)
BQ = json.load(open(R + '/data/bq/bq.json')); jobs = {r[1]: r for r in CJ.values()}
for n, base, st, get, _ in BQ['J']:
    if not get and n != '청마도사': continue          # 기본 클래스 · 제작 · 채집은 길드에 가면 됨 → 뺌
    q = st if n not in ('기공사', '암흑기사', '점성술사') else get
    put('j', n, int(Q[get or st][5]), [get or st])

# 묶음(하나만 하는 퀘스트들)에 걸린 것은 어느 쪽을 해도 열리므로 모두에게 적음 (직업만 빼고)
for L, _ in V:
    for D in (A, S):
        rows = [r for i in L for r in D.get(i, []) if r[0] != 'j']
        for i in L:
            for r in rows:
                if not any(x[:2] == r[:2] for x in D[i]): D[i].append(r)
order = list(KN)
for D in (A, S):
    for i in D: D[i].sort(key=lambda r: (order.index(r[0]), r[2]) if D is A else (order.index(r[0]), r[4], r[2]))
F.sort(key=lambda r: (r[2], order.index(r[0])))
# 사진 짝: 임무 번호 → [공략 열쇠(assets/raids/<열쇠>.webp), 같은 임무의 공략이면 1 · 극 토벌전 사진을 빌렸으면 0]
RA = json.load(open(R + '/data/find/a.json', encoding='utf8'))['ra']; I = {}
key = lambda t: re.sub(r'\s|토벌전|^진 |^극 ', '', t)
for r in RA:
    if r[10]: I.setdefault(str(r[10]), [r[0], 1])
LEND = {'선왕 모그루 모그 XII세 토벌전': 'rmwyd487n', '종언의 결전': 'ewex3'}
for D in (A, S):
    for rows in D.values():
        for r in rows:
            du = (r[3] if D is A else r[5]) if r[0] == 't' else 0
            if not du or any(str(i) in I for i in du): continue
            k = LEND.get(r[1]) or next((x[0] for x in RA if x[2] == 'ex' and key(x[1]) == key(r[1])), '')
            if k: I[str(du[0])] = [k, 0]
use = {str(i) for D in (A, S) for rows in D.values() for r in rows if r[0] in 'dtrau' for i in ((r[3] if D is A else r[5]) or [])}
I = {k: v for k, v in I.items() if k in use}
out = {'v': 1, 'I': I, 'X': [EX[i][1] for i in range(6)], 'E': En, 'C': C, 'P': P, 'N': N, 'Q': QS, 'V': V, 'K': KN,
       'A': {str(i): A[i] for i in M if A.get(i)}, 'S': {str(i): S[i] for i in M if S.get(i)}, 'B': {str(k): B[k] for k in sorted(B)}, 'F': F}
os.makedirs(R + '/data/msq', exist_ok=True); dst = R + '/data/msq/msq.json'
json.dump(out, open(dst, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))

print('메인퀘', len(M), '· 장', len(C), '· 편', len(En), '· 묶음', len(V), '· 크기', os.path.getsize(dst))
for x, nm in enumerate(out['X']):
    cs = [c for c in C if En[c[1]][1] == x]; one = sum(c[7] for c in cs if c[8] in (0, 1))
    print(' ', nm, '퀘스트', sum(c[6] for c in cs), '· 한 사람이 할 수(그리다니아 시작)', one, '· 장', len(cs))
print('자리 없음', [(q[0], q[1]) for q in QS if q[5] < 0], 'NPC 없음', [(q[0], q[1]) for q in QS if q[4] < 0])
print('자동', Counter(r[0] for v in A.values() for r in v), '부가', Counter(r[0] for v in S.values() for r in v), '조건 없음', len(F), '기간 한정이라 뺌', skip)
sp = R + '/data/msq/story.json'
if os.path.exists(sp):
    s = json.load(open(sp, encoding='utf8')); cid = {str(c[0]) for c in C}
    must(set(s['C']) == cid, 'story.json 장 번호 %s' % sorted(set(s['C']) ^ cid)); must(len(s['X']) == 6, 'story.json 부 수')
    nn = {r[1] for r in NP.values()}; pn = {r[1] for r in PN.values()}
    for k, c in s['C'].items():
        must(set(c) == {'t', 's', 'w', 'p', 'm'} and 2 <= len(c['s']) <= 4 and 1 <= len(c['m']) <= 3, 'story.json %s장 모양' % k)
    print('이야기: 장', len(s['C']), '· 게임 데이터 이름과 다른 인물', sorted({w['n'] for c in s['C'].values() for w in c['w']} - nn), '· 장소', sorted({p for c in s['C'].values() for p in c['p']} - pn))
