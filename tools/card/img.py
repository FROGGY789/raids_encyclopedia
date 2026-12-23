"""카드첩 그림 줄이기 → assets/card/{c 카드, s 작은 그림, m 지도}
실행: python3 -I tools/card/img.py <받은 그림 폴더>
  받은 그림 = 087001.png… (카드 208×256) · 088001.png… (작은 그림) · <지도 이름>.jpg (2048) · 모두 공개 게임 아이콘 · 지도 주소에서 받은 것
  다시 만들 때만 씀. 원본은 커밋하지 않음."""
import sys, os, glob
from PIL import Image
D = sys.argv[1]; O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'card')
def put(src, out, size, mode, **k):
    os.makedirs(os.path.dirname(out), exist_ok=True)
    Image.open(src).convert(mode).resize(size, Image.LANCZOS).save(out, 'webp', method=6, **k); return os.path.getsize(out)
t = {'c': 0, 's': 0, 'm': 0}
for i in range(1, 476):
    t['c'] += put(f'{D}/{87000 + i:06d}.png', f'{O}/c/{i}.webp', (156, 192), 'RGBA', quality=60, alpha_quality=45)
    t['s'] += put(f'{D}/{88000 + i:06d}.png', f'{O}/s/{i}.webp', (56, 56), 'RGBA', quality=60, alpha_quality=40)
for f in sorted(glob.glob(D + '/*_*.jpg')):
    t['m'] += put(f, f'{O}/m/{os.path.basename(f)[:-4]}.webp', (640, 640), 'RGB', quality=52)
print({k: f'{v / 1024:.0f}KB' for k, v in t.items()}, f'모두 {sum(t.values()) / 1048576:.2f}MB')
