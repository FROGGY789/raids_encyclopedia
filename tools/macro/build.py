#!/usr/bin/env python3
"""수첩 → 매크로 자료 만들기 (한섭 게임 데이터 CSV → data/macro/*.json · assets/macro/*.webp)
  python3 -I tools/macro/build.py <CSV 폴더> [아이콘 받아 둘 폴더]
  직업별 매크로 글은 손으로 고치는 jobs.json (검사 · 그림은 check.py)
  CSV: Action CraftAction ClassJob Emote TextCommand Recipe RecipeLevelTable Item (첫 줄 key · 둘째 줄 이름 · 셋째 줄 형식)
  base.json  직업별로 쓰는 기술 번호 · 기술 이름/그림 · 감정 표현 명령어 · 제작 기술 이름/그림/배우는 레벨
  r-N.json   제작 종류 N(0 목수 … 7 요리사)의 레시피 { L: 난이도 칸 번호 → [레벨, 별, 작업량, 품질, 작업 나눗수, 품질 나눗수, 작업 보정, 품질 보정, 내구도], R: [[번호, 이름, 그림, 난이도 칸, 작업량%, 품질%, 내구도%, 표시, 필요 작업 숙련도, 필요 가공 숙련도]] }
             표시: 1 = 품질이 상관없는 것 · 2 = 고난도 · 이름이 겹치는 임무용(우주 탐사) 레시피는 뺌
"""
import csv, io, json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
SRC = sys.argv[1]; ICD = sys.argv[2] if len(sys.argv) > 2 else os.path.join(SRC, 'ic'); os.makedirs(ICD, exist_ok=True)
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = os.path.join(ROOT, 'data/macro'); IMG = os.path.join(ROOT, 'assets/macro')
for d in (OUT, IMG): os.makedirs(d, exist_ok=True)
rd = lambda s: list(csv.reader(open(os.path.join(SRC, s + '.csv'), encoding='utf-8-sig')))
rows = lambda s: {r[0]: r for r in rd(s) if r and r[0].isdigit()}
A, C = rows('Action'), rows('CraftAction')
# 코드, 묶음, 부활, 바닥, 커서 올린 사람, 지켜 주기, 알리기
JOBS = [
 ['PLD','방어',0,[],[],[7382,27],[3540,7385,7535]],['WAR','방어',0,[],[],[16464],[7388,7535]],['DRK','방어',0,[],[],[7393,25754],[16471,7535]],['GNB','방어',0,[],[],[25758,16151],[16160,7535]],
 ['WHM','회복',125,[3569,25862],[135,140,3570,7432,25861,7568],[],[16536,7433]],['SCH','회복',173,[188],[185,189,190,7434,25867,7568],[],[7436,25868]],['AST','회복',3603,[7439],[3614,3595,16556,25873,37023,37026,7568],[],[16552,16559]],['SGE','회복',24287,[],[24285,24296,24303,24305,24317,24295,7568],[],[24298,24310,24311]],
 ['MNK','근거리',0,[],[25762],[],[7396,65,7549]],['DRG','근거리',0,[],[],[],[3557,7549]],['NIN','근거리',0,[2262],[],[],[36957,7549]],['SAM','근거리',0,[],[],[],[7549]],['RPR','근거리',0,[],[],[],[24405,7549]],['VPR','근거리',0,[],[34646],[],[7549]],
 ['BRD','원거리',0,[],[3561],[],[118,7405,7408]],['MCH','원거리',0,[],[],[],[16889,2887]],['DNC','원거리',0,[],[16006],[],[16012,16015]],
 ['BLM','마법',0,[3573],[155],[],[7560]],['SMN','마법',173,[],[190],[],[25801,7560]],['RDM','마법',7523,[],[7514],[],[7520,25857,7560]],['PCT','마법',0,[],[],[],[34685,34686,7560]]]
PV = [(29237,'SCH'),(29266,'SGE'),(29673,'SMN'),(29678,'SMN'),(29513,'NIN'),(29412,'MCH'),(29066,'PLD'),(41443,'GNB'),(29093,'DRK'),(29224,'WHM')]
PVC = [(29094,'DRK'),(29097,'DRK'),(29069,'PLD'),(29415,'MCH'),(29537,'SAM'),(29497,'DRG'),(29515,'NIN'),(29083,'WAR'),(29130,'GNB'),(29401,'BRD'),(29230,'WHM')]
NM = {r[2]: r[1] for r in rows('ClassJob').values()}
ids = {7561, 7533, 7537} | {p for p, _ in PV + PVC}
for j in JOBS:
    if j[2]: ids.add(j[2])
    for k in (3, 4, 5, 6): ids |= set(j[k])
