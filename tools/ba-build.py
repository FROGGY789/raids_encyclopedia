#!/usr/bin/env python3
"""발데시온 무기고 보상 자료 · 사진 → data/drops/ba.json · assets/drops/<번호>.webp · assets/ba/*.webp (field-ba.js 가 씀)
  python3 -I tools/ba-build.py <한섭 CSV 폴더> <한섭 SpecialShop.csv> <받을 폴더>
  - 이름 · 아이콘 · 부위 · 레벨 · 염색 칸 · 바꾸는 개수는 게임 데이터 번호 그대로. 상자 내용은 tools/data/ba-loot.json.
"""
import csv, io, json, os, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
csv.field_size_limit(10 ** 9)
KO, SS, W = sys.argv[1:4]; H = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); os.makedirs(W, exist_ok=True)
API = 'https://ffxiv.consolegameswiki.com/mediawiki/api.php'
get = lambda u, d=None: urllib.request.urlopen(urllib.request.Request(u, data=d, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
api = lambda **p: json.loads(get(API, urllib.parse.urlencode({**p, 'format': 'json'}).encode()))
def sheet(p):
    R = list(csv.reader(open(p, encoding='utf-8-sig', newline=''))); h = next(r for r in R[:4] if 'Name' in r); return h, {int(r[0]): r for r in R if r and r[0].isdigit()}
h, I = sheet(f'{KO}/Item.csv'); c = h.index
SLOT = {1: 1, 13: 1, 14: 1, 3: 2, 4: 3, 5: 4, 7: 5, 8: 6}  # 게임 부위 → 화면 부위
JOB = {'수호자': '탱커', '학살자': '용기사 · 리퍼', '타격대': '몽크 · 사무라이', '정찰대': '닌자 · 바이퍼', '유격대': '원거리 물리', '마술사': '원거리 마법', '치유사': '힐러'}
sh, S = sheet(SS)
def shop(i):
    r = S[i]; o = []
    for k in range(60):
        try: it = int(r[sh.index(f'Item{{Receive}}[{k}][0]')])
        except ValueError: break
        if it: o.append((it, [(int(r[sh.index(f'Item{{Cost}}[{k}][{j}]')]), int(r[sh.index(f'Count{{Cost}}[{k}][{j}]')])) for j in range(3) if f'Item{{Cost}}[{k}][{j}]' in sh and int(r[sh.index(f'Item{{Cost}}[{k}][{j}]')])]))
    return o
D = json.load(open(f'{H}/tools/data/ba-loot.json', encoding='utf8')); L = D['ba']['loot']['chests']
NM = ['아르트 · 오와인', '라이딘', '복도 · 속성 방', '절대미덕', '프로토 오즈마']; box = []
for n, b in zip(NM, L): box.append({'n': n, 'k': 'c' if n == NM[2] else 'b', 'it': [x['id'] for x in b['items']], 'q': {str(x['id']): x['qty'] for x in b['items'] if x.get('qty')}})
box.append({'n': '첫 완료', 'k': 'r', 'it': [24626]})
OS, E2 = shop(1769936), shop(1769935); P = ['어쩐지 낯익은 남자', '쿠가네', 7.8, 14.2, 0]
grp = lambda s, i: [{'c': [[i, n]], 'it': [a for a, q in s if (i, n) in q]} for n in sorted({m for a, q in s for j, m in q if j == i})]
ex = [{'s': i, 'k': 'x', 'g': grp(OS, i), 'p': P} for i in (24815, 24816)]
ex.append({'s': 24808, 'k': 'x', 'g': [{**g, 'up': 1} for g in grp(E2, 24808)], 'p': ['조사대 장인', '히다토스', 20.5, 13.3, 0]})
ids = sorted({i for b in box for i in b['it']} | {i for e in ex for g in e['g'] for i in g['it']} | {24815, 24816, 24808})
# 사진: 번호로 물어봄
PF = f'{W}/pics.json'; pics = json.load(open(PF)) if os.path.exists(PF) else {}
want = [i for i in ids if SLOT.get(int(I[i][c('EquipSlotCategory')])) and str(i) not in pics]
def ask(a, b):
    r = api(action='ask', query=f'[[Has internal ID::≥{a}]][[Has internal ID::≤{b}]][[Has context::Item]]|?Has internal ID|?Has female appearance|?Has male appearance|?Has appearance|limit=300').get('query', {}).get('results', {})
    for x in (r.values() if isinstance(r, dict) else []):
        x = x['printouts']; f = (x['Has female appearance'] or x['Has male appearance'] or x['Has appearance'] or [None])[0]
        for i in x['Has internal ID']:
            if f: pics[str(i)] = f['fulltext'] if isinstance(f, dict) else f
if want:
    for a, b in ((24750, 24870), (24990, 25000)): ask(a, b)
    json.dump(pics, open(PF, 'w'))
def url(files):
    o = {}
    for k in range(0, len(files), 40):
        for p in api(action='query', titles='|'.join(files[k:k + 40]), prop='imageinfo', iiprop='url')['query']['pages'].values():
            if p.get('imageinfo'): o[p['title'].replace('_', ' ')] = p['imageinfo'][0]['url']
    return o
F = {i: pics[str(i)] if pics[str(i)].startswith('File:') else 'File:' + pics[str(i)] for i in ids if str(i) in pics}
U = url(sorted(set(F.values()))) if F else {}
def dl(i):
    o = f'{H}/assets/drops/{i}.webp'
    if os.path.exists(o): return i
    u = U.get(F[i].replace('_', ' '))
    if not u: return None
    im = Image.open(io.BytesIO(get(u))).convert('RGB'); im.thumbnail((280, 900), Image.LANCZOS); im.save(o, 'WEBP', quality=78, method=6); return i
have = {i for i in ThreadPoolExecutor(5).map(dl, F) if i}
def rec(i):
    r = I[i]; s = SLOT.get(int(r[c('EquipSlotCategory')]), 0); n = r[c('Name')]
    j = next((v for k, v in JOB.items() if k in n), '')
    if i == 24997: j = '나이트'
    if i == 24996: j = '암흑기사'
    return [n, int(r[c('Icon')]), s, int(r[c('Level{Item}')]), int(r[c('DyeCount')]), i if i in have else 0, j]
json.dump({'v': 1, 'it': {str(i): rec(i) for i in ids}, 'box': box, 'ex': ex}, open(f'{H}/data/drops/ba.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('템', len(ids), '사진', len(have), '없는 사진', [I[i][c('Name')] for i in ids if SLOT.get(int(I[i][c('EquipSlotCategory')])) and i not in have], [(e['s'], [(g['c'], len(g['it'])) for g in e['g']]) for e in ex])
