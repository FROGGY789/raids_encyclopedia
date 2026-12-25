# 보즈야 강의 PPT 그림 만들기 — 원본(지도 jpg · 아이콘 png)은 저장소 밖 폴더에 두고 결과 webp 만 넣음
#   python3 -I tools/bozja-deck/build-img.py <지도 폴더> <아이콘 폴더>
#   지도: n4b4_01(남부 보즈야 전선) · n4b6_01(자트노르 고원) · n4ea_00(강고스) — 쿠가네 지도와 종이 결은 assets/lec/eudeck/ 것을 같이 씀
import os, sys
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'lec', 'bzdeck'); os.makedirs(OUT, exist_ok=True)
MAPS = {'n4b4_01': ('bsf', 2048, 52), 'n4b6_01': ('zad', 2048, 52), 'n4ea_00': ('gangos', 1600, 52)}
for s, (n, w, q) in MAPS.items():
    im = Image.open(os.path.join(sys.argv[1], s + '.jpg')).convert('RGB')
    if n == 'gangos': im = im.crop((512, 512, 1536, 1536)); w = 1536  # 바깥은 검은 여백이라 가운데 절반만 (강의의 CR 과 같은 값)
    im.resize((w, w), Image.LANCZOS).save(os.path.join(OUT, 'map-' + n + '.webp'), quality=q, method=6)
    if n != 'gangos': im.crop((200, 260, 1900, 1960)).resize((900, 900), Image.LANCZOS).save(os.path.join(OUT, 's-' + n + '.webp'), quality=56, method=6)
for f in sorted(os.listdir(sys.argv[2])):
    if not f.endswith('.png'): continue
    im = Image.open(os.path.join(sys.argv[2], f)).convert('RGBA')
    if im.width == 512: im = im.resize((420, 590), Image.LANCZOS)  # 전과기록 인물 그림
    elif im.width < 144: im = im.resize((128, 128), Image.LANCZOS)
    im.save(os.path.join(OUT, f[:-4] + '.webp'), quality=78, method=6)
L = {f: os.path.getsize(os.path.join(OUT, f)) // 1024 for f in sorted(os.listdir(OUT))}; print(L, sum(L.values()), 'KB')
