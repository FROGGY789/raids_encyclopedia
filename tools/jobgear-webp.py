#!/usr/bin/env python3
"""잡룩 사진 줄이기: 받은 사진 → assets/jobgear/<카드 key>.webp + 크기표

  python3 -I tools/jobgear-webp.py <받은 사진 폴더> assets/jobgear <크기표.json>

  폭 450px (카드에서 232px · 휴대폰 138px 로 보임) · webp 품질 72
  크기표 { key: [폭, 높이, 바탕색] } — 바탕색은 사진 네 귀퉁이 평균 (세로 비율이 다른 사진을 카드 칸에 맞출 때 남는 곳 색)
  → tools/jobgear-build.py 세 번째 인자로 넣으면 jobgear.json 카드에 ph 로 들어감
"""
import json, os, sys
from PIL import Image

SRC, OUT, DIMS = sys.argv[1], sys.argv[2], sys.argv[3]
W = 450
os.makedirs(OUT, exist_ok=True)
res = {}
for fn in sorted(os.listdir(SRC)):
    k, ext = os.path.splitext(fn)
    if ext.lower() not in ('.jpg', '.jpeg', '.png') or k.startswith('_'): continue
    im = Image.open(os.path.join(SRC, fn)).convert('RGB')
    h = round(im.height * W / im.width)
    im = im.resize((W, h), Image.LANCZOS)
    px = [im.getpixel(p) for p in [(2, 2), (W - 3, 2), (2, h - 3), (W - 3, h - 3)]]
    bg = '#%02x%02x%02x' % tuple(round(sum(c[i] for c in px) / 4) for i in range(3))
    im.save(os.path.join(OUT, k + '.webp'), 'WEBP', quality=72, method=6)
    res[k] = [W, h, bg]
json.dump(res, open(DIMS, 'w', encoding='utf8'), ensure_ascii=False, sort_keys=True)
print(len(res), 'webp')
