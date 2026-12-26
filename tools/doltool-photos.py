#!/usr/bin/env python3
"""채집 제작 전설도구 착용 모습 사진 → assets/tool/<번호>.webp (폭 280) · 크기 표 → data/quest/tool.json 의 lk

  python3 -I tools/doltool-photos.py <받을 폴더> [사진 원본 주소의 api]
  · 도구마다 영문 아이템 이름(Item 표, 번호로 찾음)과 똑같은 파일 이름의 사진만 받는다. 비슷한 이름은 쓰지 않는다.
  · 겉모습 번호(Item 표 ModelMain)가 같은 도구는 사진 한 장을 같이 쓴다 → lk[번호] = [폭, 높이, 사진 번호]
  · 사진이 없는 도구는 lk 에 안 넣는다 (화면은 아이콘을 보여 줌)
  · 먼저 tools/doltool-build.py 로 tool.json 을 만들어 두어야 한다 (<받을 폴더>/en/Item.csv 를 같이 씀)
"""
import csv, json, os, subprocess, sys, time
from PIL import Image
csv.field_size_limit(10 ** 9)
if len(sys.argv) < 2: sys.exit(__doc__)
DL = sys.argv[1]; API = sys.argv[2] if len(sys.argv) > 2 else 'https://ffxiv.consolegameswiki.com/mediawiki/api.php'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = os.path.join(ROOT, 'assets/tool'); JS = os.path.join(ROOT, 'data/quest/tool.json'); RAW = os.path.join(DL, 'photo')
os.makedirs(OUT, exist_ok=True); os.makedirs(RAW, exist_ok=True)
D = json.load(open(JS, encoding='utf-8')); ids = [w['id'] for s in D['series'] for st in s['stages'] for w in st['weapons'].values()]; want = set(map(str, ids))
name, model, h = {}, {}, None
for r in csv.reader(open(os.path.join(DL, 'en/Item.csv'), encoding='utf-8-sig', newline='')):
    if h is None: h = r
    elif r[0] in want: name[int(r[0])] = r[h.index('Name')]; model[int(r[0])] = r[h.index('ModelMain')]
def curl(*a): return subprocess.check_output(['curl', '-sf', '-A', 'Mozilla/5.0', '--max-time', '60', '--retry', '2', *a])
url = {}
for ext in ('.jpeg', '.jpg', '.png'):
    todo = [i for i in ids if i not in url]
    for a in range(0, len(todo), 40):
        ch = todo[a:a + 40]
        q = json.loads(curl('-X', 'POST', API, '-d', 'action=query', '-d', 'prop=imageinfo', '-d', 'iiprop=url', '-d', 'format=json', '--data-urlencode', 'titles=' + '|'.join(f'File:{name[i]}{ext}' for i in ch)))['query']
        nz = {x['to']: x['from'] for x in q.get('normalized', [])}
        for p in q['pages'].values():
            if 'imageinfo' in p:
                t = nz.get(p['title'], p['title'])[5:-len(ext)]
                for i in ch:
                    if name[i] == t: url[i] = p['imageinfo'][0]['url']
        time.sleep(.3)
G = {}
for i in ids: G.setdefault(model[i], []).append(i)
lk, n, tot = {}, 0, 0
for g in G.values():
    src = next((i for i in g if i in url), None)
    if src is None: continue
    f = os.path.join(OUT, f'{src}.webp'); raw = os.path.join(RAW, str(src))
    if not os.path.exists(f):
        if not os.path.exists(raw): curl('-o', raw, url[src]); time.sleep(.15)
        im = Image.open(raw).convert('RGB'); im = im.resize((280, round(im.height * 280 / im.width)), Image.LANCZOS); im.save(f, 'WEBP', quality=80, method=6)
    w, hh = Image.open(f).size; n += 1; tot += os.path.getsize(f)
    for i in g: lk[str(i)] = [w, hh] if i == src else [w, hh, src]
D['lk'] = lk; json.dump(D, open(JS, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'도구 {len(ids)}개 중 사진 {len(lk)}개 · 파일 {n}장 · {tot / 1048576:.2f}MB · 사진 없는 도구 {[i for i in ids if str(i) not in lk]}')
