#!/usr/bin/env python3
"""패션체크 장비 보충 표 → tools/data/fc-items-extra.json  (fc-items-build.py 가 읽음)

  1) python3 -I tools/fc-items-build.py <한섭 CSV> <공개 자료> --dry --left > <남은 템.txt>
  2) python3 -I tools/fc-items-extra.py <남은 템.txt> <영문 Item.csv> <공개 자료 폴더> <위키 받아 둘 빈 폴더>
  3) python3 -I tools/fc-items-build.py <한섭 CSV> <공개 자료>

  게임 시트와 공개 드랍 표에 없는 템만 영문 위키 문서에서 찾는다 (지어내지 않음):
    - 문서의 id-gt 칸(아이템 번호)이 그 템 번호와 같은 문서만 쓴다. 이름만 같은 문서는 버린다.
    - 「Acquisition」 칸의 임무(Duties)는 영문 임무 이름이 공개 자료(instances)의 임무 이름과 글자 그대로 같을 때만 임무 번호로 바꾼다.
    - 그 밖에는 종류만 적는다: s 유료 상점 · vet 이용 기간 보상 · nov 초보자의 집 · unrel 아직 안 풀림 · ce 소장판 · pre 예약 구매
      raf 친구 초대 · con 대회 상품 · cact 점보 선인장 복권 · mtt 모그모그★컬렉션 · gone 이제 못 얻음 · old 구 버전(1.0) 장비(영문 이름이 Dated 로 시작)
    - 영문 Item.csv 에 이름이 빈 번호(글로벌 게임에서 쓰이지 않는 칸)는 none 에 모은다.
    - 게임 시트에 여는 NPC 가 없는 교환 상점(대화 스크립트 안에서 여는 곳) · 자리가 없는 NPC 는, 그 상점 템 문서의 파는 NPC 표에서
      값(개수)이 맞는 줄이 NPC 하나로 모일 때만 shops · npos 에 [NPC 번호들, 지역 번호들, X, Y] 로 적는다 (영문 이름 → 공개 자료의 번호).
  영문 Item.csv: https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/Item.csv
  받은 문서는 믿지 않는 자료로 읽는다 (글자만 본다).
"""
import csv, sys, json, os, re, time, urllib.request, urllib.parse

csv.field_size_limit(10 ** 9)
LEFT, ENCSV, PUB, WK = sys.argv[1:5]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data', 'fc-items-extra.json')
LJ = json.loads([l for l in open(LEFT, encoding='utf8') if l.startswith('{"')][0]); left = LJ['left']
ids = sorted(i for L in left.values() for i in L)
with open(ENCSV, encoding='utf-8-sig', newline='') as f:
    r = csv.reader(f); h = next(r); ni = h.index('Name'); EN = {int(x[0]): x[ni] for x in r if x and x[0].isdigit()}
INST = {}
for k, v in json.load(open(f'{PUB}/instances.json', encoding='utf8')).items():
    if v.get('en'): INST.setdefault(v['en'].lower(), int(k))
old = json.load(open(OUT, encoding='utf8')) if os.path.exists(OUT) else {}
for k in ('i', 'shops', 'npos'): old.setdefault(k, {})
cache = os.path.join(WK, 'pages.json'); pg = json.load(open(cache, encoding='utf8')) if os.path.exists(cache) else {}


def get(titles):
    u = 'https://ffxiv.consolegameswiki.com/mediawiki/api.php?' + urllib.parse.urlencode({'action': 'query', 'prop': 'revisions', 'rvprop': 'content', 'rvslots': 'main', 'format': 'json', 'redirects': '1', 'titles': '|'.join(titles)})
    return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=90))


