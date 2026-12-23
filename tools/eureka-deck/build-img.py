# 에우레카 강의 PPT 그림 만들기 — 원본(지도 jpg · 아이콘 png)은 저장소 밖 폴더에 두고 결과 webp 만 넣음
#   python3 -I tools/eureka-deck/build-img.py <지도 폴더> <아이콘 폴더> [<아이콘 폴더2> …]
#   지도: 게임 지도 여섯 장(z3fa_00 …) · 종이 결: 이음매 없는 512x512 흰 결(투명도만)
import os, sys, numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'lec', 'eudeck'); os.makedirs(OUT, exist_ok=True)
MAPS = {'z3fa_00': ('anemos', 2048, 52), 'z3fb_00': ('pagos', 2048, 52), 'z3fc_00': ('pyros', 2048, 46), 'z3fd_01': ('hydatos', 2048, 52), 'e3t1_00': ('kugane', 1600, 55), 'g3t1_00': ('rhalgr', 1600, 55)}
ICON = '020029 020030 020031 020032 020037 020650 021266 021910 022265 025911 026542 026544 030575'.split()
for s, (n, w, q) in MAPS.items():
    im = Image.open(os.path.join(sys.argv[1], s + '.jpg')).convert('RGB')
    im.resize((w, w), Image.LANCZOS).save(os.path.join(OUT, 'map-' + n + '.webp'), quality=q, method=6)
    if n in ('anemos', 'pagos', 'pyros', 'hydatos'):  # 섬 네 개 한눈에 보는 장 · 작은 그림
        im.resize((560, 560), Image.LANCZOS).save(os.path.join(OUT, 's-' + n + '.webp'), quality=58, method=6)
for i in ICON:
    for d in sys.argv[2:]:
        p = os.path.join(d, i + '.png')
        if os.path.exists(p): Image.open(p).convert('RGBA').resize((128, 128), Image.LANCZOS).save(os.path.join(OUT, i + '.webp'), quality=80, method=6); break
    else: sys.exit('없음 ' + i)
# 종이 결: 가로로 긴 잡음 네 겹 (주파수 영역에서 거르므로 이음매 없음)
N = 512; r = np.random.default_rng(8); fx = np.fft.fftfreq(N) * N; X, Y = np.meshgrid(fx, fx); g = np.zeros((N, N)); amp = 1.
for k in range(4):
    kx, ky = 5.6 * 2 ** k, 51 * 2 ** k * .8
    f = np.exp(-(X / kx) ** 2 - (Y / ky) ** 2) * (1 - np.exp(-(X / (kx * .5)) ** 2 - (Y / (ky * .5)) ** 2))
    n = np.fft.ifft2(np.fft.fft2(r.standard_normal((N, N))) * f).real; g += amp * n / n.std(); amp /= 2
g /= g.std(); a = np.clip(.075 + .085 * g, 0, .42)
im = np.zeros((N, N, 4), np.uint8); im[..., :3] = 255; im[..., 3] = (a * 255).astype(np.uint8)
Image.fromarray(im).save(os.path.join(OUT, 'grain.webp'), quality=60, alpha_quality=60, method=6)
print({f: os.path.getsize(os.path.join(OUT, f)) // 1024 for f in sorted(os.listdir(OUT))})
