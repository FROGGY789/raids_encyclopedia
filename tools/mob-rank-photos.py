#!/usr/bin/env python3
"""마물사전 A·B급 생김새 사진 만들기 (내부 도구 · 화면에는 출처 이름을 쓰지 않음)

  python3 -I tools/mob-rank-photos.py <원본 사진 폴더> [다른 원본 폴더 …]
    원본: <마물 번호>.<확장자> (뒤에 적은 폴더가 이김) → assets/mob/h/<번호>.webp (큰 사진) · <번호>t.webp (목록 작은 사진)
  너무 어두운 사진은 알아볼 만큼만 밝힘. A·B급 가운데 사진이 없는 번호를 끝에 알려 줌.
"""
import glob, json, os, sys
from PIL import Image, ImageStat

OUT = 'assets/mob/h'
os.makedirs(OUT, exist_ok=True)
SRC = {}
for d in sys.argv[1:]:
    for f in glob.glob(d + '/*'):
        k = os.path.basename(f).split('.')[0]
        if k.isdigit(): SRC[int(k)] = f
ids = {a[0]: a[1] for z in json.load(open('data/mob/zones.json', encoding='utf8'))['Z'] for r in 'AB' for a in z[r]}


def lift(im):
    w, h = im.size
    m = ImageStat.Stat(im.crop((w // 5, h // 5, w * 4 // 5, h * 4 // 5)).convert('L')).mean[0]
    if m >= 72: return im
    import math
    g = max(.58, math.log(78 / 255) / math.log(max(m, 8) / 255))
    return im.point([round(255 * (i / 255) ** g) for i in range(256)] * 3)


n = 0
for i in ids:
    if i not in SRC: continue
    im = lift(Image.open(SRC[i]).convert('RGB'))
    b = im.copy(); b.thumbnail((620, 460), Image.LANCZOS); b.save(f'{OUT}/{i}.webp', quality=74, method=6)
    w, h = im.size; r = 4 / 3                                   # 작은 사진: 4:3 (세로로 긴 사진은 얼굴이 있는 위쪽)
    cw, ch = (round(h * r), h) if w / h > r else (w, round(w / r))
    x, y = (w - cw) // 2, round((h - ch) * .22)
    im.crop((x, y, x + cw, y + ch)).resize((128, 96), Image.LANCZOS).save(f'{OUT}/{i}t.webp', quality=72, method=6)
    n += 1
print('만든 사진', n, '/', len(ids), '없음', [(i, v) for i, v in ids.items() if i not in SRC])