none = sorted(set(old.get('none', [])) | {i for i in ids if not EN.get(i)})
todo = [i for i in ids if EN.get(i) and str(i) not in pg]
for k in range(0, len(todo), 40):
    b = todo[k:k + 40]
    try: d = get(sorted({EN[i] for i in b}))
    except Exception as e: print('못 받음', e); time.sleep(5); continue
    for p in d.get('query', {}).get('pages', {}).values():
        t = (p.get('revisions') or [{}])[0].get('slots', {}).get('main', {}).get('*', '')
        m = re.search(r'\|\s*id-gt\s*=\s*(\d+)', t)
        if m and int(m.group(1)) in b: pg[m.group(1)] = t
    for i in b: pg.setdefault(str(i), '')
    json.dump(pg, open(cache, 'w', encoding='utf8')); time.sleep(1.2)

# ---------- 파는 NPC 표 (문서를 그린 HTML 의 「Vendor | Location / Coordinates | Section | Cost」 표) ----------
import html
from html.parser import HTMLParser
NPCS = json.load(open(f'{PUB}/npcs.json', encoding='utf8')); NPCEN = {}
for k, v in NPCS.items():
    if v.get('en'): NPCEN.setdefault(v['en'].lower(), []).append(int(k))
PLEN = {}
for k, v in json.load(open(f'{PUB}/places.json', encoding='utf8')).items():
    if v.get('en'): PLEN.setdefault(v['en'].lower(), []).append(int(k))


class Tab(HTMLParser):
    def __init__(s): super().__init__(); s.rows = []; s.cell = None; s.row = None
    def handle_starttag(s, t, a):
        if t == 'tr': s.row = []
        elif t in ('td', 'th') and s.row is not None: s.cell = ''
    def handle_endtag(s, t):
        if t in ('td', 'th') and s.cell is not None and s.row is not None: s.row.append(re.sub(r'\s+', ' ', s.cell).strip()); s.cell = None
        elif t == 'tr' and s.row is not None: s.rows.append(s.row); s.row = None
    def handle_data(s, d):
        if s.cell is not None: s.cell += d


def vendors(i):
    """그 템 문서의 파는 NPC 줄들: [(NPC 영문, 지역 영문, x, y, 값 글자)] — 아이템 번호가 맞는 문서만"""
    key = 'v' + str(i)
    if key not in pg:
        if not pg.get(str(i)) and str(i) not in pg:
            try: d = get([EN[i]])
            except Exception: return []
            for p in d.get('query', {}).get('pages', {}).values():
                t = (p.get('revisions') or [{}])[0].get('slots', {}).get('main', {}).get('*', '')
                m = re.search(r'\|\s*id-gt\s*=\s*(\d+)', t)
                if m and int(m.group(1)) == i: pg[str(i)] = t
            pg.setdefault(str(i), ''); time.sleep(1.2)
        if not pg.get(str(i)): pg[key] = ''
        else:
            u = 'https://ffxiv.consolegameswiki.com/mediawiki/api.php?' + urllib.parse.urlencode({'action': 'parse', 'page': EN[i], 'prop': 'text', 'format': 'json'})
            try: pg[key] = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=90))['parse']['text']['*']
            except Exception as e: print('못 받음', i, e); return []
            time.sleep(1.2)
        json.dump(pg, open(cache, 'w', encoding='utf8'))
    t = Tab(); t.feed(pg[key]); out = []
    for r in t.rows:
        if len(r) < 4: continue
        m = re.match(r'(.*?)\s*\(\s*([\d.]+)\s*,\s*([\d.]+)\s*\)$', r[1])
        if m: out.append((r[0].lower(), m.group(1).strip().lower(), float(m.group(2)), float(m.group(3)), r[3]))
    return out


def place(rows, cnt, want=None):
    """값(개수)이 맞는 줄이 NPC 하나로 모이면 [NPC 번호들, 지역 번호들, x, y]"""
    rows = [r for r in rows if (want is None or r[0] == want) and (not cnt or re.search(r'(?<![\d,])' + f'{cnt:,}'.replace(',', ',?') + r'(?![\d,])', r[4]))]
    if len({r[0] for r in rows}) != 1: return None
    r = rows[0]
    # 지역 이름은 「큰 지역, 작은 지역」 꼴도 있어 끝 조각부터 맞춰 본다
    zs = next((PLEN[z.strip()] for z in [r[1]] + r[1].split(',')[::-1] if z.strip() in PLEN), [])
    return [NPCEN.get(r[0], []), zs, r[2], r[3]] if NPCEN.get(r[0]) else None


