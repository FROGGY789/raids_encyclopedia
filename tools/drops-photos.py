#!/usr/bin/env python3
"""드랍템 착용 사진 받기 → assets/drops/*.webp (280px) · tools/data/drops/photos.json (내부 도구 · 화면에는 출처 이름을 쓰지 않음)

  python3 -I tools/drops-photos.py <한섭 CSV 폴더> <받을 폴더> [--q 78]
    (먼저 tools/drops-build.py build 를 한 번 돌려 tools/data/drops/looks.json 을 만들고, 받은 뒤 다시 한 번 돌린다)

  - 템 번호로 사진 이름을 찾는다(pics.json 에 모아 둠 · 없는 것만 물어봄). 이름으로 짐작하지 않는다.
  - 겉모습(게임 데이터 모델 번호 · 부위)이 같은 템은 사진 한 장을 같이 쓴다.
  - 방어구 한 벌 사진: 게임 데이터의 의상 세트(MirageStoreSetItem)에 다섯 부위(또는 모델이 같은 옷)가 모두 든 의상만. 없으면 몸통 사진.
  - 한 번에 하나씩 쉬어 가며 받고, 끊기면 다시 돌리면 이어 받는다.
"""
import csv, json, os, sys, time, collections, hashlib, io, urllib.parse, urllib.request
from PIL import Image

csv.field_size_limit(10 ** 9)
KO, W = sys.argv[1:3]; Q = int(sys.argv[sys.argv.index('--q') + 1]) if '--q' in sys.argv else 78
HERE = os.path.dirname(os.path.abspath(__file__)); TD = os.path.join(HERE, 'data', 'drops'); OUT = os.path.join(HERE, '..', 'assets', 'drops')
API = 'https://ffxiv.consolegameswiki.com/mediawiki/api.php'
os.makedirs(W, exist_ok=True); os.makedirs(OUT, exist_ok=True)
jload = lambda p: json.load(open(p, encoding='utf8'))
dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))


def get(u, data=None):
    for t in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u, data=data, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
        except Exception as e:
            if getattr(e, 'code', 0) == 404 or t == 3: raise
            time.sleep(4 * (t + 1))


def api(**p):
    time.sleep(.3); return json.loads(get(API, urllib.parse.urlencode({**p, 'format': 'json'}).encode()))


def ask(q):
    rs = api(action='ask', query=q).get('query', {}).get('results', {})
    return [{k: [(y['fulltext'] if isinstance(y, dict) else y) for y in v] for k, v in x['printouts'].items()} for x in (rs.values() if isinstance(rs, dict) else [])]


L = jload(os.path.join(TD, 'looks.json')); PF = os.path.join(TD, 'pics.json'); P = jload(PF)
# ---------- 사진 이름 (번호 범위로 물어봄) ----------
SEEN = os.path.join(W, 'asked.json'); asked = set(jload(SEEN)) if os.path.exists(SEEN) else set()
miss = sorted(i for g in L['look'] for i in g if str(i) not in P and i not in asked)
k = 0
while k < len(miss):
    a = miss[k]; j = k
    while j + 1 < len(miss) and miss[j + 1] - a < 300: j += 1
    for x in ask(f'[[Has internal ID::≥{a}]][[Has internal ID::≤{miss[j]}]][[Has context::Item]]|?Has internal ID|?Has female appearance|?Has male appearance|?Has appearance|limit=500'):
        f = (x['Has female appearance'] or x['Has male appearance'] or x['Has appearance'] or [None])[0]
        for i in x['Has internal ID']:
            if f and str(i) not in P: P[str(i)] = f
    asked |= set(miss[k:j + 1]); k = j + 1
open(SEEN, 'w').write(json.dumps(sorted(asked)))
# ---------- 한 벌 ----------
SF = os.path.join(W, 'outfit.json')
if not os.path.exists(SF):
    o = {}
    for off in range(0, 5000, 500):
        R = ask(f'[[Has context::Outfit]][[Has female appearance::+]]|?Has female appearance|?Has internal ID|limit=500|offset={off}')
        for x in R:
            for i in x['Has internal ID']: o[str(i)] = x['Has female appearance'][0]
        if len(R) < 500: break
    open(SF, 'w', encoding='utf8').write(dump(o))
outfit = jload(SF)


