# 초승달 강의 그림 만들기 — python3 -I tools/cres-deck/build-img.py <지도 폴더(jpg)> <아이콘 폴더(png)>
#   지도: o6b1_01(남부) · o6b2_01(북부) · o6e1_00(신기루 마을) · y6t1_00(툴라이욜라) — 종이 결은 assets/lec/eudeck/ · 보스 사진은 assets/crmob/ 것을 같이 씀
import os, sys
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'lec', 'crdeck'); os.makedirs(OUT, exist_ok=True)
MAPS = {'o6b1_01': ('sh', 2048, 52), 'o6b2_01': ('nh', 2048, 52), 'y6t1_00': ('tul', 1600, 50), 'o6e1_00': ('vil', 1536, 50)}
for s, (n, w, q) in MAPS.items():
    im = Image.open(os.path.join(sys.argv[1], s + '.jpg')).convert('RGB')
    if n == 'vil': im = im.crop((512, 512, 1536, 1536))  # 바깥은 빈 종이라 가운데 절반만 (강의의 CR 과 같은 값)
    im.resize((w, w), Image.LANCZOS).save(os.path.join(OUT, 'map-' + n + '.webp'), quality=q, method=6)
    if n in ('sh', 'nh'): im.crop((100, 120, 1950, 1970)).resize((900, 900), Image.LANCZOS).save(os.path.join(OUT, 's-' + n + '.webp'), quality=56, method=6)
for f in sorted(os.listdir(sys.argv[2])):
    if f.endswith('.png'): Image.open(os.path.join(sys.argv[2], f)).convert('RGBA').resize((128, 128), Image.LANCZOS).save(os.path.join(OUT, f[:-4] + '.webp'), quality=78, method=6)
L = {f: os.path.getsize(os.path.join(OUT, f)) // 1024 for f in sorted(os.listdir(OUT))}; print(len(L), '개', sum(L.values()), 'KB')
