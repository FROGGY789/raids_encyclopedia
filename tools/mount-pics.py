#!/usr/bin/env python3
"""tools/mount-pics.py — 탈것 · 꼬마 친구 큰 그림 (assets/{mount,minion}/<번호>.webp) · 작은 그림 (assets/{mount,minion}/s/<번호>.webp)

사용: python3 -I tools/mount-pics.py <원본 받을 폴더> [mount|minion]   (안 적으면 mount · 원본 폴더는 둘이 따로)
  게임 데이터의 도감 그림(384×384 · 투명 배경) = 아이콘 번호 + 64000 (예: 4001 → 068001).
  이미 받은 원본이 폴더에 있으면 다시 받지 않는다. 가로 320 webp 로 줄이고 투명 배경은 그대로 둔다.
  작은 그림(가로 96)은 묶음 칸의 조그만 줄에 씀 — 큰 그림을 수십 장 받지 않게.
  투명도 품질(alpha_quality)을 70 아래로 내리면 빛 번짐에 띠가 생기므로 내리지 않는다.
  그림이 없는 탈것은 목록으로 찍는다 (한국 서버에만 있는 「녠」은 받는 곳에 그림이 없음).
"""
import io, json, os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW, KIND = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'mount'
assert KIND in ('mount', 'minion')
OUT = os.path.join(ROOT, 'assets', KIND)
os.makedirs(RAW, exist_ok=True); os.makedirs(os.path.join(OUT, 's'), exist_ok=True)
E = json.load(open(os.path.join(ROOT, 'data', 'coll', KIND + '.json'), encoding='utf8'))['E']
miss, total, big = [], 0, 0
def one(e):
    global total, big
    f, s = os.path.join(RAW, f'{e[0]}.png'), str(e[2] + 64000).zfill(6)
    if not os.path.exists(f):
        for t in range(3):
            u = f'https://v2.xivapi.com/api/asset?format=png&path=ui/icon/{s[:3]}000/{s}_hr1.tex'
            r = subprocess.run(['curl', '-s', '-m', '40', '-A', 'Mozilla/5.0', '-w', '%{http_code}', '-o', f + '.part', u], capture_output=True).stdout.decode()
            if r == '200': os.rename(f + '.part', f); break
            if r == '404': break
            time.sleep(1 + 2 * t)
        if not os.path.exists(f): miss.append(f'{e[0]} {e[1]} ({r})'); return
    Image.open(f).convert('RGBA').resize((96, 96), Image.LANCZOS).save(os.path.join(OUT, 's', f'{e[0]}.webp'), 'WEBP', quality=60, alpha_quality=80, method=6)
    b = io.BytesIO(); Image.open(f).convert('RGBA').resize((320, 320), Image.LANCZOS).save(b, 'WEBP', quality=60, alpha_quality=70, method=6)
    open(os.path.join(OUT, f'{e[0]}.webp'), 'wb').write(b.getvalue()); total += len(b.getvalue()); big = max(big, len(b.getvalue()))
with ThreadPoolExecutor(6) as ex: list(ex.map(one, E))
print('그림', len(E) - len(miss), '장 · 합계', total, '바이트 · 가장 큰 것', big, '· 없는 것', miss or '없음')