def rows(n):
    with open(f'{KO}/{n}.csv', encoding='utf-8-sig', newline='') as f: r = list(csv.reader(f))
    return {x: i for i, x in enumerate(r[1]) if x}, r[3:]


H, R = rows('Item'); MOD = {int(r[0]): (r[H['EquipSlotCategory']], r[H['Model{Main}']]) for r in R}
H, R = rows('MirageStoreSetItem'); SETS = [(r[0], {MOD.get(int(x)) for x in r[1:] if x not in ('', '0', '1')}, {int(x) for x in r[1:] if x not in ('', '0', '1')}) for r in R if r[0] in outfit]
sets = {}
for pc in L['set']:
    p = {i for i in pc if i}; m = {MOD[i] for i in p}
    c = next((k for k, _, ids in SETS if p <= ids), None) or next((k for k, ms, _ in SETS if m <= ms), None)
    if c: sets[str(pc[1])] = outfit[c]
open(PF, 'w', encoding='utf8').write(dump(dict(sorted(P.items(), key=lambda x: int(x[0])))))
# ---------- 받을 사진 고르기: 겉모습 한 묶음에 한 장 ----------
want = collections.OrderedDict(); ofl = {}
for g in L['look']:
    if all(os.path.exists(os.path.join(HERE, '../assets/ult/%d.webp' % i)) for i in g): continue  # 절 무기는 퀘스트 도감 그림을 같이 씀
    c = [P[str(i)] for i in g if str(i) in P]
    if c: ofl[g[0]] = c; want.setdefault(c[0], []).append(g)
print('겉모습', len(L['look']), '사진 이름 있음', len(ofl), '한 벌 사진', len(sets), '/', len(L['set']), flush=True)
T = sorted(set(want) | set(sets.values())); UF = os.path.join(W, 'urls.json'); url = jload(UF) if os.path.exists(UF) else {}
todo = [t for t in T if t not in url]
for k in range(0, len(todo), 40):
    d = api(action='query', titles='|'.join(todo[k:k + 40]), prop='imageinfo', iiprop='url|size', iiurlwidth=300)['query']
    al = {x['to']: x['from'] for x in d.get('normalized', [])}
    for p in d['pages'].values():
        ii = (p.get('imageinfo') or [{}])[0]; url[al.get(p['title'], p['title'])] = ii.get('thumburl') or ii.get('url') or ''
open(UF, 'w', encoding='utf8').write(dump(url))
t0 = time.time(); bad = []
for n, t in enumerate(T):
    raw = os.path.join(W, hashlib.md5(t.encode()).hexdigest()[:16])
    if os.path.exists(raw) and os.path.getsize(raw) > 500: continue
    if not url.get(t): bad.append(t); continue
    try: b = get(url[t]); Image.open(io.BytesIO(b)).load(); open(raw, 'wb').write(b)
    except Exception as e: bad.append(t); print('실패', t, e, flush=True)
    time.sleep(.2)
    if n % 200 == 0: print(n, len(T), round(time.time() - t0), '초', flush=True)
# ---------- 280px webp ----------
for f in os.listdir(OUT): os.remove(os.path.join(OUT, f))
pho, same, size = {'it': {}, 'set': {}}, {}, 0


def put(t, name):
    """그림 내용이 같으면 앞의 파일을 같이 씀 → 파일 이름 (확장자 없이)"""
    global size
    raw = os.path.join(W, hashlib.md5(t.encode()).hexdigest()[:16])
    if not os.path.exists(raw): return 0
    b = open(raw, 'rb').read(); h = hashlib.md5(b).hexdigest()
    if h not in same:
        im = Image.open(io.BytesIO(b)).convert('RGB'); im.thumbnail((280, 420)); p = os.path.join(OUT, f'{name}.webp'); im.save(p, 'WEBP', quality=Q, method=6)
        same[h] = name; size += os.path.getsize(p)
    return same[h]


for t, G in want.items():
    n = put(t, G[0][0])
    if n:
        for g in G:
            for i in g: pho['it'][str(i)] = n
for b, t in sorted(sets.items()):
    n = put(t, f's{b}')
    if n: pho['set'][b] = n
open(os.path.join(TD, 'photos.json'), 'w', encoding='utf8').write(dump(pho))
print(f"장비 {len(pho['it'])}종 · 한 벌 {len(pho['set'])} · 파일 {len(same)} · {size / 1048576:.1f}MB · 못 받음 {len(bad)} {bad[:20]}", flush=True)