shops = dict(old['shops']); npos = dict(old['npos']); gone = []
for sid, cands in LJ.get('shops', {}).items():
    if sid in shops: continue
    for it, cnt in [c for c in cands if EN.get(c[0])][:4]:
        v = place(vendors(it), cnt)
        if v: shops[sid] = v; break
    else: gone += [c[0] for c in cands]  # 여는 곳을 못 찾은 상점의 템 → 아래에서 「이제 못 얻음」 글이 있는지 본다
for n, cands in LJ.get('npos', {}).items():
    if n in npos: continue
    for it, cnt in [c for c in cands if EN.get(c[0])][:4]:
        v = place(vendors(it), cnt, (NPCS.get(n) or {}).get('en', '').lower())
        if v and v[1]: npos[n] = v; break
ids = sorted(set(ids) | set(gone))
todo = [i for i in ids if EN.get(i) and str(i) not in pg]
for k in range(0, len(todo), 40):
    b = todo[k:k + 40]
    try: d = get(sorted({EN[i] for i in b}))
    except Exception as e: print('못 받음', e); time.sleep(5); continue
    for p in d.get('query', {}).get('pages', {}).values():
        t = (p.get('revisions') or [{}])[0].get('slots', {}).get('main', {}).get('*', '')
        m = re.search(r'\|\s*id-gt\s*=\s*(\d+)', t)
        if m and int(m.group(1)) in b: pg[m.group(1)] = t
    for i in b: pg.setdefault(str(i), '')
    json.dump(pg, open(cache, 'w', encoding='utf8')); time.sleep(1.2)
print('여는 NPC 를 찾은 상점', len(shops), '/', len(LJ.get('shops', {})), '· 자리를 찾은 NPC', len(npos), '/', len(LJ.get('npos', {})))

OTHER = [('no longer obtainable', 'gone'), ('has not been made available', 'unrel'), ('Veteran Rewards', 'vet'), ('Hall of the Novice', 'nov'), ("Collector's Edition", 'ce'), ('Pre-order', 'pre'),
         ('Recruit a Friend', 'raf'), ('Jumbo Cactpot', 'cact'), ('Moogle Treasure Trove', 'mtt'), ('Contest', 'con'), ('Community Events', 'con')]
res = dict(old.get('i', {})); n = {}
for i in ids:
    t = pg.get(str(i), '')
    m = re.search(r'==\s*Acquisition\s*==(.*?)(?=\n==[^=]|\Z)', t, re.S)
    a = m.group(1) if m else ''
    e = {}
    dm = re.search(r'===\s*Duties\s*===(.*?)(?=\n===|\Z)', a, re.S)
    if dm:
        ds = [INST[x.strip().lower()] for x in re.findall(r'\{\{i\|([^}|]+)', dm.group(1)) + re.findall(r'\[\[([^\]|]+)', dm.group(1)) if x.strip().lower() in INST]
        if ds: e['d'] = sorted(set(ds))
    if 'onlinestore' in a.lower() or 'Is online store item=true' in a: e['s'] = 1
    for key, code in OTHER:
        if key in a and 'o' not in e and 'd' not in e: e['o'] = code
    if not e and EN.get(i, '').startswith('Dated '): e['o'] = 'old'  # 구 버전(1.0) 장비 — 영문 공식 이름이 Dated 로 시작하고 어느 표에도 얻는 곳이 없음
    if e: res[str(i)] = e
    for k in e: n[k + (':' + e[k] if k == 'o' else '')] = n.get(k + (':' + e[k] if k == 'o' else ''), 0) + 1
json.dump({'i': {k: res[k] for k in sorted(res, key=int)}, 'none': none, 'shops': shops, 'npos': npos}, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(f'남은 템 {len(ids)} · 영문 이름 없음 {sum(1 for i in ids if not EN.get(i))} · 위키 문서 {sum(1 for i in ids if pg.get(str(i)))} · 채움 {sum(1 for i in ids if str(i) in res)}', n)
