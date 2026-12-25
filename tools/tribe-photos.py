#!/usr/bin/env python3
"""우호부족 생김새 · 상점 룩템 사진 받기 (내부 도구 · 화면에는 출처 이름을 쓰지 않음)

  python3 -I tools/tribe-photos.py <받을 빈 폴더> [tribe|look|art]

  tools/data/tribe/pics.json (사람이 눈으로 보고 고른 표)
    tribe {부족 id: [사진 이름, 자르기 [왼 · 위 · 오른 · 아래 비율] | null, 긴 쪽 px]}   → assets/tribe/<id>.webp (45KB 이하)
    look  {템 번호: [사진 이름 | 'game' = 게임 도감 그림, 자르기, 긴 쪽 px]}              → assets/tribe/look/<템 번호>.webp
    it    {템 번호: 사진 번호}  겉모습(부위 · 모델)이 같은 템은 한 장을 같이 씀
    cut   [부족 id]  바탕이 있는 사진을 손으로 오려 넣은 부족 (키타리 · 오미크론) → 이 도구가 덮어쓰지 않음
    art   [템 번호]  목록 칸에 쓰는 바탕 없는 도감 그림 (탈것 전부 · 사진이 작거나 넓은 꼬마 친구) → assets/tribe/look/a<템 번호>.webp
  받은 파일은 믿지 않는 자료: 그림으로 열리는 것만 다시 저장한다. 받기 실패는 끝에 적고 파일을 만들지 않는다.
"""
import hashlib, io, json, os, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw

W = sys.argv[1]; MODE = sys.argv[2] if len(sys.argv) > 2 else ''
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = os.path.join(ROOT, 'assets', 'tribe')
API = 'https://ffxiv.consolegameswiki.com/mediawiki/api.php'
P = json.load(open(os.path.join(ROOT, 'tools/data/tribe/pics.json'), encoding='utf8'))
os.makedirs(W, exist_ok=True); os.makedirs(os.path.join(OUT, 'look'), exist_ok=True)


def get(u, data=None):
    for t in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u, data=data, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
        except Exception as e:
            if getattr(e, 'code', 0) == 404 or t == 3: raise
            time.sleep(3 * (t + 1))


jobs = [('tribe', k, *v) for k, v in P['tribe'].items() if MODE not in ('look', 'art') and k not in P['cut']] + [('look', k, *v) for k, v in P['look'].items() if MODE not in ('tribe', 'art')] + [('art', str(k), 'game', None, 320) for k in P['art'] if MODE != 'tribe']
names = sorted({j[2] for j in jobs if j[2] != 'game'}); url = {}
for k in range(0, len(names), 40):
    q = {'action': 'query', 'titles': '|'.join('File:' + n for n in names[k:k + 40]), 'prop': 'imageinfo', 'iiprop': 'url|size', 'iiurlwidth': 1100, 'format': 'json'}
    d = json.loads(get(API, urllib.parse.urlencode(q).encode()))['query']; nm = {x['to']: x['from'] for x in d.get('normalized', [])}
    for p in d['pages'].values():
        ii = (p.get('imageinfo') or [{}])[0]; url[nm.get(p['title'], p['title'])[5:]] = ii.get('thumburl') if ii.get('width', 0) > 1100 else ii.get('url')
    time.sleep(.3)
pet = {x[4][0]: x[2] + 64000 for f in ('minion', 'mount') for x in json.load(open(os.path.join(ROOT, f'data/coll/{f}.json'), encoding='utf8'))['E'] if x[4]}


def fetch(j):
    if j[2] == 'game': n = pet[int(j[1])]; u = f'https://v2.xivapi.com/api/asset?path=ui/icon/{n // 1000 * 1000:06d}/{n:06d}_hr1.tex&format=png'
    else: u = url.get(j[2])
    if not u: return None
    p = os.path.join(W, hashlib.md5(u.encode()).hexdigest()[:16])
    if not os.path.exists(p):
        b = get(u); Image.open(io.BytesIO(b)).load(); open(p, 'wb').write(b); time.sleep(.2)
    return p


def safe(j):
    try: return fetch(j)
    except Exception as e: print('실패', j[:3], e, flush=True)


def clean(im, name):
    """바탕이 빈 그림: 흰 바탕 지우기 · 아래쪽 작은 글씨 줄 떼기 · 빈 가장자리 자르기"""
    im = im.convert('RGBA'); A = np.array(im); H, Wd = A.shape[:2]
    if (A[..., 3] == 255).all():  # 흰 바탕 그림
        m = im.convert('RGB')
        for p in ((0, 0), (Wd - 1, 0), (0, H - 1), (Wd - 1, H - 1)): ImageDraw.floodfill(m, p, (255, 0, 255), thresh=14)
        A[(np.array(m) == [255, 0, 255]).all(-1), 3] = 0; A[int(H * .93):, :, 3] = 0
    if name in TEXT_BESIDE:  # 글씨 줄이 발 옆에 붙은 그림: 오른쪽 아래 구석에서 시작 줄을 찾음
        r = np.where((A[..., 3] > 24)[int(H * .9):, int(Wd * .72):].any(1))[0]
        if len(r): A[int(H * .9) + r[0] - 1:, :, 3] = 0
    rows = (A[..., 3] > 24).any(1); y = H - 1
    while y > 0 and not rows[y]: y -= 1
    e = y
    while y > 0 and rows[y]: y -= 1
    if e - y < H * .035: A[y + 1:, :, 3] = 0
    return Image.fromarray(A).crop(Image.fromarray(np.where(A[..., 3] > 24, 255, 0).astype('uint8')).getbbox())


TEXT_BESIDE = {'Dwarf concept art1.png'}
with ThreadPoolExecutor(3) as ex: got = list(ex.map(safe, jobs))
bad, size = [], 0
for (kind, k, name, crop, side), p in zip(jobs, got):
    if not p: bad.append((k, name)); continue
    im = Image.open(p); w, h = im.size
    if kind == 'tribe' and not crop and name != 'Vath Storyteller.jpg': im = clean(im, name)
    elif im.mode in ('RGBA', 'LA', 'P') and im.convert('RGBA').getchannel('A').getextrema()[0] < 250: im = im.convert('RGBA'); im = im.crop(im.getchannel('A').getbbox())
    else: im = im.convert('RGB')
    if crop: im = im.crop((int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h)))
    b = None
    for s in (side, side - 40, side - 80, side - 120):
        im.thumbnail((s, s), Image.LANCZOS)
        for q in range(84, 70, -4):
            f = io.BytesIO(); im.save(f, 'WEBP', quality=q, method=6, alpha_quality=80)
            if f.tell() <= 45 * 1024: b = f.getvalue(); break
        if b: break
    open(os.path.join(OUT, *([] if kind == 'tribe' else ['look']), f"{'a' if kind == 'art' else ''}{k}.webp"), 'wb').write(b); size += len(b)
print(f'사진 {len(jobs) - len(bad)} / {len(jobs)} · {size / 1048576:.1f}MB · 못 받음 {bad}')
