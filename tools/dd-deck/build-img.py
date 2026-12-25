#!/usr/bin/env python3
"""딥던전 소개 PPT 그림 만들기 → assets/lec/ddeck/  (보스 · 적 사진은 assets/ddmob 것을 같이 씀)
   python3 -I tools/dd-deck/build-img.py <받아 둘 폴더>   (이미 받은 파일은 다시 받지 않음)
   지도 · 아이콘 = 게임 데이터 번호, 상자 · 석탑 · 함정 사진 = 공개 게임 백과의 게임 화면"""
import sys, os, json, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
RAW = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'lec', 'ddeck')
os.makedirs(RAW, exist_ok=True); os.makedirs(OUT, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0'}
WIKI = 'https://ffxiv.consolegameswiki.com/mediawiki/api.php?'
def rd(u): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
def fetch(name, u):
    fn = os.path.join(RAW, name)
    if not os.path.exists(fn):
        b = rd(u)
        with open(fn, 'wb') as f: f.write(b)
    return fn
MAPS = {'shroud': 'f1f3/00', 'grid': 'f1t1/00', 'ruby': 'e3f1/00', 'mor': 'l1f1/01', 'ilm': 'n4f4/00', 'cry': 'n4t1/00'}
ICONS = [*range(27901, 27926), 27961, 27962, *range(27966, 27976), 20601, 20626, 20646, 20650, 25975, 26535, 30544, 30550, 25988, 25989, 25990, 25992, 26039, 53150, 26286, 26038, 26637, 26636, 30662, 55508, 26683, 26448, 55558, 4072, 4126, 4246, 4327, 36467, 55422, 30661, 30696, 30697]
# 이름: (파일, 가운데 x · y · 폭 — 224px 로 줄였을 때 값), 4:3 으로 자름
C = {'cochma':('Demi-Cochma.png',100,70,130),'lamia':('Eureka Orthos5.png',120,64,165),'merac':('Meracydian Clone.png',100,71,125),
 'cair':('Palace of the Dead (Cairn of Passage).png',112,63,166),'lant':('Heaven-on-high progression1.jpg',98,60,150),'cbd':('Banded Coffer.png',100,115,130),'doga':('Eureka Orthos4.png',112,63,166),'dread':('Eureka Orthos2.png',112,63,166),'cand':('Votive Candelabra.png',115,63,166),'hall':('Heaven-on-high traps and floor effects4.jpg',112,63,166),'hoard':('Accursed Hoard signal.jpg',112,63,166),'hoardpt':('Accursed Hoard PT.png',118,63,166),
 'cg':('Golden Coffer.png',85,95,150),'cs':('Silver Coffer.png',85,95,150),'cb':('Bronze Coffer.png',85,90,150),'hn1':('Heaven-on-high helpful npc1.jpg',97,75,190),'hn2':('Heaven-on-high helpful npc2.jpg',97,75,190),'hn3':('Heaven-on-high helpful npc3.jpg',97,95,190)}
T = {'t-en':'Enfeebling Trap.png','t-im':'Impeding Trap.png','t-mi':'Land Mine.png','t-lu':'Luring Trap.png','t-to':'Toading Trap.png','t-ot':'Otter Trap.png','t-ow':'Owlet Trap.png','t-fa':'Fae Trap.png'}
V = {'ret':('Palace of the Dead (Cairn of Return).png',60,95,100),'hret':('Heaven-on-high resurrection1.jpg',72,78,100)}
F = {'excal':'Excalibur render.png','aet':'Aeturna (boss).jpg'}
def key(n): return 'w_' + ''.join(c if c.isalnum() else '_' for c in n)
names = sorted({*F.values(), *T.values(), *[c[0] for c in C.values()], *[c[0] for c in V.values()]}); url = {}
for i in range(0, len(names), 40):
    if all(os.path.exists(os.path.join(RAW, key(n))) for n in names): break
    j = json.loads(rd(WIKI + urllib.parse.urlencode(dict(action='query', titles='|'.join('File:' + n for n in names[i:i + 40]), prop='imageinfo', iiprop='url', format='json'))))
    for p in j['query']['pages'].values():
        if p.get('imageinfo'): url[p['title'][5:]] = p['imageinfo'][0]['url']
jobs = [(key(n), url.get(n) or url.get(n[0].upper() + n[1:]) or '') for n in names]
jobs += [(f'm_{k}.png', f'https://v2.xivapi.com/api/asset/map/{v}') for k, v in MAPS.items()]
jobs += [(f'i_{n:06d}.png', f'https://v2.xivapi.com/api/asset?format=png&path=ui/icon/{n // 1000 * 1000:06d}/{n:06d}_hr1.tex') for n in ICONS]
def go(j):
    try: return fetch(*j)
    except Exception as e: print('못 받음', j, e)
with ThreadPoolExecutor(6) as ex: list(ex.map(go, jobs))
def op(name): return Image.open(os.path.join(RAW, name))
def save(im, k, q): im.save(os.path.join(OUT, f'{k}.webp'), quality=q, method=6)
for k in MAPS: save(op(f'm_{k}.png').convert('RGB').resize((2048, 2048), Image.LANCZOS), 'map-' + k, 40)
for n in ICONS:
    im = op(f'i_{n:06d}.png').convert('RGBA'); im.thumbnail((112, 112), Image.LANCZOS); save(im, str(n), 80)
for k, n in F.items():
    im = op(key(n)); im = im.convert('RGBA') if k == 'excal' else im.convert('RGB'); im.thumbnail((460, 460), Image.LANCZOS); save(im, 'm-' + k, 72)
def box(im, cx, cy, cw, rt):
    s = max(im.size[0] / 224, im.size[1] / 170); x, y, a, b = cx * s, cy * s, cw * s, cw * s * rt
    x0 = max(0, min(im.size[0] - a, x - a / 2)); y0 = max(0, min(im.size[1] - b, y - b / 2)); return im.crop((int(x0), int(y0), int(min(im.size[0], x0 + a)), int(min(im.size[1], y0 + b))))
for k, (n, x, y, cw) in C.items(): save(box(op(key(n)).convert('RGB'), x, y, cw, .75).resize((400, 300), Image.LANCZOS), 'm-' + k, 70)
for k, (n, x, y, cw) in V.items(): save(box(op(key(n)).convert('RGB'), x, y, cw, 4 / 3).resize((300, 400), Image.LANCZOS), 'm-' + k, 70)
for k, n in T.items(): save(op(key(n)).convert('RGB').resize((170, 170), Image.LANCZOS), 'm-' + k, 72)
fs = sorted(os.listdir(OUT)); print('모두', len(fs), '개', round(sum(os.path.getsize(os.path.join(OUT, f)) for f in fs) / 1024), 'KB')