icons, SK = set(), {}
for i in sorted(ids): r = A[str(i)]; SK[str(i)] = [r[1], int(r[3])]; icons.add(int(r[3]))
CH = rd('CraftAction')[1]; ci, cl = CH.index('Icon'), CH.index('ClassJobLevel'); AH = rd('Action')[1]; al = AH.index('ClassJobLevel')
CI = dict(mm=100379, rf=100387, te=100283, bs=100001, cs=100203, gw=100403, ps=100427, ds=100323, bt=100002, st=100004, at=100411, pt=100227, pp=100299, rt=100443, tf=100435, by=100339, ob=100010, mend=100003, im=100467, tp=100475)
AI = dict(ve=19297, inn=19004, gs=260, wn=4631, w2=4639, ma=4574); CS = {}
for k, i in CI.items(): r = C[str(i)]; CS[k] = [r[1], int(r[ci]), int(r[cl])]; icons.add(int(r[ci]))
for k, i in AI.items(): r = A[str(i)]; CS[k] = [r[1], int(r[3]), int(r[al])]; icons.add(int(r[3]))
TC = rows('TextCommand'); E = rows('Emote'); EM = []
for n in [5,154,172,15,16,41,8,7,6,29,43,34,110,122,30,18,48,20,17,11,101,102,103,104,109,118,119,120,126,145,274,45,133,123,117,284,211,193,192,28,42,31,263,282]:
    r = E.get(str(n))
    if not r or not r[1]: continue
    t = [x for x in r[2:] if x.isdigit() and x in TC and 400 < int(x) < 900]
    if not t: print('명령어 없음', r[1]); continue
    ii = [i for i, x in enumerate(r) if i > 8 and x.startswith('246') and len(x) == 6][0]
    EM.append([r[1], TC[t[0]][9], TC[t[0]][6], int(r[ii])]); icons.add(int(r[ii]))
icons |= {61201, 61202, 61203, 61241, 61242, 61243}
CJ = ['목수', '대장장이', '갑주제작사', '보석공예가', '가죽공예가', '재봉사', '연금술사', '요리사']
json.dump(dict(v=1, JOBS=[[j[0], NM[j[0]]] + j[1:] for j in JOBS], SK=SK, PV=PV, PVC=PVC, CS=CS, EM=EM, CJ=CJ), open(os.path.join(OUT, 'base.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
# 레시피
L = rows('RecipeLevelTable'); IT = rows('Item'); H = rd('Item')[1]; nm, ic, ac = H.index('Name'), H.index('Icon'), H.index('AlwaysCollectable')
WORK = {700, 701, *range(702, 710), *range(711, 720), *range(721, 740), *range(741, 750), *range(751, 770), *range(771, 800)}  # 임무용(우주 탐사) 난이도 칸
tot = 0
for t in range(8):
    R, used = [], {}
    for r in rows('Recipe').values():
        if r[2] != str(t) or r[5] not in IT or not IT[r[5]][nm] or r[3] not in L: continue
        lv = int(r[3])
        if lv in WORK and int(r[0]) > 1000 and int(L[r[3]][1]) == 100 and lv > 700: continue
        it = IT[r[5]]; q = r[38] == 'True' or int(r[30]) > 0 or it[ac] == 'True'
        x = [int(r[0]), it[nm], int(it[ic]), lv, int(r[27]), int(r[28]), int(r[29]), (0 if q else 1) | (2 if r[43] == 'True' else 0)]
        if int(r[31]) or int(r[32]): x += [int(r[31]), int(r[32])]
        R.append(x); l = L[r[3]]; used[lv] = [int(l[i]) for i in (1, 2, 4, 5, 6, 7, 8, 9, 10)]
    R.sort(key=lambda x: (-used[x[3]][0], -x[3], -x[0])); tot += len(R)
    p = os.path.join(OUT, f'r-{t}.json'); json.dump(dict(v=1, L=used, R=R), open(p, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print(CJ[t], len(R), os.path.getsize(p) // 1024, 'KB')
print('레시피', tot)
from PIL import Image
def get(n):
    o = os.path.join(IMG, f'{n}.webp')
    if os.path.exists(o): return
    p = os.path.join(ICD, f'{n}.png')
    if not os.path.exists(p):
        s = f'{n:06d}'; u = f'https://v2.xivapi.com/api/asset?path=ui/icon/{s[:3]}000/{s}_hr1.tex&format=png'
        for v in (u, u.replace('_hr1', '')):
            try: open(p, 'wb').write(urllib.request.urlopen(urllib.request.Request(v, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read()); break
            except Exception as e: err = e
        else: print('그림 못 받음', n, err); return
    im = Image.open(p).convert('RGBA'); im = im.resize((64, round(64 * im.height / im.width)), Image.LANCZOS); im.save(o, 'WEBP', quality=84)
with ThreadPoolExecutor(6) as ex: list(ex.map(get, sorted(icons)))
print('그림', len(icons), sum(os.path.getsize(os.path.join(IMG, f)) for f in os.listdir(IMG)) // 1024, 'KB')
